"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"

/**
 * A sighted person's picture of what a screen reader gets from the page. The
 * site stays where it is and turns into a wireframe: color, pictures and
 * decoration go, and everything a screen reader announces is outlined and
 * tagged in place ("navigation", "heading level 2", "switch, off", an image
 * replaced by its alt text). What a screen reader cannot see disappears;
 * visually hidden text it can see shows up.
 *
 * The tags are an approximation of the browser's accessibility tree, built
 * from the same signals (roles, `aria-label`, `alt`, labels, `aria-hidden`),
 * not a recording of a real screen reader. Close enough to show what is
 * missing.
 */

type LineKind = "landmark" | "heading" | "control" | "image" | "text" | "rule"

type ReadLine = {
  kind: LineKind
  /** What the role is called out loud: "heading level 2", "list, 9 items". */
  role: string
  /** The accessible name, or the run of text. */
  text: string
  /** Spoken after the name: "on", "current page". */
  state?: string
  /** How many landmarks and lists the line sits inside. */
  depth: number
  el: Element
}

/** Read as one stop: the name is taken from inside, nothing below is walked. */
const ATOMIC = new Set([
  "link",
  "button",
  "heading",
  "image",
  "switch",
  "checkbox",
  "radio",
  "slider",
  "textbox",
  "searchbox",
  "combobox",
  "tab",
  "menuitem",
  "option",
  "progressbar",
])

/** Roles whose name comes from a label rather than their own content. */
const LABELLED = new Set([
  "switch",
  "checkbox",
  "radio",
  "slider",
  "textbox",
  "searchbox",
  "combobox",
])

const LANDMARKS: Record<string, string> = {
  banner: "banner",
  navigation: "navigation",
  main: "main",
  contentinfo: "content info",
  complementary: "complementary",
  region: "region",
  form: "form",
  search: "search",
  dialog: "dialog",
}

/** Marks what the view itself draws, so it is neither read nor restyled. */
const LAYER = "data-sr-layer"

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "LINK"])

const clean = (text: string) => text.replace(/\s+/g, " ").trim()

function isHidden(el: Element) {
  if (
    el.hasAttribute("hidden") ||
    el.getAttribute("aria-hidden") === "true" ||
    (el instanceof HTMLElement && el.inert)
  ) {
    return true
  }
  const style = getComputedStyle(el)
  return style.display === "none" || style.visibility === "hidden"
}

/** Flex and grid children count as blocks too: their computed display is. */
function isBlock(el: Element) {
  const display = getComputedStyle(el).display
  return !display.startsWith("inline") && display !== "contents"
}

function roleOf(el: Element): string | null {
  const explicit = el.getAttribute("role")?.trim().split(/\s+/)[0]
  if (explicit) {
    if (explicit === "presentation" || explicit === "none") return null
    return explicit === "img" ? "image" : explicit
  }
  const tag = el.tagName.toLowerCase()
  switch (tag) {
    case "a":
      return el.hasAttribute("href") ? "link" : null
    case "button":
      return "button"
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6":
      return "heading"
    case "img":
      return "image"
    case "nav":
      return "navigation"
    case "main":
      return "main"
    case "aside":
      return "complementary"
    case "header":
    case "footer":
      // Only a page-level header or footer is a landmark.
      return el.parentElement?.closest("main, article, aside, nav, section")
        ? null
        : tag === "header"
          ? "banner"
          : "contentinfo"
    case "section":
      return el.hasAttribute("aria-label") || el.hasAttribute("aria-labelledby")
        ? "region"
        : null
    case "ul":
    case "ol":
      return "list"
    case "li":
      return "listitem"
    case "hr":
      return "separator"
    case "textarea":
      return "textbox"
    case "select":
      return "combobox"
    case "input": {
      const type = (el as HTMLInputElement).type
      if (type === "hidden") return null
      if (type === "checkbox" || type === "radio") return type
      if (type === "range") return "slider"
      if (type === "button" || type === "submit" || type === "reset")
        return "button"
      return "textbox"
    }
    default:
      return null
  }
}

