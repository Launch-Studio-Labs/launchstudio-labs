"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react"
import Image from "next/image"
import {
  CheckCircleIcon,
  HeartIcon,
  ShoppingBagIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react"

import { DemoFrame } from "@/components/demos/demo-frame"
import { ScreenReaderView } from "@/components/demos/screen-reader-view"
import { PENCIL } from "@/components/docs/scribbled-formula"
import { buttonVariants } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

/**
 * The specimens on the accessibility page: one tiny piece of UI per item,
 * marked up in pencil the way the formulas are. A static one is a picture:
 * one `role="img"` with its meaning in the label. The two you can use (tap
 * targets) are real controls with real names instead. Either way,
 * nothing in the drawing is the only place something is said.
 */

/** Red and green pencil, for the verdict marks. Both pass 4.5:1. */
const FAIL = "text-[#a3302a] dark:text-[#ff9d92]"
const PASS = "text-[#246448] dark:text-[#7fd6a6]"

/**
 * The box every example sits in on the page: the demo frame's muted ground,
 * 12px in. The color and motion examples draw it themselves, with their
 * switch underneath; the rest are boxed by the page.
 */
export const EXAMPLE_BOX =
  "w-full rounded-[12px] border border-border bg-muted p-3"

export function ExampleBox({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn(EXAMPLE_BOX, className)} {...props} />
}

type SpecimenProps = Omit<ComponentProps<"div">, "children">

function Specimen({
  label,
  className,
  ...props
}: { label: string } & ComponentProps<"div">) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative w-60 max-w-full shrink-0 select-none", className)}
      {...props}
    />
  )
}

/** A tick or a cross, drawn loose. The row's label carries the verdict. */
export function Mark({ good }: { good: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", good ? PASS : FAIL)}
    >
      {good ? (
        <path d="M2.5 9.5c1.3 1 2.3 2.2 3.2 3.6C7.6 8.9 10 5.6 13.5 3" />
      ) : (
        <path d="M4 3.5c2.4 2.6 5 5.4 8 9M12.5 3.5C9.6 6.6 6.6 9.6 3.5 13" />
      )}
    </svg>
  )
}

/** One line of a before/after: the sample, then its verdict in pencil. */
function Verdict({
  good,
  note,
  sampleClassName = "w-26",
  children,
}: {
  good: boolean
  note: string
  /** The sample's column, so the verdicts of one specimen line up. */
  sampleClassName?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-7 items-center gap-3">
      <div className={cn("flex shrink-0 items-center", sampleClassName)}>
        {children}
      </div>
      <span
        className={cn(PENCIL, "flex items-center gap-1.5 whitespace-nowrap")}
      >
        <Mark good={good} />
        {note}
      </span>
    </div>
  )
}

export function ContrastSpecimen(props: SpecimenProps) {
  // Fixed colors on purpose: the specimen is the measurement.
  const chip =
    "rounded-md border border-black/10 bg-white px-2 py-1 text-sm whitespace-nowrap"
  return (
    <Specimen
      label="The same sentence twice on white. In #9A9A9A it measures 2.8 to 1 and fails. In #767676 it measures 4.5 to 1 and passes."
      className="flex w-auto flex-wrap items-center gap-x-8 gap-y-2"
      {...props}
    >
      <Verdict good={false} note="2.8:1" sampleClassName="w-auto">
        <span className={cn(chip, "text-[#9a9a9a]")}>Can you read this?</span>
      </Verdict>
      <Verdict good note="4.5:1" sampleClassName="w-auto">
        <span className={cn(chip, "text-[#767676]")}>Can you read this?</span>
      </Verdict>
    </Specimen>
  )
}

export function FocusSpecimen(props: SpecimenProps) {
  // One row, centred: the note lines up with the button whatever its size.
  return (
    <Specimen
      label="A focused Save button with a 2px ring, 2px clear of its edge."
      className="flex w-auto items-center gap-3 py-1 pl-1"
      {...props}
    >
      {/* Sized like the contrast chips: 8px across, 4px down, 14px text. */}
      <span className="rounded-md border border-transparent bg-primary px-2 py-1 text-sm font-medium text-primary-foreground outline-2 outline-offset-2 outline-foreground">
        Save
      </span>
      <InlineArrow />
      <span className={cn(PENCIL, "whitespace-nowrap")}>
        2px ring, 2px offset
      </span>
    </Specimen>
  )
}

/**
 * A real toggle with a 16px icon. The dashed box is the button itself, so
 * what is drawn is exactly what can be hit.
 */
