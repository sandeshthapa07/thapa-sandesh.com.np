---
title: "React Server Components pitfalls, and \"Unsupported Server Component type: undefined\""
description: "What \"Unsupported Server Component type: undefined\" really means, why compound components and barrel files cause it, and the other common mistakes when mixing Server and Client Components."
date: "2026-11-30"
tags: ["react", "javascript", "architecture", "debugging"]
---

Sooner or later, most people who try React Server Components hit this:

```text
Error: Unsupported Server Component type: undefined
```

It's a confusing message. Your component isn't `undefined`. You can see
it, you imported it, and it works fine in a Client Component. On newer
versions of React you get a different message for the same bug, which
doesn't help either.

This post explains what the error actually means, the three things that
usually cause it, and how to fix each one. Then it covers the other
mistakes I see most often when Server and Client Components meet. If
you're new to Server Components, start with
[what they are and what they fix](/writing/react-server-components), and
[how values cross the boundary](/writing/inside-react-server-components)
if you want the details of the wire format.

## The short version

- **Don't dot into a client module from a Server Component.**
  `<Card.Header>` doesn't work when `Card` comes from a `"use client"`
  file. Export `CardHeader` as its own name and import that instead.
- **Check that the import matches the export.** Default vs named, a typo,
  or a name the file doesn't export all give you `undefined`.
- **Don't put `export *` or a whole barrel behind `"use client"`.** Import
  client components from their own files, or re-export them by name.
- **Restart the dev server** after you add or remove `"use client"` and
  the error doesn't make sense.

## What the error means

When a Server Component renders, React walks the tree and looks at each
element's `type`. A string like `"div"` is an HTML tag. A function is a
component to call. A client reference is a placeholder for a component that
will run in the browser. Anything else, React can't render.

`undefined` is "anything else". So the error says: somewhere in the tree,
there's an element like `<X />` where `X` is `undefined` at the moment the
server renders it.

The exact message depends on your React version. I checked both:

- **Before React 19** (the React canaries that Next.js 13 and 14 shipped),
  the server renderer threw `Unsupported Server Component type: undefined`
  as soon as it reached the element.
- **From React 19** the server no longer checks. It writes the element to
  the stream with its type set to `undefined`, and the error appears when
  that element is rendered to HTML or in the browser:

```text
Element type is invalid: expected a string (for built-in components) or a
class/function (for composite components) but got: undefined. You likely
forgot to export your component from the file it's defined in, or you might
have mixed up default and named imports.
```

Same bug, new message. If you're searching for a fix for one, the answers
for the other apply too.

## Why the boundary makes `undefined`

In a plain React app, a component that's `undefined` is nearly always a
bad import. With Server Components there's a second, sneakier source: the
module you imported on the server isn't the module you wrote.

When a Server Component imports a file that starts with `"use client"`,
the bundler doesn't give it that file's code. The code has to stay in the
browser bundle. Instead, the server gets a stand-in module with one
_client reference_ for each export the bundler found in the file. Here's
roughly what Next.js's webpack loader generates for a client file that
exports `Card`:

```js title="card.jsx, as the server sees it (simplified)"
import { registerClientReference } from "react-server-dom-webpack/server"

export const Card = registerClientReference(
  function () {
    throw new Error("Attempted to call Card() from the server but Card is on the client.")
  },
  "/app/components/card.jsx",
  "Card",
)
```

`registerClientReference` takes that throwing function, tags it with an
ID, and returns it. That's the whole server-side `Card`. It has no
`Header` property, no `Body` property, nothing your real module attached
to it. And the stand-in only has the names the bundler could see
statically in your `export` statements.

That's where most of these errors come from.

## Cause 1: compound components

Compound components are a common pattern in UI libraries:

```jsx title="card.jsx"
"use client"

import { createContext, useContext, useState } from "react"

const CardContext = createContext(null)

export function Card({ children }) {
  const [open, setOpen] = useState(true)
  return (
    <CardContext value={{ open, setOpen }}>
      <section>{children}</section>
    </CardContext>
  )
}

function Header({ children }) {
  const { open, setOpen } = useContext(CardContext)
  return <button onClick={() => setOpen(!open)}>{children}</button>
}

Card.Header = Header
```

In a Client Component, `<Card.Header>` works as you'd expect. In a Server
Component, it doesn't:

```jsx title="page.jsx (Server Component)"
import { Card } from "./card"

export default function Page() {
  return (
    <Card>
      <Card.Header>Pending reviews</Card.Header>
    </Card>
  )
}
```

`Card` here is the client reference from the stand-in module, so
`Card.Header` is `undefined`. To see exactly what happens, I rendered this
tree with React 19.2's server renderer. The element arrives in the stream
like this, trimmed:

