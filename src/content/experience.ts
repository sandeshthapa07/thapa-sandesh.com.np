// Work history and education, from the CV. Shown on the home page and in
// the Person structured data.

export type Job = {
  role: string
  company: string
  href?: string
  /** As shown, e.g. "Nov 2022 – Present". */
  period: string
  /** ISO dates for structured data. */
  start: string
  end?: string
  summary: string
  /** Case study slugs under /work. */
  work?: string[]
}

export const jobs: Job[] = [
  {
    role: "Senior Frontend Developer",
    company: "AITC International",
    href: "https://aitc.ai",
    period: "Nov 2022 – Present",
    start: "2022-11",
    summary:
      "Led the frontend of Kuver Books from architecture to launch, built Kuver Assistant on the Gemini API, and the Annapurna Art marketplace. Mentor about 10 junior developers and lead frontend code reviews across projects.",
    work: ["kuver-books", "kuver-assistant", "annapurna-art"],
  },
  {
    role: "Frontend Developer",
    company: "Dasmalab Technologies",
    period: "Apr 2022 – Sep 2022",
    start: "2022-04",
    end: "2022-09",
    summary:
      "Built order entry, billing and inventory modules for a restaurant chain, bringing order processing and stock tracking into one application.",
  },
  {
    role: "Frontend Developer",
    company: "Deerhold Nepal",
    period: "Apr 2021 – Sep 2021",
    start: "2021-04",
    end: "2021-09",
    summary:
      "Developed employee attendance and leave tracking interfaces for Deerhold Resource Management (DRM), an internal HR application.",
  },
]

export const education = {
  degree: "BSc in Computer Science and Information Technology",
  school: "Patan Multiple Campus, Tribhuvan University",
  year: "2022",
}

/** What I work with, for the Person schema's knowsAbout and llms.txt. */
export const skills = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "React Server Components",
  "Server Actions",
  "Tailwind CSS",
  "shadcn/ui",
  "Radix UI",
  "React Hook Form",
  "Zod",
  "Zustand",
  "TanStack Query",
  "Web accessibility",
  "Frontend architecture",
  "Vercel AI SDK",
  "Gemini API",
  "Generative UI",
  "Figma MCP",
  "Design to code",
  "Design tokens",
  "Vitest",
  "GitHub Actions",
  "Cloudflare",
]
