import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Metadata } from "next"

import { docsTitle } from "@/app/(docs)/pages"
import { AccessibilityShowcase } from "@/components/accessibility-showcase"

export const metadata: Metadata = {
  title: docsTitle("/accessibility"),
  description:
    "The nine accessibility things worth getting right first, each with the reason it matters.",
}

export default async function Page() {
  // The skill as the agent reads it, minus the frontmatter, for the
  // "View skill" dialog. Read at build time; the page stays static.
  const file = await readFile(
    path.join(process.cwd(), "skills/accessibility-review/SKILL.md"),
    "utf8"
  )
  const skill = file.replace(/^---\n[\s\S]*?\n---\n+/, "")
  return <AccessibilityShowcase skill={skill} />
}