```text title="RSC payload"
["$","main",null,{"children":
  ["$","$L4",null,{"children":
    ["$","$undefined",null,{"children":"Pending reviews"}]}]}]
```

`$L4` is the reference to `Card`, which is fine. `$undefined` is
`Card.Header`. The same code on a React 18 canary throws
`Unsupported Server Component type: undefined` on the server instead.

This is one of the oldest reports of the error. It
[came up with React Bootstrap](https://github.com/react-bootstrap/react-bootstrap/issues/6669)
as soon as the Next.js App Router shipped, because its components use
exactly this pattern
([Next.js issue #51593](https://github.com/vercel/next.js/issues/51593)
has a minimal reproduction).

Depending on the bundler, you can also get a clearer error. When the
stand-in is a JavaScript `Proxy` (Next.js uses one for CommonJS client
modules), reading `Card.Header` throws: "You cannot dot into a client
module from a server component. You can only pass the imported name
through." The rule is the same either way.

### The fix: give each part its own export

Export each part by name. The stand-in gets one reference per name, and
the server can use them:

```jsx title="card.jsx"
"use client"

// …Card and Header as before

export { Header as CardHeader }
```

```jsx title="page.jsx (Server Component)"
import { Card, CardHeader } from "./card"

export default function Page() {
  return (
    <Card>
      <CardHeader>Pending reviews</CardHeader>
    </Card>
  )
}
```

The two components still share context. Context lives in the browser,
where both of them actually run. The server only places two references
in the tree.

You can keep `Card.Header` too, for Client Components that like the dot
syntax. Server Components just have to use the named export.

### When the library isn't yours

If a third-party library uses dot notation, write a small client file
that re-exports the parts by name. Inside a `"use client"` file you're
dealing with real code, so dotting is fine there:

```jsx title="components/ui/card.jsx"
"use client"

import { Card } from "some-ui-library"

export const CardRoot = Card
export const CardHeader = Card.Header
export const CardBody = Card.Body
```

Server Components import from `components/ui/card` instead of from the
library. If the library has no `"use client"` of its own and uses hooks,
this file fixes that problem as well (more on that below).

The other option is to move the whole compound block into one Client
Component and pass server-rendered content in as `children`. That's the
better choice when the block needs state anyway.

## Cause 2: the import doesn't match the export

The plain version of the bug still happens, and the boundary makes it
harder to spot:

```jsx title="page.jsx"
import Card from "./card" // card.jsx has `export function Card`, no default
```

Across the boundary, the server imports the stand-in, which only has the
names the bundler found in `card.jsx`. A default import from a file with
no default export is `undefined` there too, and you find out when the
page renders.

Check the name, check default vs named, and check that the file you
think you're importing is the one being resolved.

### Barrel files and `export *`

Barrel files cause a version of the same problem:

```js title="components/index.js"
"use client"

export * from "./card"
export * from "./dialog"
export * from "./table"
```

The bundler builds the stand-in by reading the file's export statements.
With `export *` it can't list the names without following every
re-exported file, so it can't build a reference for each one. Next.js
refuses outright: "It's currently unsupported to use "export \*" in a
client boundary. Please use named exports instead." Other setups may
fall back to treating the whole barrel as one client module, which also
means everything in it ships to the browser.

A `"use client"` barrel has a second problem: it turns every file it
re-exports into a client module, including ones that were meant to stay
on the server. Prefer one of these:

- **Import client components from their own files.** This is what I do.
- **Keep the barrel without `"use client"`,** and put the directive in
  each component file that needs it.
- **If you want a barrel,** re-export by name, and split it into a client
  barrel and a server barrel so nothing slips across by accident.

## Cause 3: a stale dev server

Several people report this error appearing after they add or remove
`"use client"` from a file, and going away after a restart. Hot reloading
has to swap a module from code to a stand-in or back, and that doesn't
always work. I haven't been able to reproduce it on purpose, so treat it
as the last thing to try, not the first. But if the code looks right and
the error doesn't make sense, restart the dev server and clear the build
cache (`.next` in Next.js).

## A debugging checklist

1. **Find the element.** The stack trace (or the owner stack, from React
   19.1) points to the component that rendered the `undefined` element. Look at
   every component used in its JSX.
2. **Look for dots.** Any `<Something.Part>` where `Something` comes from a
   client file is the likely culprit.
3. **Log the import on the server.** `console.log(Card, Card.Header)` in
   the Server Component shows you what the server actually got. A client
   reference prints as a function. `undefined` is your answer.
4. **Check the exports of the client file.** Named exports only, no
   `export *`, and the name you import must be one of them.
5. **Restart** the dev server if all of that looks right.

## Other pitfalls when mixing Server and Client Components

The `undefined` error is the most confusing, but it isn't the most
common. These are.

### `"use client"` too high in the tree

`"use client"` marks a module boundary. Every module it imports becomes
client code too. Put it at the top of a page layout and the whole page
ships to the browser, with every library it imports. Keep it on the
leaves: buttons, forms, menus, the parts that actually have state. And
remember that a Client Component can still show Server Components passed
to it as `children` or other props:

```jsx title="page.jsx (Server Component)"
import { Tabs } from "./tabs" // "use client"
import { Activity } from "./activity" // Server Component

export default function Page() {
  return (
    <Tabs>
      <Activity />
    </Tabs>
  )
}
```

`Tabs` controls what's visible. `Activity` still renders on the server.

### Passing functions and event handlers

```jsx
// In a Server Component
<Button onClick={() => console.log("hi")}>Save</Button>
```

React 19 rejects this with "Event handlers cannot be passed to Client
Component props", or "Functions cannot be passed directly to Client
Components" for other function props. The browser can't rebuild a closure
from the server. Either put the handler inside the Client Component, or
pass a Server Function (`"use server"`), which crosses as a reference to
an endpoint rather than as code.

### Props that aren't serializable

Props crossing the boundary must be things React can serialize: strings,
numbers, plain objects and arrays, `Date`, `Map`, `Set`, promises, JSX and
Server Functions. Class instances don't make it, and neither do objects
with methods. A common case is passing an ORM model or an SDK object
straight to a Client Component. Pass the fields you need instead.

That also guards against a quieter mistake. Every serializable field you
pass is sent to the browser, whether the component displays it or not.
Passing a whole user record to an avatar sends the email, the role and
anything else on it.

### Context in a Server Component

Server Components can't use context. In the build of React that Server
Components run against, `createContext`, `useState`, `useEffect` and
friends aren't exported at all, so calling them fails (Next.js shows a
friendlier message). To provide context, write a Client Component that
renders the provider and takes `children`:

```jsx title="theme-provider.jsx"
"use client"

import { createContext } from "react"

export const ThemeContext = createContext("light")

export function ThemeProvider({ theme, children }) {
  return <ThemeContext value={theme}>{children}</ThemeContext>
}
```

A Server Component layout can wrap the page in `<ThemeProvider>`, and the
Server Components inside it still render on the server. Only Client
Components below it can read the context.

### Third-party components that need the browser

Many libraries were written before Server Components and don't have a
`"use client"` directive. Import one that uses state or effects into a
Server Component and you get an error about a hook that doesn't exist on
the server. The fix is the same re-export file as for compound
components: a `"use client"` file that imports the library and exports
what you use by name.

### Async Client Components

Only Server Components can be `async`. If you add `"use client"` to a
file that has an `async` component, React 19 tells you so: "… is an async
Client Component. Only Server Components can be async at the moment. This
error is often caused by accidentally adding `'use client'` to a module
that was originally written for the server." In a Client Component, read
promises with `use()` and let a Suspense boundary show the loading state.

### Server code leaking into client files

It also goes the other way. If a Client Component imports a file that
reads the database or a secret, the bundler tries to ship that file to
the browser. Sometimes the build fails, sometimes it doesn't. Mark
server-only files with the
[`server-only`](https://www.npmjs.com/package/server-only) package, so
importing one from client code fails the build instead of shipping:

```js title="db.js"
import "server-only"

export const db = connect(process.env.DATABASE_URL)
```

### Waterfalls on the server

Server Components remove the browser-to-server waterfall, but you can
still build one on the server:

```jsx
const user = await getUser(id)
const posts = await getPosts(id) // waits for getUser, though it doesn't need it
```

If two reads don't depend on each other, start them together with
`Promise.all`, or start them both and `await` each where it's needed.
Suspense controls what people see while they wait. It can't start a query
you haven't issued.

### Server Functions are public endpoints

A function marked `"use server"` looks like a local function, but anyone
can call it with any arguments. Check who's calling and validate the
input in every one, even when the only button that calls it is behind a
login. And keep React and your framework up to date: in December 2025
[CVE-2025-55182](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
let attackers run code on servers through this boundary.

## How I'd combine them

Most of these pitfalls go away with a few habits:

- **Server Components by default,** for anything that only reads data and
  renders it.
- **Client Components at the leaves,** for anything with state, effects
  or event handlers.
- **Pass Server Components into Client Components as `children`,** rather
  than importing them inside client files.
- **Named exports from client files,** one per component the server uses.
  No `export *`, no dot notation across the boundary.
- **A `"use client"` re-export file** for any third-party component that
  needs the browser.
- **Small, serializable props** that contain only what the component
  displays.

The React docs on [`"use client"`](https://react.dev/reference/rsc/use-client)
and [Server Components](https://react.dev/reference/rsc/server-components)
spell out which props can cross the boundary and how the module graph is
split. Read them once with this error in mind, and the stand-in module
behind it stops being a mystery.
