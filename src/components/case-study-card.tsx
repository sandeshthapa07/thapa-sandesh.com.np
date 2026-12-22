import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import type { CaseStudy } from "@/content/case-studies"
import { cn } from "@/lib/utils"

/**
 * A case study as a card: the cover screenshot, what it is and what I did.
 * The whole card links to /work/<slug>. A featured card spans both columns
 * on wider screens, with its text beside the screenshot.
 */
export function CaseStudyCard({
  study,
  featured,
  headingLevel: Heading = "h3",
}: {
  study: CaseStudy
  featured?: boolean
  headingLevel?: "h2" | "h3"
}) {
  const domain = new URL(study.href).hostname

  return (
    <li
      className={cn(
        "group relative flex flex-col rounded-[18px] bg-panel p-2.5 transition-colors has-[a:hover]:bg-panel-2",
        featured &&
          "md:col-span-2 md:grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-center md:gap-3"
      )}
    >
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-line">
        <img
          src={study.cover.src}
          alt={study.cover.alt}
          width={1360}
          height={850}
          loading="lazy"
          decoding="async"
          className="aspect-16/10 w-full object-cover object-top transition-transform duration-700 ease-out-quint group-has-[a:hover]:scale-[1.02] motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-1 flex-col px-4 pt-5 pb-4 sm:px-5 sm:pb-5">
        <div className="flex items-center justify-between gap-4">
          <span className="rounded-full border border-yellow-text/40 px-2 py-px font-mono text-[10px] tracking-[0.08em] text-yellow-text uppercase">
            Case study
          </span>
          <span className="font-mono text-xs text-fg-3">{domain}</span>
        </div>
        <Heading className="mt-4 text-[15px] font-medium">
          <Link
            to="/work/$slug"
            params={{ slug: study.slug }}
            className="outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {study.title}
          </Link>
        </Heading>
        <p className="mt-1.5 text-sm leading-relaxed text-fg-2">
          {study.summary}
        </p>
        <ul className="mt-4 space-y-1.5 text-sm text-fg-3">
          {study.highlights.slice(0, featured ? 4 : 3).map((highlight) => (
            <li key={highlight} className="flex gap-2">
              <span
                aria-hidden
                className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-yellow-deep"
              />
              {highlight}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <ul className="flex flex-wrap gap-1.5">
            {study.stack.slice(0, 3).map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-panel-2 px-2.5 py-0.5 font-mono text-[11px] text-fg-2"
              >
                {tag}
              </li>
            ))}
          </ul>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
            Read case study
            <ArrowRight className="size-3.5 transition-transform group-has-[a:hover]:translate-x-0.5" />
          </span>
        </div>
      </div>
    </li>
  )
}
