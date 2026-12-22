import { createFileRoute } from "@tanstack/react-router"
import { caseStudies } from "@/content/case-studies"
import { education, jobs, skills } from "@/content/experience"
import { projects, sideProjects } from "@/content/projects"
import { site } from "@/content/site"
import { posts } from "@/lib/posts"
import { absoluteUrl } from "@/lib/seo"

// /llms.txt (https://llmstxt.org): a Markdown map of the site for AI agents
// and assistants. It's built from the same content as the pages, so a new
// post or project appears here on the next build without editing this file.
// The build prerenders it to a static file, like every other page.

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsTxt(), {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    },
  },
})

function llmsTxt() {
  const writing = posts.map((post) => {
    const updated = post.updated ? `, updated ${post.updated}` : ""
    const url = absoluteUrl(`/writing/${post.slug}`)
    return `- ${link(post.title, url)}: ${post.description} (Published ${post.date}${updated}.)`
  })

  const studies = caseStudies.map(
    (study) =>
      `- ${link(study.seoTitle, absoluteUrl(`/work/${study.slug}`))}: ${study.summary} Role: ${study.role}. Stack: ${study.stack.join(", ")}. Live at ${study.href}.`
  )

  const experience = [
    ...jobs.map(
      (job) => `- ${job.role}, ${job.company} (${job.period}): ${job.summary}`
    ),
    `- ${education.degree}, ${education.school} (${education.year}).`,
  ]

  const work = projects.map(
    (project) =>
      `- ${link(project.title, project.href)}: ${project.description}`
  )

  const sideWork = sideProjects.map((project) => {
    const source = project.source
      ? ` Source: ${link("GitHub", project.source)}.`
      : ""
    return `- ${link(project.title, project.href)} (${project.kind}): ${project.summary} ${project.why}${source}`
  })

  const contact = site.socials.map(
    (social) => `- ${link(social.label, social.href)}`
  )

  return (
    [
      `# ${site.name}`,
      `> ${site.description}`,
      `Personal site of ${site.name}, a ${site.role.toLowerCase()} and React developer at ${link(site.company, site.companyUrl)}, based in ${site.location}, with ${site.years} years of React, Next.js and TypeScript: case studies of client work, articles from day-to-day frontend work, and open-source packages for apps built in Nepal. Every page is prerendered HTML, so the links below can be read without running JavaScript.`,
      `## About\n\n- Name: ${site.name}\n- Headline: ${site.headline.join(" | ")}\n- Role: ${site.role} (React and Next.js)\n- Location: ${site.location}\n- Experience: ${site.years} years of professional frontend development\n- Skills: ${skills.join(", ")}`,
      `## Case studies\n\n${studies.join("\n")}`,
      `## Experience\n\n${experience.join("\n")}`,
      `## Writing\n\n${writing.join("\n")}`,
      `## Other client work\n\n${work.join("\n")}`,
      `## Side projects and packages\n\n${sideWork.join("\n")}`,
      `## Contact\n\n${contact.join("\n")}`,
      [
        "## Optional",
        "",
        `- ${link("Home", absoluteUrl("/"))}: About, case studies, experience, side projects and toolkit.`,
        `- ${link("All case studies", absoluteUrl("/work"))}: Client work, with screenshots.`,
        `- ${link("All writing", absoluteUrl("/writing"))}: Every article, newest first.`,
        `- ${link("Full text", absoluteUrl("/llms-full.txt"))}: Every article in full, in one Markdown file.`,
        `- ${link("Sitemap", absoluteUrl("/sitemap.xml"))}: Every page, with the date it last changed.`,
      ].join("\n"),
    ].join("\n\n") + "\n"
  )
}

/** A Markdown link, with brackets in the text escaped so they can't end it early. */
function link(text: string, href: string) {
  return `[${text.replace(/[[\]]/g, "\\$&")}](${href})`
}
