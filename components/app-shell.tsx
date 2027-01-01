"use client"

import { useRef, type ReactNode } from "react"

import { AppFooter } from "@/components/app-footer"
import { AppNav } from "@/components/app-nav"
import { DocsToc } from "@/components/docs-toc"

/**
 * The docs shell: one scrolling panel holding a top bar and the content
 * column under it, both centred on the same measure. There is no sidebar;
 * with a handful of pages the bar carries the whole nav.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <div
      data-slot="shell-scroll"
      className="h-svh scroll-fade [scrollbar-gutter:stable] overflow-y-auto bg-background motion-safe:scroll-smooth"
    >
      {/* First stop for a keyboard: past the bar, straight to the page. */}
      <a
        href="#content"
        className="sr-only top-3 left-3 z-20 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground outline-offset-2 outline-foreground focus-visible:not-sr-only focus-visible:absolute focus-visible:outline-2"
      >
        Skip to content
      </a>
      {/*
        From xl, on a page that has a contents list, the list takes the right
        edge (w-44 at right-6), so the right padding grows by its width plus
        its offset: the bar and the column centre in what is left, with the
        same 48px edge on both sides. Pages without one stay centred on the
        screen.

        Decided in CSS, not by the list itself: the list appears after
        hydration, and waiting for it would slide the column sideways on
        load. "Two sections, a later one headed" is the list's own rule
        (two or more headings) as the stylesheet can see it, and like the
        list it passes over sections marked data-toc-ignore.
      */}
      <div className="relative px-5 pt-6 pb-8 sm:px-8 lg:px-12 lg:pb-12 xl:has-[section:not([data-toc-ignore])~section:not([data-toc-ignore])_h2]:pr-[15.5rem]">
        <AppNav />
        {/*
          Every page reads at the same measure: children land in the centre
          column. A child marked data-breakout spans the full width instead,
          for the rare piece that cannot live inside a text column.

          The shell also owns the vertical rhythm: one gap between every
          top-level block on every page, so pages compose blocks and never
          set their own margins. Grouping inside a block is the page's own
          business: gap-6 for parts of one idea, gap-3 inside a panel.
        */}
        <main
          id="content"
          ref={contentRef}
          tabIndex={-1}
          className="grid w-full grid-cols-[minmax(0,1fr)_min(var(--container-content),100%)_minmax(0,1fr)] gap-y-12 pt-14 outline-none *:col-start-2 md:pt-24 [&_:is(h2,h3)]:scroll-mt-12 [&>[data-breakout]]:col-span-3 [&>[data-breakout]]:col-start-1"
        >
          {children}
        </main>
        <AppFooter className="mt-24" />
        {/* The page's contents, against the right edge of the screen, on
            screens wide enough to hold it clear of the column. It sticks
            while the page scrolls. */}
        <div className="absolute top-39 right-6 bottom-0 hidden w-44 xl:block">
          <DocsToc contentRef={contentRef} className="sticky top-24" />
        </div>
      </div>
    </div>
  )
}
