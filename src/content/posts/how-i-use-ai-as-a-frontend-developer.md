---
title: "How I use AI as a frontend developer"
description: "My development process with AI: set up the project by hand, pick the stack per project, teach the assistant with CLAUDE.md and skills, connect Figma and Azure through MCP, and build chat features with the Vercel AI SDK."
date: "2026-11-30"
tags: ["ai", "react", "workflow", "tooling"]
---

AI writes a lot of my code now. It doesn't start my projects.

That's the one rule my whole process hangs on. The first hour of a
project is where the decisions live: which framework, which component
library, how files are named, what "done" looks like. An assistant makes
those decisions too, if you let it, and it makes the popular ones, not
the right ones for your project. I wrote about that in
[how to choose a frontend framework](/writing/choosing-a-frontend-stack).

So I make those decisions by hand, write them down where the AI can read
them, and then let it do the work. This post is that process, step by
step.

## The short version

1. **Set up the project by hand.** shadcn/ui on Base UI, Tailwind,
   ESLint and Prettier.
2. **Pick the stack for the job.** An admin panel gets TanStack Router,
   TanStack Query and TanStack DB. A marketing site gets Astro or Next.js,
   depending on what it needs.
3. **Teach the assistant the project.** A `CLAUDE.md` with the rules, and
   skills for the things it should do the same way every time.
4. **Give it the tools it needs.** The Figma MCP server for UI work, the
   Azure MCP server for Azure tasks.
5. **Use the Vercel AI SDK** when the product itself needs a chat.
6. **Let it handle the busywork,** like commits and PR descriptions, and
   review everything it writes.

## Step 1: set up the project by hand

I run the setup commands myself. It takes a few minutes, and it means the
first files in the repo are files I chose.

```bash title="Terminal"
pnpm create vite@latest admin -- --template react-ts
cd admin
pnpm dlx shadcn@latest init
```

**shadcn/ui on Base UI for components.** shadcn/ui copies components into
your project instead of hiding them in a package, so the AI can read and
change them like any other file. Since July 2026, `shadcn init` uses
[Base UI](https://base-ui.com) as the default primitive library (you can
still pass `-b radix`). I like Base UI for new projects: it's built by
people who made Radix and Material UI, it's actively developed, and
shadcn ships every component for it.

**Tailwind for styling.** Tailwind suits AI-written code well. Styles sit
next to the markup, so a change to a component is one diff in one file,
and the design tokens in the CSS keep the assistant inside the palette
instead of inventing hex codes.

**ESLint and Prettier, configured before any code exists.** This is the
cheapest guardrail there is. The assistant runs the linter, sees the
errors and fixes them before I ever look at the diff. Prettier ends every
argument about formatting, including the ones I'd otherwise have with
generated code.

Why bother doing this by hand? Because **an assistant copies what's
already there.** The first button, the first form and the first route
become the examples it follows for the rest of the project. If those are
mine, the next hundred files look like mine.

## Step 2: pick the stack for the job

I don't use one stack for everything. The question I ask is: does this
need to be found by search engines, or is it behind a login?

### Admin panels: TanStack Router, Query and DB

An admin panel or internal tool doesn't need server rendering. Nobody
finds it on Google, and everyone who opens it has logged in. So it's a
single-page app on Vite, deployed as static files:

