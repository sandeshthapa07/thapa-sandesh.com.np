import { ArrowDown, ArrowRight } from "lucide-react"
import { Fragment } from "react"
import { cn } from "@/lib/utils"

// How a Figma frame became code in Kuver Books: the design, the Figma MCP
// server and the tools it was called with, the coding agent, and the app.
// Drawn in HTML so it follows the theme and stacks on narrow screens.

const stages = [
  {
    label: "Figma",
    title: "Design file",
    items: ["Frames for each screen", "Variables: colour, spacing, type"],
    tone: "tone-pink",
  },
  {
    label: "MCP",
    title: "Figma MCP server",
    items: ["get_variable_defs", "get_design_context", "get_screenshot"],
    tone: "tone-violet",
    mono: true,
  },
  {
    label: "Agent",
    title: "AI coding agent",
    items: [
      "Maps variables to tokens",
      "Adapts reference code to our components",
    ],
    tone: "tone-amber",
  },
  {
    label: "Code",
    title: "Next.js app",
    items: ["Tailwind theme tokens", "shadcn/ui + Radix", "Feature modules"],
    tone: "tone-emerald",
  },
]

export function FigmaMcpFlow({ className }: { className?: string }) {
  return (
    <figure className={cn("sm:-mx-10", className)}>
      <div className="flex flex-col items-stretch gap-2 rounded-[18px] bg-panel p-3 sm:p-4 lg:flex-row lg:items-center">
        {stages.map((stage, index) => (
          <Fragment key={stage.title}>
            {index > 0 && (
              <span
                aria-hidden
                className="grid place-items-center text-fg-3 lg:w-4"
              >
                <ArrowDown className="size-4 lg:hidden" />
                <ArrowRight className="hidden size-4 lg:block" />
              </span>
            )}
            <div
              className={`${stage.tone} flex-1 rounded-xl bg-background px-4 py-3.5 ring-1 ring-line lg:self-stretch`}
            >
              <p className="font-mono text-[10px] tracking-[0.12em] text-(--tone-text) uppercase">
                {stage.label}
              </p>
              <p className="mt-1 text-sm font-medium">{stage.title}</p>
              <ul className="mt-2 space-y-1">
                {stage.items.map((item) => (
                  <li
                    key={item}
                    className={cn(
                      "text-xs leading-snug text-fg-3",
                      stage.mono && "font-mono text-[11px] text-fg-2"
                    )}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Fragment>
        ))}
      </div>
      <figcaption className="mt-3.5 text-center text-[13px] text-fg-3">
        Design to code in Kuver Books: the agent reads the design through the
        Figma MCP server, then writes it with the project&apos;s own tokens and
        components.
      </figcaption>
    </figure>
  )
}
