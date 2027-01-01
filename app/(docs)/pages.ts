/**
 * Every page in the docs, in nav order.
 *
 * A page's title is written once, here. `PageHeader` prints it and the
 * document title is built from it, so the two can never drift apart. The top
 * nav is built from the same list, under each page's short `nav` name: the
 * bar is only as wide as the reading column, so it cannot hold full titles.
 *
 * `listed: false` keeps a page out of the nav (and off the root redirect)
 * while it is not ready. Its route still works for anyone with the link.
 */
type DocsPage = {
  title: string
  section: string
  /** The short name in the top nav. */
  nav: string
  listed?: boolean
}

export const docsPages = {
  "/dictation-input": {
    title: "Dictation Input",
    section: "Library",
    nav: "Dictation",
    listed: false,
  },
  "/typography": {
    title: "Width & line height",
    section: "Practices",
    nav: "Typography",
  },
  "/concentric-radii": {
    title: "Visually concentric radii",
    section: "Practices",
    nav: "Radii",
  },
  "/label-inset": {
    title: "Optical label inset",
    section: "Practices",
    nav: "Labels",
  },
  "/accessibility": {
    title: "Accessibility",
    section: "Practices",
    nav: "Accessibility",
  },
  "/autofill": {
    title: "Autofill",
    section: "Practices",
    nav: "Autofill",
  },
} as const satisfies Record<string, DocsPage>

export type DocsHref = keyof typeof docsPages

/** The pages the top nav links to, in order. */
export const navPages = (Object.entries(docsPages) as [DocsHref, DocsPage][])
  .filter(([, page]) => page.listed !== false)
  .map(([href, page]) => ({ href, title: page.title, nav: page.nav }))

/** Where the root and the logo lead: the first listed page. */
export const homeHref = navPages[0].href

/** The studio's name, as every title on launchstudio.space ends with it. */
export const SITE_NAME = "Launch Studio"

/**
 * What the browser tab reads: the page's own title, then the studio's, in the
 * main site's format ("Our work | Launch Studio").
 */
export function pageTitle(name: string) {
  return `${name} | ${SITE_NAME}`
}

export function docsTitle(href: DocsHref) {
  return pageTitle(docsPages[href].title)
}