/** The text a name is made of: visible text, labels and alts, in order. */
function textOf(node: Node, skip?: Element): string {
  let out = ""
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      out += child.textContent ?? ""
      return
    }
    if (!(child instanceof Element) || child === skip || isHidden(child)) return
    const label = child.getAttribute("aria-label")
    if (label) {
      out += ` ${label} `
      return
    }
    if (child instanceof HTMLImageElement) {
      out += ` ${child.alt} `
      return
    }
    const inner = textOf(child, skip)
    out += isBlock(child) ? ` ${inner} ` : inner
  })
  return out
}

function nameOf(el: Element, role: string): string {
  const labelledBy = el.getAttribute("aria-labelledby")
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .map((target) => (target ? textOf(target) : ""))
      .join(" ")
    if (clean(text)) return clean(text)
  }
  const label = el.getAttribute("aria-label")
  if (label && clean(label)) return clean(label)
  if (el instanceof HTMLImageElement) return clean(el.alt)
  if (LABELLED.has(role)) {
    const byFor = el.id
      ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
      : null
    const wrapping = byFor ?? el.closest("label")
    if (wrapping) return clean(textOf(wrapping, el))
  }
  if (ATOMIC.has(role) && role !== "image") {
    const own = clean(textOf(el))
    if (own) return own
  }
  return clean(el.getAttribute("title") ?? "")
}

function roleWords(el: Element, role: string) {
  if (role === "heading") {
    const level =
      el.getAttribute("aria-level") ?? el.tagName.match(/^H(\d)$/)?.[1] ?? "2"
    return `heading level ${level}`
  }
  if (role === "textbox" || role === "searchbox") return "text field"
  if (role === "combobox") return "pop-up button"
  return role
}

function stateOf(el: Element, role: string): string | undefined {
  const states: string[] = []
  const checked = el.getAttribute("aria-checked")
  if (role === "switch") {
    const on =
      checked === "true" || (el instanceof HTMLInputElement && el.checked)
    states.push(on ? "on" : "off")
  } else if (role === "checkbox" || role === "radio") {
    const on =
      checked === "true" || (el instanceof HTMLInputElement && el.checked)
    states.push(on ? "checked" : "not checked")
  }
  if (role === "slider") {
    const value =
      el.getAttribute("aria-valuetext") ??
      el.getAttribute("aria-valuenow") ??
      (el instanceof HTMLInputElement ? el.value : null)
    if (value) states.push(value)
  }
  const current = el.getAttribute("aria-current")
  if (current && current !== "false")
    states.push(current === "page" ? "current page" : "current")
  if (el.getAttribute("aria-pressed") === "true") states.push("pressed")
  const expanded = el.getAttribute("aria-expanded")
  if (expanded) states.push(expanded === "true" ? "expanded" : "collapsed")
  if (
    el.getAttribute("aria-disabled") === "true" ||
    (el as HTMLButtonElement).disabled
  )
    states.push("dimmed")
  return states.length ? states.join(", ") : undefined
}

