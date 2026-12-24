// Everything the chat widget knows about Sandesh and this site, built from
// the same data the pages render, so it stays current when they change.
// Gemini Nano has a small context window, so this is a summary: all of the
// facts, but only titles and descriptions for posts. The widget adds the
// full text of the post you're reading.

import { projects, sideProjects } from "@/content/projects"
import { site } from "@/content/site"
import { toolkit } from "@/content/toolkit"
import { formatDate, posts } from "@/lib/posts"

// Mirrors the bio in the home page hero (routes/index.tsx).
const about = `${site.name} is a ${site.role.toLowerCase()} at ${site.company} (${site.companyUrl}), living and working in ${site.location}. Sandesh cares a lot about craft and accessibility: the spacing, the focus states, the motion that stays out of the way, and interfaces that feel fast and effortless. On this site, Sandesh writes about lessons and discoveries from the work.`

const contact = [
  `Email: ${site.email}`,
  ...site.socials
    .filter((social) => social.label !== "Email")
    .map((social) => `${social.label}: ${social.href}`),
  `Website: ${site.url}`,
].join("\n")

const work = projects
  .map(
    (project) =>
      `- ${project.title}${project.badge ? ` (${project.badge})` : ""}: ${project.description} ${project.href}`
  )
  .join("\n")

const sideWork = sideProjects
  .map((project) => {
    const links = [
      project.href,
      project.source && `source: ${project.source}`,
      project.post && `post: ${site.url}/writing/${project.post}`,
    ]
      .filter(Boolean)
      .join(", ")
    return `- ${project.title} (${project.kind}): ${project.summary} Why: ${project.why} Links: ${links}`
  })
  .join("\n")

const tools = toolkit.map((tool) => `${tool.name} (${tool.note})`).join(", ")

const writing = posts
  .map(
    (post) =>
      `- "${post.title}" (${formatDate(post.date)}, ${post.readingMinutes} min, tags: ${post.tags.join(", ")}): ${post.description} ${site.url}/writing/${post.slug}`
  )
  .join("\n")

export const siteKnowledge = `ABOUT ${site.name.toUpperCase()}
${about}

CONTACT
${contact}

WORK PROJECTS (products and stores Sandesh has shipped)
${work}

SIDE PROJECTS (made on Sandesh's own time; Sandesh wrote these descriptions, so "my" and "I" mean Sandesh)
${sideWork}

TOOLKIT (what Sandesh uses every day)
${tools}

WRITING (${posts.length} posts, newest first)
${writing}

THIS WEBSITE
${site.url}: a home page (bio, projects, side projects, toolkit, latest writing) and a writing section at ${site.url}/writing. Built with TanStack Start, React and Tailwind CSS. Posts are Markdown files turned into HTML at build time. Hosted on Cloudflare. This chat runs on Gemini Nano, the model built into Chrome, on the visitor's own device.`
