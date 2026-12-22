// Schema.org nodes (JSON-LD) that tell search engines and AI assistants who
// runs this site and what each page is. Passed to seo({ jsonLd }).

import type { CaseStudy } from "@/content/case-studies"
import { education, jobs, skills } from "@/content/experience"
import { site } from "@/content/site"
import type { PostMeta } from "@/lib/posts"
import { absoluteUrl } from "@/lib/seo"
import type { JsonLd } from "@/lib/seo"

const home = absoluteUrl("/")
const ids = {
  person: `${home}#person`,
  website: `${home}#website`,
  blog: `${absoluteUrl("/writing")}#blog`,
  work: `${absoluteUrl("/work")}#work`,
}

/** Enough of the person for an author field to stand on its own. */
const author = {
  "@type": "Person",
  "@id": ids.person,
  name: site.name,
  url: home,
}

// Who I am, in enough detail that a search engine or an assistant asked
// about React developers in Nepal can match the page to the person: the job,
// the city, the skills, the school and the profiles elsewhere that are me.
const person: JsonLd = {
  ...author,
  givenName: "Sandesh",
  familyName: "Thapa",
  image: absoluteUrl("/me.jpg"),
  email: `mailto:${site.email}`,
  jobTitle: site.role,
  disambiguatingDescription: site.headline.join(" | "),
  description: site.description,
  worksFor: {
    "@type": "Organization",
    name: site.company,
    url: site.companyUrl,
  },
  hasOccupation: {
    "@type": "Occupation",
    name: "Frontend Developer",
    occupationLocation: { "@type": "City", name: "Kathmandu" },
    skills: skills.join(", "),
  },
  knowsAbout: skills,
  knowsLanguage: ["en", "ne"],
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: education.school,
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Kathmandu",
    addressCountry: "NP",
  },
  homeLocation: {
    "@type": "Place",
    name: site.location,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kathmandu",
      addressCountry: "NP",
    },
  },
  sameAs: site.socials
    .map((social) => social.href)
    .filter((href) => href.startsWith("http")),
}

/** Past and present employers, as Schema.org roles. */
const workHistory: JsonLd[] = jobs.map((job) => ({
  "@type": "EmployeeRole",
  roleName: job.role,
  startDate: job.start,
  ...(job.end && { endDate: job.end }),
  worksFor: {
    "@type": "Organization",
    name: job.company,
    ...(job.href && { url: job.href }),
  },
}))

const website: JsonLd = {
  "@type": "WebSite",
  "@id": ids.website,
  url: home,
  name: site.name,
  description: site.description,
  inLanguage: "en",
  publisher: { "@id": ids.person },
}

function breadcrumbs(items: Array<{ name: string; path: string }>): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

const postUrl = (post: PostMeta) => absoluteUrl(`/writing/${post.slug}`)

export function homeSchema(): JsonLd[] {
  return [
    website,
    {
      "@type": "ProfilePage",
      "@id": `${home}#profile`,
      url: home,
      name: site.title,
      isPartOf: { "@id": ids.website },
      mainEntity: { ...person, worksFor: workHistory },
    },
  ]
}

export function writingSchema({
  title,
  description,
  posts,
}: {
  title: string
  description: string
  posts: PostMeta[]
}): JsonLd[] {
  return [
    {
      "@type": "Blog",
      "@id": ids.blog,
      url: absoluteUrl("/writing"),
      name: title,
      description,
      inLanguage: "en",
      author,
      isPartOf: { "@id": ids.website },
      blogPost: posts.map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        url: postUrl(post),
        datePublished: post.date,
        dateModified: post.updated ?? post.date,
      })),
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Writing", path: "/writing" },
    ]),
  ]
}

export function postSchema(post: PostMeta): JsonLd[] {
  const url = postUrl(post)
  return [
    {
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      mainEntityOfPage: url,
      url,
      headline: post.title,
      description: post.description,
      image: absoluteUrl("/og.png"),
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      author,
      publisher: author,
      keywords: post.tags,
      inLanguage: "en",
      isPartOf: { "@id": ids.blog },
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Writing", path: "/writing" },
      { name: post.title, path: `/writing/${post.slug}` },
    ]),
  ]
}

const workUrl = (study: CaseStudy) => absoluteUrl(`/work/${study.slug}`)

export function workSchema({
  title,
  description,
  studies,
}: {
  title: string
  description: string
  studies: CaseStudy[]
}): JsonLd[] {
  return [
    {
      "@type": "CollectionPage",
      "@id": ids.work,
      url: absoluteUrl("/work"),
      name: title,
      description,
      inLanguage: "en",
      author,
      isPartOf: { "@id": ids.website },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: studies.map((study, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: workUrl(study),
          name: study.seoTitle,
        })),
      },
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
    ]),
  ]
}

export function caseStudySchema(study: CaseStudy): JsonLd[] {
  const url = workUrl(study)
  return [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      mainEntityOfPage: url,
      url,
      headline: study.seoTitle,
      description: study.description,
      image: [
        study.cover,
        ...study.sections.flatMap((section) => section.shots ?? []),
        ...study.gallery,
      ].map((shot) => absoluteUrl(shot.src)),
      dateModified: study.updated,
      datePublished: study.updated,
      author,
      publisher: author,
      keywords: study.stack,
      inLanguage: "en",
      isPartOf: { "@id": ids.work },
      about: {
        "@type": "SoftwareApplication",
        name: study.title,
        url: study.href,
        description: study.summary,
        applicationCategory: "WebApplication",
        operatingSystem: "Web",
      },
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
      { name: study.title, path: `/work/${study.slug}` },
    ]),
  ]
}