/** Reads the document into lines, the way a screen reader walks it. */
function readPage(root: Element): ReadLine[] {
  const lines: ReadLine[] = []
  let buffer = ""
  let bufferEl: Element | null = null
  let bufferDepth = 0

  const flush = () => {
    const text = clean(buffer)
    if (text && bufferEl) {
      lines.push({
        kind: "text",
        role: "",
        text,
        depth: bufferDepth,
        el: bufferEl,
      })
    }
    buffer = ""
    bufferEl = null
  }
  const push = (line: ReadLine) => {
    flush()
    lines.push(line)
  }

  /** One stop: a control, heading or image, read as a single line. */
  const stop = (el: Element, role: string, depth = currentDepth) => {
    const name = nameOf(el, role)
    // An image with no name is decoration, and is skipped.
    if (role === "image" && !name) return
    push({
      kind:
        role === "heading" ? "heading" : role === "image" ? "image" : "control",
      role: roleWords(el, role),
      text: name,
      state: stateOf(el, role),
      depth,
      el,
    })
  }
  let currentDepth = 0

  const walk = (node: Node, depth: number) => {
    currentDepth = depth
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ""
      if (clean(text) && !bufferEl) {
        bufferEl = node.parentElement
        bufferDepth = depth
      }
      buffer += text
      return
    }
    if (!(node instanceof Element) || SKIP_TAGS.has(node.tagName)) return
    // The view's own tags and exit button are not part of the page.
    if (node.hasAttribute(LAYER)) return
    // An svg with no role is a drawing: nothing for a screen reader.
    if (node.tagName.toLowerCase() === "svg" && !node.hasAttribute("role"))
      return
    if (isHidden(node)) return

    const role = roleOf(node)
    const block = isBlock(node)
    if (block) flush()

    // A label's text is the name of the control inside it, read once with
    // the control rather than again as text of its own.
    if (node.tagName === "LABEL") {
      const controls = Array.from(node.querySelectorAll("*")).filter(
        (child) => LABELLED.has(roleOf(child) ?? "") && !isHidden(child)
      )
      if (controls.length) {
        for (const control of controls) stop(control, roleOf(control)!)
        return
      }
    }

    if (role && ATOMIC.has(role)) {
      stop(node, role)
      return
    }
    if (role === "separator") {
      push({ kind: "rule", role: "separator", text: "", depth, el: node })
      return
    }

    let inner = depth
    if (role && LANDMARKS[role]) {
      push({
        kind: "landmark",
        role: LANDMARKS[role],
        text: nameOf(node, role),
        depth,
        el: node,
      })
      inner += 1
    } else if (role === "list") {
      const items = Array.from(node.children).filter(
        (child) => roleOf(child) === "listitem" && !isHidden(child)
      ).length
      push({
        kind: "landmark",
        role: `list, ${items} ${items === 1 ? "item" : "items"}`,
        text: nameOf(node, role),
        depth,
        el: node,
      })
      inner += 1
    }

    node.childNodes.forEach((child) => walk(child, inner))
    if (block) flush()
  }

  walk(root, 0)
  flush()
  return lines
}

/** The attribute on the root that turns the wireframe on. */
const VIEW = "data-sr-view"

const INK = "#3b5bdb"

/**
 * The wireframe. Everything keeps its box, so nothing moves; only paint
 * changes. Hiding is done with opacity, not visibility: the reader treats
 * `visibility: hidden` as hidden, and an image still has to be read.
 */
const WIREFRAME = `
html[${VIEW}] body {
  position: relative;
  background: #fff !important;
}
html[${VIEW}] [data-slot="shell-scroll"] {
  position: relative;
}
html[${VIEW}] body *:not([${LAYER}], [${LAYER}] *) {
  color: #4a4a4a !important;
  background-color: transparent !important;
  background-image: none !important;
  border-color: #cfcfcf !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
/* What a screen reader cannot see: hidden parts, drawings, and the pixels of
   a picture (its alt text is drawn in its place). */
html[${VIEW}][${VIEW}] body [aria-hidden="true"]:not([${LAYER}]),
html[${VIEW}][${VIEW}] body svg:not([role]),
html[${VIEW}][${VIEW}] body img,
html[${VIEW}][${VIEW}] body [role="img"] > * {
  opacity: 0 !important;
}
/* What only a screen reader can see: visually hidden text, unclipped where
   it stands as a small dashed chip, out of the flow so nothing shifts. */
html[${VIEW}][${VIEW}] body .sr-only {
  width: auto !important;
  height: auto !important;
  margin: 0 !important;
  padding: 0 4px !important;
  overflow: visible !important;
  clip: auto !important;
  clip-path: none !important;
  white-space: nowrap !important;
  border: 1px dashed ${INK} !important;
  border-radius: 3px !important;
  background: #fff !important;
  color: ${INK} !important;
  font: 400 10px/14px var(--font-mono, ui-monospace, monospace) !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
}
/* The skip link is pinned over the logo; in the view it takes the empty
   top right corner instead, clear of the bar's own tags. */
html[${VIEW}][${VIEW}] body a.sr-only[href^="#"] {
  top: 1px !important;
  right: 1px !important;
  left: auto !important;
}
/* Parts that were only a fill keep a line. */
html[${VIEW}][${VIEW}] body [role="separator"],
html[${VIEW}][${VIEW}] body hr {
  background-color: #cfcfcf !important;
}
html[${VIEW}][${VIEW}] body [role="switch"] > *,
html[${VIEW}][${VIEW}] body [data-slot="slider-track"],
html[${VIEW}][${VIEW}] body [data-slot="slider-thumb"] {
  outline: 1px solid #9a9a9a !important;
  outline-offset: -1px;
}
`

