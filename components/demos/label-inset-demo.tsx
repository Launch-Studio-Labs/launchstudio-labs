"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react"
import { PauseIcon, PlayIcon } from "@phosphor-icons/react"

import { DemoFrame } from "@/components/demos/demo-frame"
import { clamp } from "@/components/demos/measuring"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import {
  LABEL_INSET_FACTOR,
  LABEL_INSET_METHODS,
  type LabelInsetMethod,
} from "@/lib/label-inset"
import { cn } from "@/lib/utils"

const LABEL = "Email"

/** The field is 48px tall, so 24 is a full pill: past it nothing changes. */
const FIELD_HEIGHT = 48
const MAX_RADIUS = FIELD_HEIGHT / 2
/** An everyday field's corner, and where the demo rests with reduced motion. */
const DEFAULT_RADIUS = 12
const PRESETS = [4, 8, 12, 16, 24]

/** One way across the range, and the rest at each end, in ms. */
const LEG = 4000
const HOLD = 400
const PERIOD = 2 * (LEG + HOLD)
/** The longest step one frame may take, so a tab coming back doesn't skip. */
const MAX_FRAME = 100

const PRESET_MS = 300
const METHOD_MS = 250

/** The two ways to set the label: on the box's edge, or on its 45° point. */
const METHODS: LabelInsetMethod[] = ["flush", "exact"]

/** Each one's ink: the flat edge is quiet, the 45° point is the accent. */
const INK: Record<LabelInsetMethod, { stroke: string; fill: string }> = {
  exact: { stroke: "stroke-guide-exact", fill: "fill-guide-exact" },
  flush: { stroke: "stroke-muted-foreground", fill: "fill-muted-foreground" },
}

/**
 * One half of a two-way switch. The chosen half is filled solid, the other is
 * an outlined button: unmistakably something to press.
 */
export const SEGMENT =
  "px-3.5 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground"

const PANEL =
  "min-w-0 overflow-hidden rounded-lg border border-border bg-background"
/** The construction overlay's only motion, so it is safe with reduced motion. */
const FADE = "transition-opacity duration-150 ease-out"
const GRID = "stroke-foreground/[0.07]"

/** A hairline stays a hairline when the drawing scales to a phone's width. */
const HAIRLINE = { vectorEffect: "non-scaling-stroke" } as const

function px(value: number) {
  return `${value.toFixed(1)}px`
}

function sliderValue(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : (value as number)
}

/* ------------------------------------------------------------------ motion */

/** The sweep's radius at a point in its cycle: up, hold, down, hold. */
function radiusAt(time: number) {
  const ease = (t: number) => (1 - Math.cos(Math.PI * clamp(t, 0, 1))) / 2
  return time < LEG + HOLD
    ? MAX_RADIUS * ease(time / LEG)
    : MAX_RADIUS * (1 - ease((time - LEG - HOLD) / LEG))
}

/** The inverse, so the sweep picks up from whatever radius is showing. */
function timeAt(radius: number, rising: boolean) {
  const leg = (LEG * Math.acos(1 - (2 * radius) / MAX_RADIUS)) / Math.PI
  return rising ? leg : 2 * LEG + HOLD - leg
}

