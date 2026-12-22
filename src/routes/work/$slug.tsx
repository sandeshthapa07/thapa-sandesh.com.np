import { Fragment } from "react"
import { usePostHog } from "@posthog/react"
import { Link, createFileRoute, notFound } from "@tanstack/react-router"
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react"
import { FigmaMcpFlow } from "@/components/figma-mcp-flow"
import { BrowserFrame, ShotFigure } from "@/components/screenshot"
import { caseStudies, findCaseStudy } from "@/content/case-studies"
import type { CaseStudy, CaseStudySection, Shot } from "@/content/case-studies"
import { site } from "@/content/site"
import { pageTitle, seo } from "@/lib/seo"
import { caseStudySchema } from "@/lib/structured-data"

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const study = findCaseStudy(params.slug)
    if (!study) throw notFound()
    return study
  },
  head: ({ loaderData: study }) => {
    if (!study) return {}
    return seo({
      title: pageTitle(study.seoTitle),
      description: study.description,
      path: `/work/${study.slug}`,
      article: { publishedTime: study.updated },
      jsonLd: caseStudySchema(study),
    })
  },
  component: CaseStudyPage,
})

const inlineLink =
  "underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-yellow-deep"

function CaseStudyPage() {
  const study = Route.useLoaderData()
  const siteDomain = new URL(study.href).hostname
  // Screenshot frames show where the screen lives: the app, or the site.
  const domain = study.appDomain ?? siteDomain
  // Screenshots sit between the sections, one after each section from the
  // second on, so the page alternates reading and looking. Any left over
  // close the page.
  const inline = study.gallery.slice(0, study.sections.length - 1)
  const rest = study.gallery.slice(inline.length)

  return (
    <article className="pt-10 pb-16 sm:pt-16">
      <div className="mx-auto max-w-[720px] px-2 sm:px-5">
        <Link
          to="/work"
          className="inline-flex items-center gap-1.5 text-sm text-fg-3 transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> All case studies
        </Link>
        <header className="mt-10">
          <p className="font-mono text-[11px] tracking-[0.16em] text-yellow-text uppercase">
            Case study · {study.client}
          </p>
          <h1 className="mt-4 text-3xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-[40px]">
            {study.title}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-pretty text-fg-2">
            {study.summary}
          </p>
          <VisitLink study={study} domain={siteDomain} />
        </header>
      </div>

      <div className="mx-auto mt-10 max-w-[1000px] px-1 sm:mt-12 sm:px-4">
        <figure>
          <BrowserFrame shot={study.cover} domain={domain} priority />
          <figcaption className="mt-3.5 text-center text-[13px] text-fg-3">
            {study.cover.caption}
          </figcaption>
        </figure>
      </div>

      <div className="mx-auto mt-12 max-w-[720px] px-2 sm:px-5">
        <Facts study={study} />
        <Contents study={study} />

        {study.sections.map((section, index) => (
          <Fragment key={section.heading}>
            {index > 0 && inline[index - 1] && (
              <ShotFigure
                shot={inline[index - 1]}
                domain={domain}
                className="my-12 sm:-mx-10"
              />
            )}
            <Section section={section} domain={domain} />
          </Fragment>
        ))}

        {rest.length > 0 && (
          <div className="mt-14 grid grid-cols-1 items-end gap-10 sm:-mx-10">
            {rest.map((shot) => (
              <ShotFigure key={shot.src} shot={shot} domain={domain} />
            ))}
          </div>
        )}

        <section id="lessons" className="prose mt-14 scroll-mt-6">
          <h2>
            <span>What I&apos;d take to the next project</span>
          </h2>
          <ul>
            {study.lessons.map((lesson) => (
              <li key={lesson}>{lesson}</li>
            ))}
          </ul>
        </section>

        <AuthorNote />
        <NextStudy current={study} />
      </div>
    </article>
  )
}

function VisitLink({ study, domain }: { study: CaseStudy; domain: string }) {
  const posthog = usePostHog()
  return (
    <a
      href={study.href}
      target="_blank"
      rel="noreferrer"
      onClick={() =>
        posthog.capture("project_visited", {
          project: study.title,
          project_type: "case_study",
          link: "site",
        })
      }
      className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
    >
      Visit {domain} <ArrowUpRight className="size-3.5" />
    </a>
  )
}

function Facts({ study }: { study: CaseStudy }) {
  return (
    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-[18px] bg-line ring-1 ring-line sm:grid-cols-2">
      <Fact label="Role">{study.role}</Fact>
      <Fact label="When">{study.period}</Fact>
      <Fact label="Built for" wide>
        {study.audience}
      </Fact>
      <Fact label="What I did" wide>
        <ul className="space-y-1.5">
          {study.highlights.map((highlight) => (
            <li key={highlight} className="flex gap-2">
              <span
                aria-hidden
                className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-yellow-deep"
              />
              {highlight}
            </li>
          ))}
        </ul>
      </Fact>
      <Fact label="Stack" wide>
        <ul className="flex flex-wrap gap-1.5">
          {study.stack.map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-panel-2 px-2.5 py-0.5 font-mono text-[11px] text-fg-2"
            >
              {tag}
            </li>
          ))}
        </ul>
      </Fact>
    </dl>
  )
}

