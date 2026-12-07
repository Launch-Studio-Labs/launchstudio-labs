import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr"

import { cn } from "@/lib/utils"
import { WAVY_HEIGHT, wavyPath } from "@/lib/wavy-path"

/** Wider than the reading column ever gets (36rem). */
const RULE_WIDTH = 720
const RULE = wavyPath(RULE_WIDTH, { loose: true })

/**
 * The line that closes every docs page, on the reading column's own edges:
 * where these practices come from, and one quiet link to the studio. The link is the same quiet color as the line beside
 * it; its arrow is what marks it as a link, and it darkens on hover.
 */
export function AppFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "mx-auto flex w-full max-w-content flex-col gap-6 text-sm text-muted-foreground",
        className
      )}
    >
      {/* The divider, in the same pencil as the nav's underline. Drawn
          longer than any column and cropped to the footer's width. */}
      <div aria-hidden className="h-1.5 overflow-hidden">
        <svg
          width={RULE_WIDTH}
          height={WAVY_HEIGHT}
          fill="none"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="max-w-none stroke-border"
        >
          <path d={RULE} />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p>We use these practices daily at our studio.</p>
        <a
          href="https://launchstudio.space"
          target="_blank"
          rel="noopener"
          className="relative flex items-center gap-1 rounded-md outline-offset-2 outline-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-2 pointer-coarse:before:absolute pointer-coarse:before:-inset-x-2 pointer-coarse:before:-inset-y-3 pointer-coarse:before:content-['']"
        >
          Learn about us
          <ArrowUpRightIcon aria-hidden className="size-3.5" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </footer>
  )
}