/** One ease-out tween at a time. Starting another takes over from it. */
function useTween() {
  const frame = useRef(0)
  const stop = useCallback(() => cancelAnimationFrame(frame.current), [])
  useEffect(() => stop, [stop])

  const run = useCallback(
    (from: number, to: number, ms: number, draw: (value: number) => void) => {
      stop()
      if (ms === 0) return draw(to)
      const start = performance.now()
      const tick = (now: number) => {
        const t = clamp((now - start) / ms, 0, 1)
        // Lands on the target itself, not a float beside it.
        draw(t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3))
        if (t < 1) frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [stop]
  )

  return { run, stop }
}

/**
 * The radius and everything that moves it: the sweep, the slider and the
 * presets. The sweep starts itself once `stage` is on screen, unless the
 * visitor asked for less motion, and waits whenever it scrolls away.
 */
function useRadius(reduced: boolean) {
  const stage = useRef<HTMLDivElement>(null)
  const [radius, setRadius] = useState(DEFAULT_RADIUS)
  const [playing, setPlaying] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const { run, stop } = useTween()
  /** Where the sweep picks up from. Read when it starts, never in render. */
  const live = useRef({ radius: DEFAULT_RADIUS, rising: true })
  /** Once someone uses a control, playing is their call, not the demo's. */
  const touched = useRef(false)

  const draw = useCallback((next: number) => {
    live.current.radius = next
    setRadius(next)
  }, [])

  useEffect(() => {
    if (!stage.current) return
    const observer = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting
      setOnScreen(visible)
      if (touched.current) return
      if (reduced) setPlaying(false)
      else if (visible) setPlaying(true)
    })
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [reduced])

  useEffect(() => {
    if (!playing || !onScreen) return
    let time = timeAt(live.current.radius, live.current.rising)
    let last: number | null = null
    let frame = requestAnimationFrame(function tick(now) {
      time = (time + Math.min(now - (last ?? now), MAX_FRAME)) % PERIOD
      last = now
      live.current.rising = time < LEG
      draw(radiusAt(time))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, onScreen, draw])

  /** A radius picked by hand: the sweep stops, and next time sets off upwards. */
  const pick = (next: number, ms = 0) => {
    touched.current = true
    live.current.rising = true
    setPlaying(false)
    run(radius, next, reduced ? 0 : ms, draw)
  }

  const toggle = () => {
    touched.current = true
    stop()
    // Rest on a whole pixel, so the insets agree with the radius shown.
    if (playing) draw(Math.round(radius))
    setPlaying(!playing)
  }

  return { stage, radius, playing, pick, toggle }
}

/* ----------------------------------------------------------------- diagram */

/**
 * World px to drawn px. Fixed, like the concentric demo's loupe: a zoom
 * fitted to the corner would hide the very growth it is showing.
 */
const ZOOM = 6

/**
 * The drawing's window, in drawn px from the container's corner. 261 is the
 * panel's inner width, so at full size nothing is resampled. 138 above holds
 * the magnified label and its gap; 180 below leaves some flat edge under a
 * 24px corner.
 */
const VIEW = { left: 12, top: 138, width: 261, height: 318 }
/** Past the window's edges, so the container's far sides are never seen. */
const FAR = 400
/** Grid lines every 4 world px. */
const GRID_STEP = 4 * ZOOM

/** The magnified label's baseline: the preview's 8px gap plus line slack. */
const BASELINE = -11 * ZOOM
/** The inset bar runs through that gap. */
const BAR_Y = -4 * ZOOM

const gridX = Array.from({ length: 12 }, (_, i) => i * GRID_STEP)
const gridY = Array.from({ length: 14 }, (_, i) => (i - 5) * GRID_STEP)

/** A width with a tick at each end: how far in the label has moved. */
function InsetBar({
  y,
  width,
  tick,
  method,
}: {
  y: number
  width: number
  tick: number
  method: LabelInsetMethod
}) {
  return (
    <path
      d={`M0 ${y}H${width}M0 ${y - tick}v${tick * 2}M${width} ${y - tick}v${tick * 2}`}
      fill="none"
      strokeWidth={2}
      // Under 2px the two ticks are one blob, so it fades in from nothing.
      opacity={clamp(width / 2, 0, 1)}
      className={INK[method].stroke}
    />
  )
}

/** What the corner is made of: its circle and the 45° point on it. */
function Construction({
  radius,
  inset,
  method,
}: {
  radius: number
  inset: number
  method: LabelInsetMethod
}) {
  const r = radius * ZOOM
  const point = r * LABEL_INSET_FACTOR
  /* Under about 10px the callouts are longer than the lines they name. Tied
     to the radius, not timed, so they fade at the pace of the sweep. */
  const room = clamp((radius - 8) / 3, 0, 1)
  /* The dots shrink into a small corner instead of covering it. */
  const dot = clamp(radius / 6, 0, 1)
  const flush = method === "flush"

  return (
    <>
      <circle
        cx={r}
        cy={r}
        r={r}
        fill="none"
        strokeDasharray="4 4"
        className="stroke-guide-exact/40"
        {...HAIRLINE}
      />
      <rect
        x={point}
        y={point}
        width={r - point}
        height={r - point}
        className="fill-guide-exact/10 stroke-guide-exact/60"
        {...HAIRLINE}
      />
      {/* Dashed to the 45° point, which slides along this line as r changes;
          solid from there to the centre, where it is the radius. */}
      <line
        x2={point}
        y2={point}
        strokeDasharray="3 3"
        className="stroke-guide-exact/50"
        {...HAIRLINE}
      />
      <line
        x1={point}
        y1={point}
        x2={r}
        y2={r}
        strokeWidth={1.5}
        className="stroke-guide-exact"
        {...HAIRLINE}
      />
      <circle cx={r} cy={r} r={2.5 * dot} className="fill-guide-exact" />

      {/* The flat edge, carried up to the label: where a flush label sits. */}
      <line
        y1={-VIEW.top}
        y2={r}
        strokeWidth={flush ? 1.5 : 1}
        opacity={flush ? 1 : 0.5}
        className={INK.flush.stroke}
        {...HAIRLINE}
      />
      {/* The 45° point, carried up: where the corner looks to start. */}
      <line
        x1={point}
        x2={point}
        y1={-VIEW.top}
        y2={point}
        strokeWidth={flush ? 1 : 1.5}
        opacity={flush ? 0.5 : 1}
        className={INK.exact.stroke}
        {...HAIRLINE}
      />
      <circle cx={point} cy={point} r={3.5 * dot} className={INK.exact.fill} />

      <InsetBar y={BAR_Y} width={inset * ZOOM} tick={4} method={method} />
      {/* Past the 45° guide, so the guide never crosses it. */}
      <text
        x={point + 8}
        y={BAR_Y + 4}
        className={cn("text-[11px] font-medium tabular-nums", INK[method].fill)}
      >
        {px(inset)}
      </text>

      <g
        opacity={room}
        textAnchor="middle"
        className="fill-guide-exact text-[11px] font-medium tabular-nums"
      >
        <text
          transform={`translate(${(point + r) / 2} ${(point + r) / 2}) rotate(45)`}
          y={-5}
        >
          r {Math.round(radius)}px
        </text>
        {/* Under the square, where neither the arc nor a guide passes. */}
        <text x={(point + r) / 2} y={r + 14}>
          r·cos 45°
        </text>
      </g>
    </>
  )
}

function Diagram({
  radius,
  inset,
  method,
  construction,
  className,
}: {
  radius: number
  inset: number
  method: LabelInsetMethod
  construction: boolean
  className?: string
}) {
  const r = radius * ZOOM
  const container = `M${FAR} 0H${r}A${r} ${r} 0 0 0 0 ${r}V${FAR}H${FAR}Z`

  return (
    <div
      role="img"
      aria-label="The field's top left corner at six times its size, with the label above it. The 45° point on the corner's circle marks how far in the label sits."
      className={cn(PANEL, className)}
    >
      {/* The half pixel puts whole coordinates on pixel centres, so the grid
          and the flat edges draw as crisp 1px lines. */}
      <svg
        aria-hidden
        viewBox={`${-VIEW.left - 0.5} ${-VIEW.top - 0.5} ${VIEW.width} ${VIEW.height}`}
        shapeRendering="geometricPrecision"
        className="block h-auto w-full"
      >
        <path d={container} className="fill-card" />
        <g className={GRID}>
          {gridX.map((x) => (
            <line key={x} x1={x} x2={x} y1={-FAR} y2={FAR} {...HAIRLINE} />
          ))}
          {gridY.map((y) => (
            <line key={y} x1={-FAR} x2={FAR} y1={y} y2={y} {...HAIRLINE} />
          ))}
        </g>
        <path
          d={container}
          fill="none"
          strokeWidth={1.5}
          className="stroke-foreground/35"
          {...HAIRLINE}
        />
        <g className={FADE} style={{ opacity: construction ? 1 : 0 }}>
          <Construction radius={radius} inset={inset} method={method} />
        </g>
        {/* Last, so the guides pass behind the letters. */}
        <text
          x={inset * ZOOM}
          y={BASELINE}
          fontSize={14 * ZOOM}
          textRendering="geometricPrecision"
          className="fill-foreground font-medium"
        >
          {LABEL}
        </text>
      </svg>
    </div>
  )
}

/* ----------------------------------------------------------------- preview */

/** The label's 20px line and the 8px gap under it. */
const LABEL_LINE = 20
const CONTAINER_TOP = 28

/**
 * The thing itself at 1×: a label over a field. Only the radius and the
 * label's transform change. A picture of a field, not a real one: there is
 * nothing to type here, so it takes no tab stop.
 */
function Preview({
  radius,
  inset,
  method,
  construction,
  className,
}: {
  radius: number
  inset: number
  method: LabelInsetMethod
  construction: boolean
  className?: string
}) {
  return (
    <div className={cn(PANEL, "flex flex-col justify-center p-4", className)}>
      <div className="relative flex flex-col gap-2">
        <span
          style={{ transform: `translateX(${inset}px)` }}
          className="w-fit text-sm leading-5 font-medium"
        >
          {LABEL}
        </span>
        {/* 18px on the left keeps the text clear of the arc at every radius. */}
        <div
          style={{ height: FIELD_HEIGHT, borderRadius: radius }}
          className="flex items-center border border-input bg-card px-4.5"
        >
          <span className="truncate text-sm text-muted-foreground">
            you@company.com
          </span>
        </div>

        <div
          aria-hidden
          style={{ opacity: construction ? 1 : 0 }}
          className={cn("pointer-events-none absolute inset-0", FADE)}
        >
          <svg className="absolute inset-0 size-full overflow-visible">
            {/* Half a pixel in: the middle of the field's own border. */}
            <g transform="translate(0.5 0)">
              {/* To where the flat edge starts, which is the whole problem. */}
              <line
                y1={-4}
                y2={CONTAINER_TOP + radius}
                className="stroke-muted-foreground/60"
              />
              <line
                x1={radius * LABEL_INSET_FACTOR}
                x2={radius * LABEL_INSET_FACTOR}
                y1={-4}
                y2={CONTAINER_TOP + radius * LABEL_INSET_FACTOR}
                className="stroke-guide-exact"
              />
              <InsetBar
                y={(LABEL_LINE + CONTAINER_TOP) / 2}
                width={inset}
                tick={3}
                method={method}
              />
            </g>
          </svg>
          <span className="absolute top-0 right-0 flex text-[11px] leading-5 text-muted-foreground tabular-nums">
            inset
            <span className="w-10 text-right font-medium text-foreground">
              {px(inset)}
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- controls */

/**
 * Flush or on the 45° point. A joined pair with the chosen one filled in, so
 * it reads as a switch between two states rather than two loose words.
 */
function RuleSelector({
  method,
  onChange,
}: {
  method: LabelInsetMethod
  onChange: (method: LabelInsetMethod) => void
}) {
  return (
    <ToggleGroup
      aria-label="Label alignment"
      variant="outline"
      size="sm"
      spacing={0}
      value={[method]}
      onValueChange={(next) => {
        // Single choice: ignore the click that would clear it.
        const picked = next[0] as LabelInsetMethod | undefined
        if (picked) onChange(picked)
      }}
    >
      {METHODS.map((key) => (
        <ToggleGroupItem key={key} value={key} className={SEGMENT}>
          {LABEL_INSET_METHODS[key].name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/**
 * One corner radius, seen two ways: the geometry that says where the label
 * belongs, and the label and field themselves. All of it is drawn from `radius` and `factor`, so nothing can drift.
 */
export function LabelInsetDemo({ className, ...props }: ComponentProps<"div">) {
  const reduced = useReducedMotion()
  const { stage, radius, playing, pick, toggle } = useRadius(reduced)
  const [method, setMethod] = useState<LabelInsetMethod>("exact")
  /* The factor drawn, tweened here rather than in CSS: a transition would
     trail a radius that changes every frame. */
  const [factor, setFactor] = useState<number>(LABEL_INSET_FACTOR)
  const [construction, setConstruction] = useState(true)
  const { run: tweenFactor } = useTween()

  const view = { radius, inset: factor * radius, method }

  return (
    <div
      className={cn("flex w-content max-w-full flex-col gap-6", className)}
      {...props}
    >
      <DemoFrame className="w-full max-sm:min-w-0">
        {/* Stacked, the real thing comes first. Side by side, the diagram
            takes the left column and sets the height of both. */}
        <div
          ref={stage}
          className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Preview
            {...view}
            construction={construction}
            className="sm:col-start-2 sm:row-start-1"
          />
          <Diagram
            {...view}
            construction={construction}
            className="sm:col-start-1 sm:row-start-1"
          />
        </div>
      </DemoFrame>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label={playing ? "Pause the sweep" : "Play the sweep"}
            onClick={toggle}
          >
            {playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
          </Button>
          <Slider
            aria-label="Corner radius"
            min={0}
            max={MAX_RADIUS}
            step={1}
            value={[Math.round(radius)]}
            onValueChange={(next) => pick(sliderValue(next))}
            className="min-w-0 flex-1"
            thumbLabel={
              <span className="inline-block w-7 text-center text-[10px] font-medium tracking-wide uppercase tabular-nums">
                {Math.round(radius)}px
              </span>
            }
          />
          {/* On their own line on a phone, lined up with the track. */}
          <div
            role="group"
            aria-label="Radius presets"
            className="flex gap-1 max-sm:basis-full max-sm:pl-11"
          >
            {PRESETS.map((preset) => (
              <Button
                key={preset}
                variant="ghost"
                size="xs"
                aria-label={`${preset}px radius`}
                aria-pressed={radius === preset}
                // A click with no detail came from the keyboard: no tween.
                onClick={(event) =>
                  pick(preset, event.detail === 0 ? 0 : PRESET_MS)
                }
                className="min-w-7 px-1.5 text-muted-foreground tabular-nums aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {preset}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <RuleSelector
            method={method}
            onChange={(next) => {
              setMethod(next)
              tweenFactor(
                factor,
                LABEL_INSET_METHODS[next].factor,
                reduced ? 0 : METHOD_MS,
                setFactor
              )
            }}
          />
          <label className="flex shrink-0 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
            <Switch
              size="sm"
              checked={construction}
              onCheckedChange={setConstruction}
            />
            Construction
          </label>
        </div>
      </div>
    </div>
  )
}
