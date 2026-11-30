---
title: "A chat widget with Chrome's built-in AI: Gemini Nano, no server, no API key"
description: "How I added an AI chat to this site with Chrome's Prompt API: how the one-time Gemini Nano download works, fitting a whole site into a small model, keeping the session warm, and the limits."
date: "2026-11-30"
tags: ["ai", "react", "javascript", "browser"]
---

There's a new button in the corner of this site: **Ask about Sandesh**.
It answers questions about me, my projects, my writing and the post
you're reading. There's no server behind it. No API key, no per-token
bill, and your questions never leave your computer.

It runs on Gemini Nano, the small language model built into Chrome,
through Chrome's [Prompt API](https://developer.chrome.com/docs/ai/prompt-api).
The API has been stable for web pages since Chrome 148. If you're on
desktop Chrome, you can try the widget while you read.

This post covers how it works: what "built in" really means for the
download, the code, how I fit a whole site into a small model, and where
the limits are.

## The short version

- **The model isn't in the Chrome installer.** Chrome downloads it the
  first time a site asks for it, after a click, and then keeps one copy
  for every site. Visitors download it once, not once per site.
- **Check before you show anything.** `LanguageModel.availability()`
  says whether the device can run the model and whether it's downloaded.
  On every other browser and on phones, the widget doesn't appear.
- **The model is small, and so is its memory.** I give it a summary of
  the whole site, built from the same data the pages use, plus the post
  you're on.
- **Start the session early and keep it.** Creating a session makes
  Chrome read the whole prompt. Doing that when the panel opens, and
  keeping the session while you stay on the page, makes answers start
  sooner.

## Download once, use everywhere

"Built into Chrome" is half true. The _API_ is built in. The model, a few
gigabytes, isn't part of the install. Chrome fetches it the first time a
site creates a session, and then:

- **One copy serves every site.** Chrome manages the model like one of
  its own components. If you've already used a site that needed it, my
  site doesn't download anything.
- **It stays until space runs out.** Chrome needs about 22 GB free to
  download it. If free space later drops below 10 GB, Chrome deletes the
  model, and downloads it again when there's room.
- **A site can't download it silently.** Starting the download needs a
  user gesture, like a click. Call `create()` on page load and it rejects
  with a `NotAllowedError`.

So "caching" the model is Chrome's job, and it already does it well. A
site can't store the model itself and shouldn't try. What a site _can_
cache is the work it does with the model, which is the second half of
this post.

