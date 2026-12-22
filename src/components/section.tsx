import { cn } from "@/lib/utils"

/** Vertical breathing room between sections. */
export function Band() {
  return <div aria-hidden className="h-5" />
}

export function SectionTitle({
  id,
  kicker,
  title,
  subtitle,
  as: Heading = "h2",
  className,
}: {
  id?: string
  kicker: string
  title: string
  subtitle?: string
  as?: "h1" | "h2"
  className?: string
}) {
  return (
    <div className={cn("px-5 pt-12 pb-8 text-center", className)}>
      <p className="mb-2 text-xs font-medium text-yellow-text">{kicker}</p>
      <Heading id={id} className="mb-1 text-base font-semibold text-balance">
        {title}
      </Heading>
      {subtitle && <p className="text-fg-3">{subtitle}</p>}
    </div>
  )
}