- **[TanStack Router](https://tanstack.com/router)** for routing. Routes
  are fully typed, including search params, which matters a lot in admin
  screens full of filters, sorting and pagination.
- **[TanStack Query](https://tanstack.com/query)** for server state:
  fetching, caching, refetching and invalidating.
- **[TanStack DB](https://tanstack.com/db)** on top of Query, for screens
  where the same data shows up in many places and edits should feel
  instant.

TanStack DB loads data into _collections_, then lets components query
them with live queries. Writes are optimistic: the screen updates at once,
the change is sent to the server, and it rolls back if the server says
no.

```ts title="collections/invoices.ts"
import { createCollection } from "@tanstack/react-db"
import { queryCollectionOptions } from "@tanstack/query-db-collection"
import { api } from "@/lib/api"
import { queryClient } from "@/lib/query-client"

export const invoices = createCollection(
  queryCollectionOptions({
    queryKey: ["invoices"],
    queryFn: () => api.invoices.list(),
    queryClient,
    getKey: (invoice) => invoice.id,
    onUpdate: async ({ transaction }) => {
      const { original, changes } = transaction.mutations[0]
      await api.invoices.update(original.id, changes)
    },
  }),
)
```

```tsx title="routes/invoices.tsx"
import { eq, useLiveQuery } from "@tanstack/react-db"
import { invoices } from "@/collections/invoices"

function UnpaidInvoices() {
  const { data } = useLiveQuery((q) =>
    q
      .from({ invoice: invoices })
      .where(({ invoice }) => eq(invoice.status, "unpaid")),
  )

  return <InvoiceTable rows={data} />
}
```

Mark an invoice as paid with `invoices.update(id, (draft) => { draft.status
= "paid" })`, and it leaves this list right away, everywhere it's shown.
TanStack DB is still in beta, so I pin the version and read the release
notes before upgrading.

This setup is also easy for an assistant to work in. Every route,
loader and query is typed, so when the AI gets something wrong,
TypeScript usually says so before I do.

### Marketing sites: Astro or Next.js

A marketing site lives on search traffic and first impressions, so the
HTML has to be there before any JavaScript runs.

- **[Astro](https://astro.build)** when the site is mostly content: pages,
  a blog, docs, landing pages. Everything is prerendered HTML, and
  JavaScript ships only for the components I mark as interactive. I can
  still drop a React component in where I need one.
- **[Next.js](https://nextjs.org)** when the "marketing site" is really
  an app with a front door: logged-in areas, personalised pages, content
  that changes per request, or a backend in the same codebase.

The shadcn components work in both, so the design system carries over.

### Writing React the current way

Whatever the framework, I use the parts of React that remove code:
transitions, Actions, `useOptimistic` and Suspense, which together are
called [Async React](/writing/async-react). Left alone, assistants still
write the older pattern: `useState` for `isLoading`, `useEffect` to fetch,
a `try`/`catch` to reset everything. So I tell them not to, in
`CLAUDE.md`.

## Step 3: teach the assistant the project

### CLAUDE.md

Claude Code reads `CLAUDE.md` at the start of every session. It's where
the decisions from steps 1 and 2 go, written as rules. Mine are short and
specific:

```md title="CLAUDE.md"
# Admin panel

## Stack
- Vite + React 19, TanStack Router (file-based routes in src/routes)
- Server state: TanStack Query. Shared, editable lists: TanStack DB collections in src/collections
- UI: shadcn/ui on Base UI in src/components/ui. Use these before writing a new component.
- Styling: Tailwind only. Use the tokens in src/styles.css, never raw colors.

## Rules
- Don't fetch in useEffect. Use a route loader, a query or a live query.
- Pending states come from transitions and Actions, not isLoading booleans.
- Every form uses the Form components from src/components/ui/form.
- Run `pnpm lint` and `pnpm typecheck` before saying a task is done.

## Commands
- pnpm dev, pnpm lint, pnpm typecheck, pnpm test
```

The rules come from mistakes. When the assistant does something I have
to correct twice, it goes in the file. Things a linter can check go in
the linter instead, because a lint error is harder to ignore than a line
of text.

### Skills

Skills are instructions the assistant loads when a task needs them, so
they don't fill the context the rest of the time. A skill is a folder
with a `SKILL.md` inside, in `.claude/skills/` for the project or
`~/.claude/skills/` for every project.

I use two kinds:

- **Shared skills from other people.** Vercel publishes a set of React
  and Next.js performance rules as a skill, and there are skills for
  shadcn/ui and Base UI. I install the ones I trust and read them first.
  A skill is a prompt that runs with your permissions, so I treat it like
  a dependency.
- **My own skills, for repeated jobs.** Adding a new admin resource
  (route, collection, table, form, permissions), writing a release note,
  or checking a page before it ships. When I explain the same steps to the
  assistant three times, it becomes a skill.

```md title=".claude/skills/new-resource/SKILL.md"
---
name: new-resource
description: Add a CRUD resource to the admin panel (route, collection, table, form). Use when asked to add a new entity or admin screen.
---

1. Add the API functions in src/lib/api/<resource>.ts.
2. Create a TanStack DB collection in src/collections/<resource>.ts.
3. Add list and detail routes in src/routes/<resource>/.
4. Build the table with the DataTable component, the form with Form.
5. Add the route to the sidebar in src/components/app-sidebar.tsx.
6. Run lint and typecheck.
```

## Step 4: give it the tools it needs (MCP)

MCP servers let the assistant use other tools directly instead of me
copying things into the chat. I keep the list short. Every server is more
tools for the model to choose between, and more access to think about.

### Figma, for UI

The [Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation)
gives the assistant the actual design: layout, spacing, colors, text and
the variables behind them. Instead of describing a screen or pasting a
screenshot, I paste a link to a frame and ask it to build that frame
with our components.

```bash title="Terminal"
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

Then sign in through `/mcp` in Claude Code. The results are much better
when the design and the code share names: if the Figma file has a
`Button` with a `variant` property and so does the code, the assistant
maps one to the other instead of drawing a new button out of `div`s. My
`CLAUDE.md` also says to use the components in `src/components/ui` and
the Tailwind tokens, never the raw values from the design.

### Azure, for Azure tasks

Some of the apps I work on run on Azure. The
[Azure MCP Server](https://github.com/microsoft/mcp) lets the assistant
look at resources, read logs and configuration, and help with storage,
app settings and deployments, using my Azure CLI login.

```bash title="Terminal"
az login
claude mcp add azure -- npx -y @azure/mcp@latest server start
```

Here I'm more careful than anywhere else. Reading is fine. Anything that
changes a resource, I read the exact command first and approve it myself.
The assistant has the same permissions I do, and a wrong click in a cloud
console costs more than a wrong line of CSS.

## Step 5: building chat features with the Vercel AI SDK

Sometimes the product itself needs AI: a support chat, an assistant
inside the admin panel that answers questions about the data. For that I
use the [Vercel AI SDK](https://ai-sdk.dev). It handles streaming, message
state and tool calls, and it works with most model providers, so the UI
doesn't care which model is behind it.

The server side is one function. This is a Next.js route handler, but
any server that returns a `Response` works:

```ts title="app/api/chat/route.ts"
import { anthropic } from "@ai-sdk/anthropic"
import { convertToModelMessages, streamText, type UIMessage } from "ai"

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: anthropic("claude-sonnet-5-5"),
    system: "You help users of the billing dashboard. Be brief.",
    messages: await convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
```

And the client uses `useChat`, which keeps the messages and streams the
reply in as it's written:

```tsx title="Chat.tsx"
"use client"

import { useChat } from "@ai-sdk/react"
import { useState } from "react"

export function Chat() {
  const { messages, sendMessage, status } = useChat()
  const [input, setInput] = useState("")

  return (
    <div>
      {messages.map((message) => (
        <p key={message.id}>
          <strong>{message.role === "user" ? "You" : "Assistant"}:</strong>{" "}
          {message.parts.map((part) => (part.type === "text" ? part.text : null))}
        </p>
      ))}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage({ text: input })
          setInput("")
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} />
        <button disabled={status !== "ready"}>Send</button>
      </form>
    </div>
  )
}
```

The interesting work is everything around this: giving the model tools
that read real data, checking that the user is allowed to see it, and
designing what the screen shows while a reply streams in. The chat UI
itself I build from the shadcn components like everything else.

## Step 6: commits and the rest of the busywork

The assistant also does the work around the code:

- **Commits.** It writes the message from the diff: what changed and why,
  in the repo's style. I read it, because a commit message is documentation
  and it's easy for a model to describe what it meant to do instead of
  what it did.
- **Pull requests.** It writes the description and the test notes, and
  links the issue.
- **Small chores.** Renames across files, updating a dependency and fixing
  what breaks, writing the first version of a test, explaining a part of
  the codebase I haven't touched in months.

What it doesn't do is merge. Every diff goes past me first.

## What I still do myself

- **The setup and the stack.** Steps 1 and 2. They decide what everything
  after them looks like.
- **Reading every diff.** The assistant is fast and confident, and it's
  confident when it's wrong too. Lint and types catch a lot. Reading
  catches the rest.
- **The details.** Focus states, empty states, what happens on a slow
  network, how a form behaves when you press Enter. AI can build these,
  but it rarely notices they're missing. I wrote more about that in
  [do details still matter when AI writes the code?](/writing/do-details-still-matter)
- **Deciding what to build.** The assistant is very good at "how". "What"
  and "whether" are still my job.

## The short version, again

Set up the project yourself. Pick the stack for the job, not the one the
AI suggests first. Write your decisions in `CLAUDE.md`, turn repeated
instructions into skills, and give the assistant tools like Figma and
Azure through MCP instead of pasting things into the chat. Then let it
write code, and read everything it writes.

The AI didn't change what good frontend work is. It changed how much of
my time goes into typing it, and how much goes into deciding it.
