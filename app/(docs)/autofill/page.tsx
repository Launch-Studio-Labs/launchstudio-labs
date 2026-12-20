import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Metadata } from "next"

import { docsTitle } from "@/app/(docs)/pages"
import { AutofillShowcase } from "@/components/autofill-showcase"

export const metadata: Metadata = {
  title: docsTitle("/autofill"),
  description:
    "The eight kinds of form field worth tagging right, so browsers and password managers fill them.",
}

export default async function Page() {
  // The skill as the agent reads it, minus the frontmatter, for the
  // "View skill" dialog. Read at build time; the page stays static.
  const file = await readFile(
    path.join(process.cwd(), "skills/autofill-review/SKILL.md"),
    "utf8"
  )
  const skill = file.replace(/^---\n[\s\S]*?\n---\n+/, "")
  return <AutofillShowcase skill={skill} />
}
