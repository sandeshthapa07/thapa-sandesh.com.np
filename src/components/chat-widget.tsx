import { useEffect, useId, useRef, useState } from "react"
import { usePostHog } from "@posthog/react"
import { useRouterState } from "@tanstack/react-router"
import { ArrowUp, Sparkles, Square, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { site } from "@/content/site"
import {
  createSession,
  modelAvailability,
  type LanguageModelSession,
  type ModelAvailability,
} from "@/lib/built-in-ai"
import { siteKnowledge } from "@/lib/site-knowledge"
import { cn } from "@/lib/utils"

// "Ask about Sandesh": a chat about Sandesh, the site and the page you're
// on, answered by Chrome's built-in Gemini Nano. Nothing is sent to a
// server, so there's no API key and no cost. The launcher only appears in
// browsers that can run the model.

type ChatMessage = { id: number; role: "user" | "assistant"; text: string }

/**
 * Gemini Nano's context window is small. The site knowledge takes about
 * 8,000 characters; this leaves room for most of a post and the
 * conversation. If Chrome still says it's too much, the session starts
 * again without the post (see startSession).
 */
const POST_TEXT_LIMIT = 6_000

/** On a post, its full text. Other pages are already covered by siteKnowledge. */
function postText(pathname: string) {
  if (!pathname.startsWith("/writing/")) return null
  const article = document.querySelector<HTMLElement>("main article")
  if (!article) return null
  const text = article.innerText.replace(/\n{3,}/g, "\n\n")
  return text.length > POST_TEXT_LIMIT
    ? `${text.slice(0, POST_TEXT_LIMIT)}\n[…the post continues]`
    : text
}

function systemPrompt(pathname: string, withPost = true) {
  const post = withPost ? postText(pathname) : null

  return `You are the assistant on ${site.name}'s personal website, ${site.url}. Answer visitors' questions about ${site.name}, their work, projects, writing and this website, using only the facts below.

Rules:
- Keep answers short: a few sentences or a short list.
- Write plain text, without Markdown headings or tables. Include the full URL when you point to a post or project.
- If the facts below don't answer the question, say you don't know and suggest emailing ${site.email}. Never make up facts about ${site.name}.
- Refer to ${site.name} by name. Don't guess personal details that aren't listed.

${siteKnowledge}

THE PAGE THE VISITOR IS ON
${document.title} (${site.url}${pathname})${
    post
      ? `
Full text of this post:
"""
${post}
"""`
      : ""
  }`
}

async function startSession(
  pathname: string,
  onProgress: (loaded: number) => void
) {
  try {
    return await createSession(systemPrompt(pathname), onProgress)
  } catch (error) {
    if ((error as Error).name !== "QuotaExceededError") throw error
    return createSession(systemPrompt(pathname, false), onProgress)
  }
}

function suggestionsFor(pathname: string) {
  return pathname.startsWith("/writing/")
    ? ["Summarize this post", "What are the key takeaways?", "Who is Sandesh?"]
    : [
        "Who is Sandesh?",
        "What has Sandesh built?",
        "Which post should I read first?",
        "How can I contact Sandesh?",
      ]
}

export function ChatWidget() {
  const [availability, setAvailability] = useState<ModelAvailability>()
  const [open, setOpen] = useState(false)
  // Once opened, the panel stays mounted and is only hidden, so closing it
  // keeps the conversation and the model session for this page.
  const [opened, setOpened] = useState(false)
  const launcher = useRef<HTMLButtonElement>(null)
  const posthog = usePostHog()

  // Only in the browser: the model can't be detected during prerendering.
  useEffect(() => {
    modelAvailability().then(setAvailability)
  }, [])

  if (!availability || availability === "unavailable") return null

  return (
    <>
      {!open && (
        <Button
          ref={launcher}
          variant="accent"
          size="pill"
          onClick={() => {
            setOpen(true)
            setOpened(true)
            posthog.capture("ai_chat_opened")
          }}
          className="fixed right-4 bottom-4 z-40 h-11 px-4 shadow-lg sm:right-6 sm:bottom-6"
        >
          <Sparkles aria-hidden />
          Ask about Sandesh
        </Button>
      )}
      {opened && (
        <ChatPanel
          open={open}
          availability={availability}
          onReady={() => setAvailability("available")}
          onClose={() => {
            setOpen(false)
            requestAnimationFrame(() => launcher.current?.focus())
          }}
        />
      )}
    </>
  )
}

function ChatPanel({
  open,
  availability,
  onReady,
  onClose,
}: {
  open: boolean
  availability: ModelAvailability
  onReady: () => void
  onClose: () => void
}) {
  // The resolved location changes only once the new page has rendered, so
  // the post text read for the prompt is never the previous page's.
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  })
  const posthog = usePostHog()
  const titleId = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const session = useRef<Promise<LanguageModelSession> | null>(null)
  const abort = useRef<AbortController | null>(null)
  const nextId = useRef(0)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [download, setDownload] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const needsDownload = availability !== "available"

  // A conversation belongs to one page: start over when the page changes.
  useEffect(() => {
    setMessages([])
    setError(null)
    return () => {
      abort.current?.abort()
      session.current?.then((s) => s.destroy()).catch(() => {})
      session.current = null
    }
  }, [pathname])

  // Gemini Nano is downloaded once per browser and shared by every site,
  // so after the first visit it's ready. Start the session as soon as the
  // panel opens: Chrome reads the site knowledge while you type, and the
  // first answer starts sooner. Only an "available" model can be started
  // without a click.
  useEffect(() => {
    if (!open || needsDownload) return
    input.current?.focus()
    getSession().catch(() => {})
  }, [open, needsDownload, pathname])

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [messages])

  function getSession() {
    if (!session.current) {
      const created = startSession(pathname, setDownload)
      // A failed start (say, a cancelled download) can be retried.
      created.catch(() => {
        if (session.current === created) session.current = null
      })
      session.current = created
    }
    return session.current
  }

  async function startDownload() {
    setError(null)
    setDownload(0)
    try {
      await getSession()
      setDownload(null)
      onReady()
    } catch {
      setDownload(null)
      setError(
        "The model couldn't be downloaded. Check your connection and free disk space, then try again."
      )
    }
  }

  async function send(text: string) {
    const question = text.trim()
    if (!question || streaming) return

    const answerId = nextId.current + 1
    nextId.current += 2
    setDraft("")
    setError(null)
    setStreaming(true)
    setMessages((current) => [
      ...current,
      { id: answerId - 1, role: "user", text: question },
      { id: answerId, role: "assistant", text: "" },
    ])
    posthog.capture("ai_chat_message_sent", { path: pathname })

    const controller = new AbortController()
    abort.current = controller
    try {
      const model = await getSession()
      const stream = model.promptStreaming(question, {
        signal: controller.signal,
      })
      // Chunks are pieces of the answer, not the answer so far.
      for await (const chunk of stream) {
        setMessages((current) =>
          current.map((message) =>
            message.id === answerId
              ? { ...message, text: message.text + chunk }
              : message
          )
        )
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError("Something went wrong while answering. Try asking again.")
      }
    } finally {
      setStreaming(false)
      abort.current = null
      setMessages((current) =>
        current.filter((m) => !(m.id === answerId && m.text === ""))
      )
      input.current?.focus()
    }
  }

  return (
    <section
      role="dialog"
      aria-labelledby={titleId}
      hidden={!open}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose()
      }}
      className={cn(
        "fixed inset-x-2 bottom-2 z-40 h-[min(560px,calc(100dvh-1rem))] animate-in flex-col overflow-hidden rounded-2xl border border-line bg-background shadow-2xl duration-200 ease-out-quint fade-in slide-in-from-bottom-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]",
        // `flex` would override the hidden attribute.
        open ? "flex" : "hidden"
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2
            id={titleId}
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <Sparkles aria-hidden className="size-4 text-yellow-text" />
            Ask about Sandesh
          </h2>
          <p className="mt-0.5 text-xs text-fg-3">
            Gemini Nano, running in Chrome on your device
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className="rounded-full text-fg-2"
        >
          <X aria-hidden />
          <span className="sr-only">Close chat</span>
        </Button>
      </header>

      {needsDownload ? (
        <div className="flex flex-1 flex-col justify-center gap-4 px-5 text-sm text-fg-2">
          <p>
            This chat runs on Chrome's built-in model, so your questions never
            leave your device. Chrome needs to download the model once (a few
            gigabytes).
          </p>
          {download === null ? (
            <Button
              variant="accent"
              size="pill"
              onClick={startDownload}
              className="self-start"
            >
              Download model
            </Button>
          ) : (
            <label className="grid gap-2 text-xs text-fg-3">
              Downloading model… {Math.round(download * 100)}%
              <progress
                max={1}
                value={download}
                className="h-1.5 w-full overflow-hidden rounded-full bg-panel-2 [&::-moz-progress-bar]:bg-yellow-deep [&::-webkit-progress-bar]:bg-panel-2 [&::-webkit-progress-value]:bg-yellow-deep"
              />
            </label>
          )}
          {error && <p className="text-destructive">{error}</p>}
        </div>
      ) : (
        <>
          <div
            ref={log}
            role="log"
            aria-live="polite"
            aria-busy={streaming}
            className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed"
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-fg-2">
                  Ask about Sandesh, the projects, the writing or this page.
                  Answers are generated on your device and can be wrong.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestionsFor(pathname).map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="pill"
                      size="sm"
                      onClick={() => send(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) =>
              message.role === "user" ? (
                <p
                  key={message.id}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-panel px-3.5 py-2 whitespace-pre-wrap"
                >
                  {message.text}
                </p>
              ) : (
                // Model output is untrusted: rendered as text, never HTML.
                <p
                  key={message.id}
                  className="whitespace-pre-wrap text-foreground"
                >
                  {message.text || <span className="text-fg-3">Thinking…</span>}
                </p>
              )
            )}
            {error && <p className="text-destructive">{error}</p>}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              send(draft)
            }}
            className="border-t border-line p-3"
          >
            <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-background px-3 py-2 transition-colors focus-within:border-fg-3">
              <label htmlFor={`${titleId}-input`} className="sr-only">
                Your question
              </label>
              <textarea
                id={`${titleId}-input`}
                ref={input}
                rows={1}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    send(draft)
                  }
                }}
                placeholder="Ask a question…"
                className="[field-sizing:content] max-h-32 min-h-6 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-fg-3"
              />
              {streaming ? (
                <Button
                  type="button"
                  size="icon-sm"
                  onClick={() => abort.current?.abort()}
                  className="rounded-full"
                >
                  <Square aria-hidden className="size-3 fill-current" />
                  <span className="sr-only">Stop answering</span>
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon-sm"
                  disabled={!draft.trim()}
                  className="rounded-full"
                >
                  <ArrowUp aria-hidden />
                  <span className="sr-only">Send</span>
                </Button>
              )}
            </div>
          </form>
        </>
      )}
    </section>
  )
}
