import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Metadata } from "next"

import { docsTitle } from "@/app/(docs)/pages"
import { LabelInsetShowcase } from "@/components/label-inset-showcase"

export const metadata: Metadata = {
  title: docsTitle("/label-inset"),
  description:
    "Why a label set flush above a rounded container looks like it overhangs, and how far to nudge it in: about 0.293 of the corner radius.",
}

export default async function Page() {
  // The skill as the agent reads it, minus the frontmatter, for the
  // "View skill" dialog. Read at build time; the page stays static.
  const file = await readFile(
    path.join(process.cwd(), "skills/label-inset/SKILL.md"),
    "utf8"
  )
  const skill = file.replace(/^---\n[\s\S]*?\n---\n+/, "")
  return <LabelInsetShowcase skill={skill} />
}