type Mark = {
  key: string
  kind: "landmark" | "heading" | "control" | "image"
  tag: string
  /** An image's name, drawn where the picture was. */
  text?: string
  x: number
  y: number
  width: number
  height: number
  /** How far the tag is pushed right to clear a tag already placed. */
  shift: number
}

/** A tag's footprint, estimated: 10px mono is about 6px a character. */
function tagRect(mark: Omit<Mark, "shift">) {
  const width = mark.tag.length * 6.1 + 10
  if (mark.kind === "landmark")
    return { x: mark.x + 9, y: mark.y - 8, width, height: 14 }
  if (mark.kind === "heading")
    return {
      x: mark.x + mark.width + 8,
      y: mark.y + mark.height / 2 - 8,
      width,
      height: 16,
    }
  if (mark.kind === "image")
    return { x: mark.x + 3, y: mark.y + 3, width, height: 16 }
  return { x: mark.x, y: mark.y + mark.height + 2, width, height: 16 }
}

/**
 * Tags that would land on one another are pushed right, past the one already
 * there: on a narrow screen the bar wraps and its tags meet.
 */
function spread(marks: Omit<Mark, "shift">[]): Mark[] {
  const placed: { x: number; y: number; width: number; height: number }[] = []
  return marks.map((mark) => {
    const rect = tagRect(mark)
    const start = rect.x
    for (let pass = 0; pass < 6; pass++) {
      const hit = placed.find(
        (other) =>
          rect.x < other.x + other.width + 4 &&
          other.x < rect.x + rect.width + 4 &&
          rect.y < other.y + other.height + 3 &&
          other.y < rect.y + rect.height + 3
      )
      if (!hit) break
      rect.x = hit.x + hit.width + 4
    }
    placed.push(rect)
    return { ...mark, shift: rect.x - start }
  })
}

/** How far a landmark's outline stands off the element it marks. */
const LANDMARK_OFFSET = 6
const CONTROL_OFFSET = 2

/**
 * Turns what the reader found into marks placed over the page, in the
 * coordinates of the layer's container, so they scroll with it.
 */
function measure(container: HTMLElement): Mark[] {
  const frame = container.getBoundingClientRect()
  const left = frame.left + container.clientLeft - container.scrollLeft
  const top = frame.top + container.clientTop - container.scrollTop
  const marks: Omit<Mark, "shift">[] = []

  readPage(document.body).forEach((line, index) => {
    if (line.kind === "text" || line.kind === "rule") return
    let rect = line.el.getBoundingClientRect()
    if (line.kind === "heading") {
      // The heading's words, not its full-width box: the tag follows them.
      const range = document.createRange()
      range.selectNodeContents(line.el)
      rect = range.getBoundingClientRect()
    }
    if (rect.width < 1 || rect.height < 1) return
    // Visually hidden controls are already drawn as their own chip.
    if (line.kind === "control" && line.el.classList.contains("sr-only")) return

    const visible = clean((line.el as HTMLElement).innerText ?? "")
    const named = line.kind !== "image" && line.text && line.text !== visible
    const tag = [
      [line.role, named ? line.text : ""].filter(Boolean).join(": "),
      line.state,
    ]
      .filter(Boolean)
      .join(", ")

    const offset =
      line.kind === "landmark"
        ? LANDMARK_OFFSET
        : line.kind === "control"
          ? CONTROL_OFFSET
          : 0
    marks.push({
      key: `${index}-${line.kind}`,
      kind: line.kind,
      tag,
      text: line.kind === "image" ? line.text : undefined,
      x: Math.max(rect.left - left - offset, 1),
      y: rect.top - top - offset,
      width: rect.width + offset * 2,
      height: rect.height + offset * 2,
    })
  })
  return spread(marks)
}

const TAG =
  "absolute rounded-[3px] px-1 font-mono text-[10px] leading-[14px] whitespace-nowrap"
const TAG_SOLID = "bg-[#3b5bdb] text-white"
const TAG_LINE = "border border-[#3b5bdb] bg-white text-[#3b5bdb]"

