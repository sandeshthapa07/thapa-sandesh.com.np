// Chrome's built-in AI (the Prompt API): Gemini Nano, running on the
// visitor's device. Stable for web pages from Chrome 148 on desktop.
// https://developer.chrome.com/docs/ai/prompt-api
//
// TypeScript's DOM types don't include it yet, so this file types only the
// parts the chat widget uses.

export type ModelAvailability =
  "unavailable" | "downloadable" | "downloading" | "available"

type Message = { role: "system" | "user" | "assistant"; content: string }

type ModelIO = { type: "text"; languages?: string[] }

type CreateOptions = {
  initialPrompts?: Message[]
  expectedInputs?: ModelIO[]
  expectedOutputs?: ModelIO[]
  monitor?: (monitor: EventTarget) => void
}

export type LanguageModelSession = {
  promptStreaming: (
    input: string,
    options?: { signal?: AbortSignal }
  ) => ReadableStream<string> & AsyncIterable<string>
  destroy: () => void
}

type LanguageModelStatic = {
  availability: (options?: CreateOptions) => Promise<ModelAvailability>
  create: (options?: CreateOptions) => Promise<LanguageModelSession>
}

declare global {
  var LanguageModel: LanguageModelStatic | undefined
}

const io: Pick<CreateOptions, "expectedInputs" | "expectedOutputs"> = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
}

/** "unavailable" covers other browsers, mobile, and devices that can't run it. */
export async function modelAvailability(): Promise<ModelAvailability> {
  if (typeof self === "undefined" || !("LanguageModel" in self)) {
    return "unavailable"
  }
  try {
    return await self.LanguageModel!.availability(io)
  } catch {
    return "unavailable"
  }
}

/**
 * Starts a session. If the model still has to download, this starts the
 * download, which Chrome only allows from a user gesture such as a click.
 * `onProgress` gets a fraction from 0 to 1.
 */
export function createSession(
  systemPrompt: string,
  onProgress?: (loaded: number) => void
) {
  return self.LanguageModel!.create({
    ...io,
    initialPrompts: [{ role: "system", content: systemPrompt }],
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        onProgress?.((event as ProgressEvent).loaded)
      })
    },
  })
}