const HEART_SWAP =
  "absolute inset-0 size-4 transition-[opacity,scale,filter] duration-200 ease-settle motion-reduce:transition-opacity"
const HEART_HIDDEN =
  "scale-50 opacity-0 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-none"

function Target({ size, note }: { size: number; note: string }) {
  const [liked, setLiked] = useState(false)

  return (
    <div className="flex items-center gap-3">
      {/* Both targets sit in a 44px slot, so the two notes line up. */}
      <span className="flex size-11 shrink-0 items-center justify-center">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={`Like, ${size} pixel target`}
          onClick={() => setLiked((current) => !current)}
          style={{ width: size, height: size }}
          className="flex items-center justify-center rounded-md border border-dashed border-foreground/20 text-foreground outline-offset-2 outline-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-foreground/5 focus-visible:outline-2 active:scale-[0.96] active:bg-foreground/10 motion-reduce:transition-none"
        >
          {/* Both hearts stacked; the one leaving shrinks, blurs and fades
              while the other settles in, as the copy buttons swap their
              icon. With reduced motion it is a plain crossfade. */}
          <span className="relative size-4">
            <HeartIcon className={cn(HEART_SWAP, liked && HEART_HIDDEN)} />
            <HeartIcon
              weight="fill"
              className={cn(HEART_SWAP, FAIL, !liked && HEART_HIDDEN)}
            />
          </span>
        </button>
      </span>
      <span className={cn(PENCIL, "whitespace-nowrap")}>{note}</span>
    </div>
  )
}

export function TargetSpecimen({ className, ...props }: SpecimenProps) {
  return (
    <div
      role="group"
      aria-label="Two tap targets to try"
      className={cn("flex flex-wrap items-center gap-x-8 gap-y-2", className)}
      {...props}
    >
      <Target size={24} note="24px, the minimum" />
      <Target size={44} note="44px, for touch" />
    </div>
  )
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )
}

/** The add-to-cart flight: how far the dot rises over its arc, and how long. */
const ARC_RISE = 18
const FLIGHT_MS = 650
/** One add every this often, on a loop. */
const LOOP_MS = 2400
/** The count wraps back to 1 after this, so the badge stays one digit. */
const MAX_COUNT = 9

/**
 * Runs `tick` every LOOP_MS while the element is on screen and the tab is
 * visible, so the loop costs nothing out of view.
 */
function useLoop(
  ref: RefObject<HTMLElement | null>,
  tick: () => void,
  enabled: boolean
) {
  const tickRef = useRef(tick)
  useEffect(() => {
    tickRef.current = tick
  })

  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return
    let timer: number | undefined
    let visible = false
    const sync = () => {
      window.clearInterval(timer)
      timer = undefined
      if (visible && !document.hidden) {
        timer = window.setInterval(() => tickRef.current(), LOOP_MS)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(element)
    document.addEventListener("visibilitychange", sync)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", sync)
      window.clearInterval(timer)
    }
  }, [ref, enabled])
}

/**
 * The touch pointer: its size, how long one tap takes, and when in the tap
 * the button reacts (as the pointer reaches its smallest).
 */
const CURSOR_SIZE = 22
const TAP_MS = 320
const PRESS_AT = 110

/** The dot that flies from the button to the cart. */
const FLYER = "size-2.5 rounded-full bg-foreground"

/**
 * One add-to-cart, playing by itself. By default a dot arcs from the button
 * into the cart and the cart bounces, the way most shops animate it.
 * `reduced` is the version for people who asked for less motion: nothing
 * travels, the count just fades to its new number. It is a picture, so it is
 * one `role="img"` with what happens in its label.
 */
