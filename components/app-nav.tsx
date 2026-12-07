"use client"

import { useEffect, useMemo, useRef, useState, type RefObject } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { homeHref, navPages } from "@/app/(docs)/pages"
import { cn } from "@/lib/utils"
import { WAVY_HEIGHT, wavyPath } from "@/lib/wavy-path"

/** A keyboard focus ring for the bar's links: 2px, 2px clear, 3:1 or better. */
const FOCUS =
  "rounded-md outline-offset-2 outline-foreground focus-visible:outline-2"

/** The links' side padding. The underline spans the text, not the padding. */
const LINK_PAD = 8
/**
 * The underline under the current page. It is one continuous line running
 * under every link, with only the stretch under the current one drawn: when
 * the page changes, that stretch flows along the line to the new link rather
 * than one underline vanishing and another appearing.
 *
 * Drawn with a dash: the dash is as long as the link's text and its offset is
 * where the link starts, so moving it is two transitioned stroke properties
 * and going back and forth quickly retargets mid-flight. With reduced motion
 * it jumps.
 */
function NavUnderline({
  navRef,
  activeHref,
}: {
  navRef: RefObject<HTMLElement | null>
  activeHref: string | undefined
}) {
  const [box, setBox] = useState<{
    width: number
    at: { x: number; width: number } | null
  } | null>(null)
  // Off for the first placement, so the line is simply there on load and
  // only flows on a real page change.
  const [flowing, setFlowing] = useState(false)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const read = () => {
      const link = activeHref
        ? nav.querySelector<HTMLElement>(`a[href="${activeHref}"]`)
        : null
      setBox({
        width: nav.offsetWidth,
        at: link
          ? {
              x: link.offsetLeft + LINK_PAD,
              width: link.offsetWidth - LINK_PAD * 2,
            }
          : null,
      })
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(nav)
    // The links' widths settle once the webfont lands.
    void document.fonts?.ready.then(read)
    return () => observer.disconnect()
  }, [navRef, activeHref])

  useEffect(() => {
    if (!box || flowing) return
    const frame = requestAnimationFrame(() => setFlowing(true))
    return () => cancelAnimationFrame(frame)
  }, [box, flowing])

  const d = useMemo(() => (box ? wavyPath(box.width) : ""), [box])
  if (!box) return null
  const { width, at } = box

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={WAVY_HEIGHT}
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      className="pointer-events-none absolute bottom-0.5 left-0 overflow-visible stroke-[#6f6c66] dark:stroke-[#a8a59f]"
    >
      <path
        d={d}
        // Lengths along the line are then in px across, wave or no wave.
        pathLength={width}
        strokeDasharray={`${at ? at.width : 0} ${width * 2}`}
        strokeDashoffset={at ? -at.x : 0}
        className={cn(
          "ease-morph motion-reduce:transition-none",
          flowing &&
            "transition-[stroke-dashoffset,stroke-dasharray,opacity] duration-400",
          at ? "opacity-100" : "opacity-0"
        )}
      />
    </svg>
  )
}

/**
 * The bar across the top of every docs page, exactly as wide as the reading
 * column so the logo, the nav and the copy share one left and one right edge.
 * Logo and "Labs" on the left, the pages on the right; on a narrow screen the
 * pages drop to a second row instead of squeezing.
 *
 * The current page is marked by more than color: a pencil underline sits
 * under it (see `NavUnderline`), and it carries `aria-current`.
 */
export function AppNav({ className }: { className?: string }) {
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)
  const activeHref = navPages.find((page) => page.href === pathname)?.href

  return (
    <header
      className={cn(
        "mx-auto flex w-full max-w-content flex-wrap items-center justify-between gap-x-6 gap-y-3",
        className
      )}
    >
      {/* One link, read as "Launch Studio Labs". */}
      <Link href={homeHref} className={cn("flex items-center gap-2", FOCUS)}>
        <Image
          src="/launch-studio-logo.svg"
          alt="Launch Studio"
          width={142}
          height={16}
          className="outline-none"
          priority
        />
        {/* The hand font sits low and small for its size, so it is set
            larger than the wordmark and lifted a touch to share its line. */}
        <span className="-translate-y-px -rotate-3 font-hand text-[26px] leading-none font-medium text-[#6f6c66] dark:text-[#a8a59f]">
          Labs
        </span>
      </Link>

      {/* -mx-2: the links' padding hangs outside, so their text lines up
          with the column's edge. */}
      <nav
        ref={navRef}
        aria-label="Pages"
        className="relative -mx-2 flex items-center"
      >
        {navPages.map((page) => {
          const active = pathname === page.href
          return (
            <Link
              key={page.href}
              href={page.href}
              title={page.title}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative px-2 py-2 text-sm transition-colors duration-150 ease-out pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-1 pointer-coarse:before:content-['']",
                FOCUS,
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {page.nav}
            </Link>
          )
        })}
        <NavUnderline navRef={navRef} activeHref={activeHref} />
      </nav>
    </header>
  )
}
