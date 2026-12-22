import type { Shot } from "@/content/case-studies"
import { cn } from "@/lib/utils"

// Screenshots of live sites, framed so they read as a browser window or a
// phone rather than a flat rectangle on the page. Sizes match the files in
// public/work, so nothing shifts while they load.

const DESKTOP = { width: 1360, height: 850 }
const PHONE = { width: 780, height: 1688 }

export function BrowserFrame({
  shot,
  domain,
  priority,
  className,
}: {
  shot: Shot
  domain: string
  priority?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[14px] bg-panel-2 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(0_0_0/0.35)] ring-1 ring-line",
        className
      )}
    >
      <div aria-hidden className="flex h-8 items-center gap-3 px-3.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="mx-auto max-w-[60%] truncate rounded-md bg-background/70 px-3 py-0.5 font-mono text-[10px] text-fg-3">
          {domain}
        </span>
        <span className="w-[42px]" />
      </div>
      <img
        src={shot.src}
        alt={shot.alt}
        {...DESKTOP}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="block aspect-16/10 w-full bg-white object-cover object-top"
      />
    </div>
  )
}

export function PhoneFrame({
  shot,
  className,
}: {
  shot: Shot
  className?: string
}) {
  return (
    <div
      className={cn(
        "w-full max-w-[260px] rounded-[38px] bg-[#111113] p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_30px_60px_-24px_rgb(0_0_0/0.45)] ring-1 ring-line-strong",
        className
      )}
    >
      <div className="overflow-hidden rounded-[30px] bg-white">
        <img
          src={shot.src}
          alt={shot.alt}
          {...PHONE}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
    </div>
  )
}

/** A framed screenshot with its caption. */
export function ShotFigure({
  shot,
  domain,
  className,
}: {
  shot: Shot
  domain: string
  className?: string
}) {
  return (
    <figure className={cn("flex flex-col items-center", className)}>
      {shot.phone ? (
        <PhoneFrame shot={shot} />
      ) : (
        <BrowserFrame shot={shot} domain={domain} />
      )}
      <figcaption className="mt-3.5 max-w-[560px] text-center text-[13px] leading-relaxed text-fg-3">
        {shot.caption}
      </figcaption>
    </figure>
  )
}
