import type { ReactNode } from "react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * A button-styled link down to a section of the same page, e.g. the header's
 * "Get the prompt" to the section holding the prompt. A real link, so it works
 * without script and moves keyboard focus to the target; the shell scrolls
 * it smoothly unless reduced motion is asked for.
 */
export function JumpButton({
  href,
  className,
  children,
}: {
  /** The section's id, with its `#`. */
  href: `#${string}`
  className?: string
  children: ReactNode
}) {
  // A plain <a> with the button's look: Base UI's Button would add
  // role="button" and a link would be announced as a button.
  return (
    <a
      href={href}
      className={cn(
        buttonVariants({ size: "sm", variant: "secondary" }),
        "gap-1.5 pr-3 pl-2.5 text-xs",
        className
      )}
    >
      <ArrowDownIcon />
      {children}
    </a>
  )
}
