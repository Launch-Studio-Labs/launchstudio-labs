import type { Metadata } from "next"
import Link from "next/link"

import { ExperimentalBadge } from "@/components/experiments/experimental-badge"
import { experiments } from "@/components/experiments/registry"

export const metadata: Metadata = {
  title: "Experiments · Playground · Launch Studio Labs",
}

/**
 * Everything in components/experiments/registry.ts, newest first. Unlisted
 * like the rest of the playground: the docs never link here.
 */
export default function Page() {
  const list = [...experiments].sort((a, b) => b.added.localeCompare(a.added))

  return (
    <div className="flex w-content max-w-full flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <ExperimentalBadge />
        <p className="text-sm text-muted-foreground">
          Components we are trying out and will probably never ship. They are
          not in the docs, the registry or the skills.
        </p>
      </div>

      <ul className="flex flex-col divide-y divide-border border-y border-border">
        {list.map((experiment) => (
          <li key={experiment.id}>
            <Link
              href={`/playground/experiments/${experiment.id}`}
              className="flex flex-col gap-2 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{experiment.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {experiment.status}, {experiment.added}
                </span>
              </span>
              <span className="text-sm text-muted-foreground">
                {experiment.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
