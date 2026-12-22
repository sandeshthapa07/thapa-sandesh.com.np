import { createFileRoute } from "@tanstack/react-router"
import { CaseStudyCard } from "@/components/case-study-card"
import { Band, SectionTitle } from "@/components/section"
import { caseStudies } from "@/content/case-studies"
import { pageTitle, seo } from "@/lib/seo"
import { workSchema } from "@/lib/structured-data"

const title = "React and Next.js case studies"
const description =
  "Case studies from my work as a senior React developer in Nepal: a Next.js billing and inventory app, an AI assistant with user approvals, and an art marketplace."

export const Route = createFileRoute("/work/")({
  head: () =>
    seo({
      title: pageTitle(title),
      description,
      path: "/work",
      jsonLd: workSchema({ title, description, studies: caseStudies }),
    }),
  component: Work,
})

function Work() {
  return (
    <>
      <SectionTitle
        as="h1"
        kicker="Work"
        title="Case studies"
        subtitle="What I built, how, and why, from the frontend out"
        className="pt-16 pb-10 sm:pt-24"
      />
      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {caseStudies.map((study, index) => (
          <CaseStudyCard
            key={study.slug}
            study={study}
            featured={index === 0}
            headingLevel="h2"
          />
        ))}
      </ul>
      <Band />
      <Band />
    </>
  )
}