function Fact({
  label,
  wide,
  children,
}: {
  label: string
  wide?: boolean
  children: React.ReactNode
}) {
  return (
    <div className={`bg-panel px-5 py-4 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="font-mono text-[11px] tracking-[0.08em] text-fg-3 uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm text-foreground">{children}</dd>
    </div>
  )
}

// "On this page": a case study is long, so its sections are listed up
// front and each one can be linked to directly.
function Contents({ study }: { study: CaseStudy }) {
  const entries = [
    ...study.sections.map((section) => ({
      id: section.id,
      label: section.heading,
    })),
    { id: "lessons", label: "What I'd take to the next project" },
  ]

  return (
    <nav
      aria-labelledby="contents-title"
      className="mt-6 rounded-[18px] border border-line px-5 py-4 sm:px-6"
    >
      <h2
        id="contents-title"
        className="font-mono text-[11px] tracking-[0.08em] text-fg-3 uppercase"
      >
        On this page
      </h2>
      <ol className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {entries.map((entry, index) => (
          <li key={entry.id} className="flex gap-2.5">
            <span className="w-4 shrink-0 font-mono text-xs text-fg-3 tabular-nums">
              {index + 1}
            </span>
            <a
              href={`#${entry.id}`}
              className="text-fg-2 transition-colors hover:text-foreground"
            >
              {entry.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function Section({
  section,
  domain,
}: {
  section: CaseStudySection
  domain: string
}) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className="mt-12 scroll-mt-6"
    >
      <div className="prose">
        <h2 id={`${section.id}-title`}>
          <span>{section.heading}</span>
        </h2>
        {section.body.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
        {section.points && (
          <ul>
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}
      </div>
      {section.figure === "figma-mcp" && <FigmaMcpFlow className="mt-8" />}
      {section.steps && (
        <ol className="mt-8 space-y-2.5">
          {section.steps.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-4 rounded-[18px] bg-panel px-5 py-4 sm:px-6"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-yellow font-mono text-xs font-medium text-[#111]">
                {index + 1}
              </span>
              <div>
                <h3 className="text-[15px] font-medium">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-2">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {section.shots && <SectionShots shots={section.shots} domain={domain} />}
    </section>
  )
}

// A section's screenshots: desktop ones one under another, phones side by
// side.
function SectionShots({ shots, domain }: { shots: Shot[]; domain: string }) {
  const phones = shots.filter((shot) => shot.phone)
  const desktops = shots.filter((shot) => !shot.phone)
  return (
    <div className="mt-10 space-y-10 sm:-mx-10">
      {desktops.map((shot) => (
        <ShotFigure key={shot.src} shot={shot} domain={domain} />
      ))}
      {phones.length > 0 && (
        <div className="grid grid-cols-2 items-start gap-4 sm:gap-8">
          {phones.map((shot) => (
            <ShotFigure key={shot.src} shot={shot} domain={domain} />
          ))}
        </div>
      )}
    </div>
  )
}

function AuthorNote() {
  return (
    <aside className="mt-14 flex items-start gap-4 rounded-[18px] bg-panel p-5 sm:p-6">
      <img
        src="/me.jpg"
        alt=""
        width={48}
        height={48}
        loading="lazy"
        className="size-12 shrink-0 rounded-full object-cover"
      />
      <div className="text-sm leading-relaxed text-fg-2">
        <p>
          <Link
            to="/"
            rel="author"
            className={`font-medium text-foreground ${inlineLink}`}
          >
            {site.name}
          </Link>{" "}
          is a {site.role.toLowerCase()} in {site.location}, with {site.years}{" "}
          years of React, Next.js and TypeScript.
        </p>
        <p className="mt-2">
          Building something in React?{" "}
          <a
            href={`mailto:${site.email}`}
            className={`text-foreground ${inlineLink}`}
          >
            Say hi
          </a>
          .
        </p>
      </div>
    </aside>
  )
}

function NextStudy({ current }: { current: CaseStudy }) {
  const index = caseStudies.findIndex((study) => study.slug === current.slug)
  const next = caseStudies[(index + 1) % caseStudies.length]
  if (next.slug === current.slug) return null

  return (
    <nav aria-label="Next case study" className="mt-6">
      <Link
        to="/work/$slug"
        params={{ slug: next.slug }}
        className="group flex items-center justify-between gap-4 rounded-[18px] border border-line px-5 py-4 transition-colors hover:bg-panel sm:px-6"
      >
        <span>
          <span className="block font-mono text-[11px] tracking-[0.08em] text-fg-3 uppercase">
            Next case study
          </span>
          <span className="mt-1 block text-[15px] font-medium">
            {next.title}
          </span>
        </span>
        <ArrowRight className="size-4 text-fg-3 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </nav>
  )
}
