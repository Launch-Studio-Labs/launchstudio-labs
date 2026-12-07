import { redirect } from "next/navigation"

import { homeHref } from "@/app/(docs)/pages"

/** The site has no page of its own at the root; it opens on the first one. */
export default function Page() {
  redirect(homeHref)
}