function MarkBox({ mark }: { mark: Mark }) {
  const box = {
    left: mark.x,
    top: mark.y,
    width: mark.width,
    height: mark.height,
  }
  if (mark.kind === "heading") {
    // No box: the tag sits after the heading's last word, on its line.
    return (
      <span
        style={{
          left: mark.x + mark.width + 8 + mark.shift,
          top: mark.y + mark.height / 2 - 8,
        }}
        className={cn(TAG, TAG_LINE)}
      >
        {mark.tag}
      </span>
    )
  }
  if (mark.kind === "landmark") {
    return (
      <span
        style={{ ...box, borderColor: INK }}
        className="absolute rounded-md border border-dashed opacity-80"
      >
        {/* Straddles the top line, like a fieldset's legend. */}
        <span
          style={{ marginLeft: mark.shift }}
          className={cn(TAG, TAG_SOLID, "-top-2 left-2")}
        >
          {mark.tag}
        </span>
      </span>
    )
  }
  if (mark.kind === "image") {
    return (
      <span
        style={{ ...box, borderColor: INK }}
        className="absolute flex items-center overflow-hidden rounded-md border bg-white"
      >
        <span className={cn(TAG, TAG_LINE, "top-0.5 left-0.5")}>
          {mark.tag}
        </span>
        <span className="line-clamp-3 w-full px-2 pt-4 text-[11px] leading-[14px] text-[#4a4a4a]">
          {mark.text}
        </span>
      </span>
    )
  }
  return (
    <span
      style={{ ...box, borderColor: INK }}
      className="absolute rounded-[5px] border"
    >
      {/* Under the control, so a row of them never covers its neighbours. */}
      <span
        style={{ marginLeft: mark.shift }}
        className={cn(TAG, TAG_LINE, "top-full left-0 mt-0.5")}
      >
        {mark.tag}
      </span>
    </span>
  )
}

/**
 * The whole site as a screen reader gets it, drawn in place. Turning it on
 * puts the wireframe on the root and lays a layer of outlines and tags over
 * the page; the page under it still works, and the tags follow it as it
 * changes. Closes with the switch that opened it, the exit button or Escape.
 */
export function ScreenReaderView({ onClose }: { onClose: () => void }) {
  // The layer lives in whatever scrolls the page, so it scrolls along.
  const [container] = useState<HTMLElement>(
    () =>
      document.querySelector<HTMLElement>('[data-slot="shell-scroll"]') ??
      document.body
  )
  const [marks, setMarks] = useState<Mark[]>([])
  // The latest onClose, so a parent re-rendering never re-runs the setup.
  const closeRef = useRef(onClose)
  useLayoutEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute(VIEW, "")

    // Re-read whenever the page could have changed under the tags: its size,
    // its content, a switch flipping, or something sticky moving on scroll.
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setMarks(measure(container)))
    }
    update()

    const resized = new ResizeObserver(update)
    resized.observe(container)
    if (container.firstElementChild)
      resized.observe(container.firstElementChild)
    const changed = new MutationObserver((records) => {
      // The layer's own redraws are not page changes.
      const outside = records.some(
        (record) =>
          !(
            record.target instanceof Element
              ? record.target
              : record.target.parentElement
          )?.closest(`[${LAYER}]`)
      )
      if (outside) update()
    })
    changed.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "aria-checked",
        "aria-current",
        "aria-expanded",
        "aria-pressed",
        "aria-label",
        "aria-hidden",
        "hidden",
        "alt",
      ],
    })
    const scroller = container === document.body ? window : container
    scroller.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current()
    }
    document.addEventListener("keydown", onKey)

    return () => {
      cancelAnimationFrame(frame)
      resized.disconnect()
      changed.disconnect()
      scroller.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      document.removeEventListener("keydown", onKey)
      root.removeAttribute(VIEW)
    }
  }, [container])

  return (
    <>
      <style>{WIREFRAME}</style>
      {createPortal(
        <div
          {...{ [LAYER]: "" }}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-40 size-0 select-none"
        >
          {marks.map((mark) => (
            <MarkBox key={mark.key} mark={mark} />
          ))}
        </div>,
        container
      )}
      {createPortal(
        <button
          {...{ [LAYER]: "" }}
          type="button"
          onClick={() => closeRef.current()}
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#3b5bdb] px-3.5 py-2 text-sm font-medium whitespace-nowrap text-white shadow-lg outline-offset-2 outline-[#3b5bdb] focus-visible:outline-2"
        >
          Exit screen reader view
          <span className="ml-2 opacity-70 max-sm:hidden">Esc</span>
        </button>,
        document.body
      )}
    </>
  )
}