The device matters too. Google's
[guide](https://developer.chrome.com/docs/modern-web-guidance/guides/built-in-ai/language-model)
lists desktop Chrome on Windows, macOS, Linux or a Chromebook Plus, with
16 GB of RAM and 4 or more CPU cores. Phones, Safari, Firefox and Edge
aren't supported.

## Check what the browser can do

Everything starts with one question: can this browser run the model at
all?

```ts title="lib/built-in-ai.ts"
export async function modelAvailability() {
  if (!("LanguageModel" in self)) return "unavailable"
  try {
    return await LanguageModel.availability({
      expectedInputs: [{ type: "text", languages: ["en"] }],
      expectedOutputs: [{ type: "text", languages: ["en"] }],
    })
  } catch {
    return "unavailable"
  }
}
```

There are four answers:

| `availability()` | What it means | What the widget does |
| --- | --- | --- |
| `"unavailable"` | Wrong browser, or the device can't run it | Renders nothing |
| `"downloadable"` | Supported, but not downloaded yet | Offers a "Download model" button |
| `"downloading"` | A download is already running | Same button, which shows progress |
| `"available"` | Downloaded and ready | Opens straight to the chat |

I hide the button completely when the answer is `"unavailable"`. A chat
that can only say "this doesn't work in your browser" isn't a feature.
The check also has to run in the browser, in an effect, because this site
is prerendered and the server can't know what the visitor's Chrome can do.

TypeScript doesn't know about `LanguageModel` yet, so I wrote a small
type for the parts I use: `availability()`, `create()`,
`promptStreaming()` and `destroy()`.

## Create a session

A session holds the instructions and the conversation so far. The
instructions go in `initialPrompts`, as a system message, and can only be
set when the session is created:

```ts title="lib/built-in-ai.ts"
export function createSession(
  systemPrompt: string,
  onProgress?: (loaded: number) => void,
) {
  return LanguageModel.create({
    expectedInputs: [{ type: "text", languages: ["en"] }],
    expectedOutputs: [{ type: "text", languages: ["en"] }],
    initialPrompts: [{ role: "system", content: systemPrompt }],
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        onProgress?.(event.loaded) // 0 to 1
      })
    },
  })
}
```

If the model still needs downloading, this same call starts the download,
so the widget calls it from the "Download model" button's click handler.
`monitor` reports progress as a fraction, which goes straight into a
`<progress max="1">` element.

## Stream the answer

`promptStreaming()` returns a stream of text. Each chunk is a new piece of
the answer, not the answer so far, so you append them:

```tsx title="components/chat-widget.tsx"
const controller = new AbortController()

const stream = session.promptStreaming(question, {
  signal: controller.signal,
})
for await (const chunk of stream) {
  setAnswer((answer) => answer + chunk)
}
```

The stop button calls `controller.abort()`. That makes the loop throw an
`AbortError`, which the widget treats as "the visitor stopped it", not as
a failure.

The answer is rendered as text, never as HTML. Model output is untrusted,
like anything a user could have typed. The message list is an
`aria-live="polite"` log with `aria-busy` set while an answer streams, so
screen readers announce the answer once instead of word by word.

## Fitting a whole site into a small model

Gemini Nano can't browse the site and can't search it. It only knows what
the session's prompt tells it, and it can hold only a few thousand tokens.
All of my posts together are around 5,000 lines of Markdown, far more
than fits.

So the prompt has two parts.

**A summary of the whole site, always.** It's built from the same data
the pages render: my bio, contact links, work projects, side projects and
why I made each, my toolkit, and every post's title, date, tags,
description and URL. Because it's generated from that data, it stays
current when I add a project or publish a post. It's about 8,000
characters.

```ts title="lib/site-knowledge.ts"
const writing = posts
  .map(
    (post) =>
      `- "${post.title}" (${formatDate(post.date)}): ${post.description} ${site.url}/writing/${post.slug}`,
  )
  .join("\n")
```

**The full text of the post you're reading, when you're on one.** The
widget reads it from the page itself, `document.querySelector("main
article").innerText`, and cuts it at 6,000 characters. On the home page
and the writing index, the summary already covers everything on screen.

Then come the rules, at the top of the prompt: answer only from these
facts, keep it short, include the URL when pointing to a post, and if
the facts don't answer the question, say so and suggest emailing me. A
small model makes things up readily, and the clearest fix is telling it
exactly what it's allowed to know.

The exact context window varies by Chrome version and device, so I
don't trust my budget completely. If Chrome rejects the prompt as too
large, the widget creates the session again without the post text. It
can still answer questions about me and the site, just not quote the
post.

## Keep the session warm

Creating a session isn't free. Chrome has to read the whole prompt, the
8,000 to 14,000 characters above, before it can answer anything. The
first version of the widget did that on the first question, and threw the
session away whenever you closed the panel.

Now it does three things:

- **Start the session when the panel opens.** For a returning visitor the
  model is already `"available"`, and creating a session without a click
  is allowed. Chrome reads the prompt while you're still typing, so the
  first answer starts sooner.
- **Keep it while you stay on the page.** Closing the panel only hides
  it. Open it again and your conversation is still there, and the session
  doesn't need to read the prompt again.
- **Start over when the page changes.** A conversation belongs to one
  page, because the prompt includes that page's post. On navigation the
  widget destroys the old session, which frees the model's memory, and
  creates a new one.

That last step has a trap. TanStack Router updates `location` as soon as
a navigation _starts_, while the old page is still on screen. Start the
new session then, and it reads the old post. The widget waits for
`resolvedLocation`, which changes only once the new page has rendered:

```tsx title="components/chat-widget.tsx"
const pathname = useRouterState({
  select: (state) => (state.resolvedLocation ?? state.location).pathname,
})
```

## Testing it without the model

My development machine can't run Gemini Nano, and CI can't either. So
I test the widget in headless Chrome with a fake `LanguageModel`,
injected before the page loads. It reports `"downloadable"`, rejects
`create()` without a click like the real one, sends a few progress
events, and streams a canned answer word by word.

That covers everything except the model: the download flow, streaming,
the stop button, Escape returning focus to the button, keeping the
conversation across close and reopen, the right post after navigation,
the fallback for a prompt that's too large, and no button at all in a
browser without the API. The quality of the answers I check by hand, in
real Chrome.

## What it can't do

- **Most visitors won't see it.** Desktop Chrome on a capable machine is
  a minority of traffic, and no phone qualifies. That's fine for an
  extra like this. For a feature people depend on, you'd want a fallback
  to a server-side model.
- **The first use is a big download.** A few gigabytes, once per
  browser. The button explains that before it starts.
- **It's a small model.** It summarizes well and follows instructions
  reasonably, but it can still be wrong, so the panel says so.
- **It only knows a summary of the site,** plus the post you're on. Ask
  about a detail from a different post, and it can point you to the post
  but not quote it.

For a personal site, that trade is worth it. A chat that costs nothing
to run, needs no backend and keeps every question on the reader's own
device is something I couldn't have added a year ago. Now it's a few
hundred lines of React.