function CartScene({
  reduced,
  still,
}: {
  reduced: boolean
  /** The visitor asked their OS for less motion: no tap or press squeeze. */
  still: boolean
}) {
  const [count, setCount] = useState(1)

  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLSpanElement>(null)
  const cartRef = useRef<HTMLSpanElement>(null)
  const badgeRef = useRef<HTMLSpanElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const pressTimer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(pressTimer.current), [])

  /**
   * An iPad-style touch pointer rests on the button and taps it: it sinks a
   * little and darkens, and the button reacts as it bottoms out.
   */
  function add() {
    if (still) {
      press()
      return
    }
    cursorRef.current?.animate(
      [
        { transform: "scale(1)", backgroundColor: "rgb(255 255 255 / 0.35)" },
        {
          transform: "scale(0.78)",
          backgroundColor: "rgb(160 160 160 / 0.45)",
          offset: 0.35,
        },
        { transform: "scale(1)", backgroundColor: "rgb(255 255 255 / 0.35)" },
      ],
      { duration: TAP_MS, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)" }
    )

    window.clearTimeout(pressTimer.current)
    pressTimer.current = window.setTimeout(press, PRESS_AT)
  }

  function press() {
    const root = rootRef.current
    const button = buttonRef.current
    const cart = cartRef.current
    if (!root || !button || !cart) return

    if (!still) {
      button.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(0.94)" },
          { transform: "scale(1)" },
        ],
        { duration: 200, easing: "ease-out" }
      )
    }

    const bump = () => {
      setCount((current) => (current >= MAX_COUNT ? 1 : current + 1))
      badgeRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        easing: "ease-out",
      })
    }

    if (reduced) {
      bump()
      return
    }

    // A dot flies from the button's centre to the cart's. Its 18px rise
    // stays inside the 44px row, so nothing clips it.
    const origin = root.getBoundingClientRect()
    const from = button.getBoundingClientRect()
    const to = cart.getBoundingClientRect()
    const fromX = from.left + from.width / 2 - origin.left
    const fromY = from.top + from.height / 2 - origin.top
    const dx = to.left + to.width / 2 - origin.left - fromX
    const dy = to.top + to.height / 2 - origin.top - fromY

    const flyer = document.createElement("span")
    flyer.className = FLYER
    Object.assign(flyer.style, {
      position: "absolute",
      left: `${fromX - 5}px`,
      top: `${fromY - 5}px`,
      pointerEvents: "none",
      zIndex: "1",
    })
    root.append(flyer)

    const flight = flyer.animate(
      [
        { transform: "translate(0, 0) scale(1)", offset: 0 },
        {
          transform: `translate(${dx / 2}px, ${dy / 2 - ARC_RISE}px) scale(1.2)`,
          offset: 0.5,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(0.6)`,
          opacity: 0.4,
          offset: 1,
        },
      ],
      { duration: FLIGHT_MS, easing: "cubic-bezier(0.45, 0, 0.55, 1)" }
    )
    flight.onfinish = () => {
      flyer.remove()
      bump()
      cart.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.15)" },
          { transform: "scale(0.96)" },
          { transform: "scale(1)" },
        ],
        { duration: 400, easing: "ease-out" }
      )
    }
    flight.oncancel = () => flyer.remove()
  }

  useLoop(rootRef, add, true)

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={
        reduced
          ? "With reduced motion: Add to cart is pressed and only the cart's count fades to the new number. Nothing moves."
          : "Add to cart is pressed and a dot flies in an arc from the button into the cart, which bounces."
      }
      className="relative flex items-center gap-2 select-none"
    >
      {/* Tile and cart share one 44px height, side by side. */}
      <span className="flex h-11 items-center gap-3 rounded-lg border border-border bg-background pr-1.5 pl-3">
        <span className="flex flex-col text-xs leading-tight">
          <span className="font-medium text-foreground">Mug</span>
          <span className="text-muted-foreground">$18</span>
        </span>
        {/* Looks like the button; the scene plays itself, nothing to press. */}
        <span className="relative">
          <span
            ref={buttonRef}
            className={buttonVariants({
              size: "xs",
              className: "pointer-events-none",
            })}
          >
            Add to cart
          </span>
          {/* The touch pointer, resting on the button: a disc of frosted
              glass with a bright rim and a soft shadow, so it reads on the
              dark button and on the light page alike. */}
          <span
            ref={cursorRef}
            style={{
              width: CURSOR_SIZE,
              height: CURSOR_SIZE,
              left: `calc(84% - ${CURSOR_SIZE / 2}px)`,
              top: `calc(50% + 5px - ${CURSOR_SIZE / 2}px)`,
            }}
            className="pointer-events-none absolute z-10 rounded-full border border-white/45 bg-white/35 shadow-[0_1px_3px_rgb(0_0_0/0.12),inset_0_1px_1px_rgb(255_255_255/0.5)] backdrop-blur-[0.75px]"
          />
        </span>
      </span>
      <span
        ref={cartRef}
        className="relative flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground"
      >
        <ShoppingBagIcon className="size-6" />
        <span
          ref={badgeRef}
          className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-medium text-background tabular-nums"
        >
          {count}
        </span>
      </span>
    </div>
  )
}

const NOTE_SWAP = cn(
  PENCIL,
  "whitespace-nowrap transition-opacity duration-150 ease-settle"
)

/**
 * Add to cart on a loop, in a box, with a switch under it that turns on the
 * reduced-motion version. The switch starts on the visitor's own setting.
 */
export function MotionSpecimen({ className, ...props }: SpecimenProps) {
  const osReduced = usePrefersReducedMotion()
  const [choice, setChoice] = useState<boolean | null>(null)
  const reduced = choice ?? osReduced

  return (
    <div
      className={cn("flex flex-col items-start gap-3", className)}
      {...props}
    >
      <ExampleBox className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <CartScene reduced={reduced} still={osReduced} />
        {/* Both notes share one cell and crossfade when the switch flips,
            so the box never changes width. Opacity only: nothing moves. */}
        <span aria-hidden className="grid *:[grid-area:1/1]">
          <span className={cn(NOTE_SWAP, reduced && "opacity-0")}>
            flies into the cart
          </span>
          <span className={cn(NOTE_SWAP, !reduced && "opacity-0")}>
            just counts up
          </span>
        </span>
      </ExampleBox>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
        <Switch size="sm" checked={reduced} onCheckedChange={setChoice} />
        Reduce motion
      </label>
    </div>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[4px] bg-muted px-1 py-px font-mono text-xs text-foreground">
      {children}
    </span>
  )
}

export function ElementSpecimen(props: SpecimenProps) {
  return (
    <Specimen
      label="Before: a clickable div works with a mouse only. After: a button works with the keyboard too."
      className="flex w-auto flex-wrap items-center gap-x-8 gap-y-2"
      {...props}
    >
      <Verdict good={false} note="mouse only" sampleClassName="w-auto">
        <Tag>{"<div>"}</Tag>
      </Verdict>
      <Verdict good note="keyboard too" sampleClassName="w-auto">
        <Tag>{"<button>"}</Tag>
      </Verdict>
    </Specimen>
  )
}

/** A short pencil arrow pointing left, set in the line between two things. */
function InlineArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 12"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3 w-[22px] shrink-0 stroke-[#6f6c66] dark:stroke-[#a8a59f]"
    >
      <path d="M21 4C14 2 8 3.5 2 7" />
      <path d="M7.5 2.5 2 7l6.5 2" />
    </svg>
  )
}

export function NamesSpecimen({ className, ...props }: SpecimenProps) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-8 gap-y-3", className)}
      {...props}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground"
        >
          <XIcon className="size-4" />
        </span>
        <InlineArrow />
        <span className={cn(PENCIL, "whitespace-nowrap")}>
          aria-label=&quot;Close&quot;
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Image
          src="/accessibility/sunset.svg"
          alt="Sunset over the sea"
          width={66}
          height={44}
          unoptimized
          className="h-11 w-[66px] shrink-0 rounded-md"
        />
        <InlineArrow />
        <span className={cn(PENCIL, "whitespace-nowrap")}>
          alt=&quot;Sunset over the sea&quot;
        </span>
      </div>
    </div>
  )
}

/** Status red and green: the pair red-green colorblind people mix up. */
const STATUS = {
  up: "bg-[#2f9e5a]",
  down: "bg-[#d93f3f]",
}

/**
 * Deuteranopia (no working green cones), the most common full red-green
 * color blindness. Machado, Oliveira & Fernandes (2009), severity 1.0. The
 * matrix is for linear RGB, which is what `feColorMatrix` works in by
 * default.
 */
const DEUTERANOPIA = [
  "0.367322 0.860646 -0.227968 0 0",
  "0.280085 0.672501 0.047413 0 0",
  "-0.011820 0.042940 0.968881 0 0",
  "0 0 0 1 0",
].join(" ")

/**
 * The status pair in a box, and a switch that shows the whole site the way
 * someone with deuteranopia sees it: the two dots turn the same olive, while
 * the icons and words still tell them apart.
 */
export function ColorSpecimen({ className, ...props }: SpecimenProps) {
  const [simulate, setSimulate] = useState(false)
  const filterId = useId()

  // The filter goes on the root, so everything on screen goes through it:
  // the page, the bar, dialogs. The root is the one element a filter can sit
  // on without breaking fixed and sticky positioning. Leaving the page, or
  // switching off, takes it away again.
  useEffect(() => {
    if (!simulate) return
    const root = document.documentElement
    root.style.filter = `url(#${CSS.escape(filterId)})`
    return () => {
      root.style.removeProperty("filter")
    }
  }, [simulate, filterId])
  const dot = "size-2.5 shrink-0 rounded-full"
  const status = "flex items-center gap-1.5 text-sm text-foreground"

  return (
    <div
      className={cn("flex flex-col items-start gap-3", className)}
      {...props}
    >
      <svg aria-hidden="true" className="absolute size-0">
        <filter id={filterId}>
          <feColorMatrix type="matrix" values={DEUTERANOPIA} />
        </filter>
      </svg>
      <div className={EXAMPLE_BOX}>
        <Specimen
          label={
            simulate
              ? "As seen with deuteranopia. Before: the green and red status dots look the same olive. After: the check with Online and the cross with Offline still tell them apart."
              : "Before: one green and one red status dot, told apart by color only. After: the same two with a check and the word Online, and a cross and the word Offline."
          }
          className="flex w-auto flex-wrap items-center gap-x-8 gap-y-2"
        >
          <Verdict good={false} note="color only" sampleClassName="w-auto">
            <span className="flex items-center gap-2">
              <span className={cn(dot, STATUS.up)} />
              <span className={cn(dot, STATUS.down)} />
            </span>
          </Verdict>
          <Verdict good note="+ icon and word" sampleClassName="w-auto">
            <span className="flex items-center gap-3">
              <span className={status}>
                <CheckCircleIcon weight="fill" className={cn("size-4", PASS)} />
                Online
              </span>
              <span className={status}>
                <XCircleIcon weight="fill" className={cn("size-4", FAIL)} />
                Offline
              </span>
            </span>
          </Verdict>
        </Specimen>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
        <Switch size="sm" checked={simulate} onCheckedChange={setSimulate} />
        See the site with deuteranopia (green-blind)
      </label>
    </div>
  )
}

export function ZoomSpecimen(props: SpecimenProps) {
  const button =
    "rounded-md border border-border bg-background px-2 text-[17px] leading-7 whitespace-nowrap text-foreground"
  return (
    <Specimen
      label="Before: at 200% zoom a fixed-size button clips its label. After: a button sized by its content grows with it."
      className="flex w-auto flex-wrap items-center gap-x-8 gap-y-2"
      {...props}
    >
      <Verdict good={false} note="clipped" sampleClassName="w-auto">
        <span className={cn(button, "h-5 w-16 overflow-hidden")}>Continue</span>
      </Verdict>
      <Verdict good note="grows" sampleClassName="w-auto">
        <span className={button}>Continue</span>
      </Verdict>
    </Specimen>
  )
}

/**
 * The landmarks outline in a box, and a switch that swaps the whole site for
 * what a screen reader reads out of it.
 */
export function StructureSpecimen({ className, ...props }: SpecimenProps) {
  const [reading, setReading] = useState(false)
  const region =
    "rounded-md border border-dashed border-[#6f6c66]/60 px-2 py-px dark:border-[#a8a59f]/60"
  return (
    <div
      className={cn("flex flex-col items-start gap-3", className)}
      {...props}
    >
      <ExampleBox>
        <Specimen
          label="A page outlined as landmarks: a header across the top, a nav at the side, and a main area holding an h1 followed by h2 headings."
          className={cn(PENCIL, "grid grid-cols-[4rem_minmax(0,1fr)] gap-1")}
        >
          <span className={cn(region, "col-span-2")}>header</span>
          <span className={region}>nav</span>
          <span className={cn(region, "whitespace-nowrap")}>
            main: h1, h2, h2
          </span>
        </Specimen>
      </ExampleBox>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
        <Switch size="sm" checked={reading} onCheckedChange={setReading} />
        See the site like a screen reader
      </label>
      {reading && <ScreenReaderView onClose={() => setReading(false)} />}
    </div>
  )
}

const SPECIMENS = [
  { name: "Contrast", component: ContrastSpecimen },
  { name: "Focus ring", component: FocusSpecimen },
  { name: "Tap targets", component: TargetSpecimen },
  { name: "Reduced motion", component: MotionSpecimen },
  { name: "Real elements", component: ElementSpecimen },
  { name: "Names", component: NamesSpecimen },
  { name: "Color, not alone", component: ColorSpecimen },
  { name: "Zoom", component: ZoomSpecimen },
  { name: "Structure", component: StructureSpecimen },
]

/** Every specimen on one sheet, for the playground. */
export function AccessibilityDemo({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex w-content max-w-full flex-col", className)}
      {...props}
    >
      <DemoFrame className="max-sm:w-full max-sm:min-w-0">
        <ul className="flex flex-col gap-4 self-stretch">
          {SPECIMENS.map(({ name, component: Item }) => (
            <li
              key={name}
              className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-background p-3"
            >
              <span className="text-sm font-medium">{name}</span>
              <Item />
            </li>
          ))}
        </ul>
      </DemoFrame>
    </div>
  )
}
