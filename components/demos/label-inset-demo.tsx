"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react"
import { CreditCardIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react"

import { DemoFrame } from "@/components/demos/demo-frame"
import { clamp } from "@/components/demos/measuring"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import {
  arcDepth,
  LABEL_INSET_FACTOR,
  LABEL_INSET_METHODS,
  labelInset,
  type LabelInsetMethod,
} from "@/lib/label-inset"
import { cn } from "@/lib/utils"

const LABEL = "Payment method"

/** 72 is half the preview's height: past it CSS would shrink the radius. */
const MAX_RADIUS = 72
/** A large card's corner, and where the demo rests with reduced motion. */
const DEFAULT_RADIUS = 24
const PRESETS = [8, 16, 24, 48, 72]

/** One way across the range, and the rest at each end, in ms. */
const LEG = 5000
const HOLD = 400
const PERIOD = 2 * (LEG + HOLD)
/** The longest step one frame may take, so a tab coming back doesn't skip. */
const MAX_FRAME = 100

const PRESET_MS = 300
const METHOD_MS = 250

/** The selector's order: the exact rule, its two shortcuts, then no rule. */
const METHODS: LabelInsetMethod[] = ["exact", "pi", "third", "flush"]
type Rule = Exclude<LabelInsetMethod, "flush">
const RULES: Rule[] = ["exact", "pi", "third"]

/** Each rule's ink. The dash repeats it, so colour is never the only signal. */
const INK: Record<
  LabelInsetMethod,
  { stroke: string; fill: string; dash?: string }
> = {
  exact: { stroke: "stroke-guide-exact", fill: "fill-guide-exact" },
  pi: { stroke: "stroke-guide-pi", fill: "fill-guide-pi", dash: "5 3" },
  third: {
    stroke: "stroke-guide-third",
    fill: "fill-guide-third",
    dash: "1.5 2.5",
  },
  flush: { stroke: "stroke-muted-foreground", fill: "fill-muted-foreground" },
}

/** How far back the rules that aren't selected sit. */
const QUIET = 0.45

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

/** The selected rule last, so it is painted over the quiet ones. */
function selectedLast(method: LabelInsetMethod) {
  return [...RULES].sort((a, b) => Number(a === method) - Number(b === method))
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
const ZOOM = 3

/**
 * The drawing's window, in drawn px from the container's corner. 261 is the
 * panel's inner width, so at full size nothing is resampled. 84 above holds
 * the label and its gap; 288 below leaves some flat edge under a 72px corner.
 */
const VIEW = { left: 12, top: 84, width: 261, height: 372 }
/** Past the window's edges, so the container's far sides are never seen. */
const FAR = 400
/** Grid lines every 8 world px. */
const GRID_STEP = 8 * ZOOM

/**
 * The magnified label's baseline. Its descenders end about 9 world px above
 * the container, which is the preview's 8px gap plus the line box's slack.
 */
const BASELINE = -12 * ZOOM
/** The inset bar runs through that gap. */
const BAR_Y = -4 * ZOOM

const gridX = Array.from({ length: 11 }, (_, i) => i * GRID_STEP)
const gridY = Array.from({ length: 15 }, (_, i) => (i - 3) * GRID_STEP)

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

/** What the corner is made of: its circle, the 45° point, and the three rules. */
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
  /* Under about 20px the callouts are longer than the lines they name. Tied
     to the radius, not timed, so they fade at the pace of the sweep. */
  const room = clamp((radius - 16) / 6, 0, 1)
  /* The dots shrink into a small corner instead of covering it. */
  const dot = clamp(radius / 12, 0, 1)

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

      {method === "flush" && (
        <g>
          <line
            y1={-VIEW.top}
            y2={r}
            strokeWidth={1.5}
            className={INK.flush.stroke}
            {...HAIRLINE}
          />
          <circle cy={r} r={3 * dot} className={INK.flush.fill} />
        </g>
      )}
      {selectedLast(method).map((rule) => {
        const x = labelInset(radius, rule)
        const y = arcDepth(radius, x) * ZOOM
        const selected = rule === method
        return (
          <g key={rule} opacity={selected ? 1 : QUIET}>
            <line
              x1={x * ZOOM}
              x2={x * ZOOM}
              y1={-VIEW.top}
              y2={y}
              strokeWidth={selected ? 1.5 : 1}
              strokeDasharray={INK[rule].dash}
              className={INK[rule].stroke}
              {...HAIRLINE}
            />
            <circle
              cx={x * ZOOM}
              cy={y}
              r={(selected ? 3.5 : 2.5) * dot}
              className={INK[rule].fill}
            />
          </g>
        )
      })}

      <InsetBar y={BAR_Y} width={inset * ZOOM} tick={4} method={method} />
      {/* Clear of the widest rule, not of the bar, so no guide crosses it. */}
      <text
        x={labelInset(radius, "third") * ZOOM + 8}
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
      aria-label="The container's top left corner at three times its size, with the label above it. The corner circle's 45° point marks how far in the label sits; r ÷ π and r ÷ 3 meet the arc just past it."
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
        {/* Last, so the quiet guides pass behind the letters. */}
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

/** The thing itself at 1×. Only the radius and the label's transform change. */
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
    <div className={cn(PANEL, "p-4", className)}>
      <div className="relative flex flex-col gap-2">
        <span
          style={{ transform: `translateX(${inset}px)` }}
          className="w-fit text-sm leading-5 font-medium"
        >
          {LABEL}
        </span>
        {/* Twice the largest radius tall, so 72px is honoured. The 28px on
            the left keeps the row clear of the arc at every radius. */}
        <div
          style={{ height: MAX_RADIUS * 2, borderRadius: radius }}
          className="flex items-center gap-3 border border-border bg-card pr-4 pl-7"
        >
          <CreditCardIcon className="size-5 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm">Visa ending 4242</span>
            <span className="truncate text-xs text-muted-foreground">
              Expires 08/28
            </span>
          </div>
        </div>

        <div
          aria-hidden
          style={{ opacity: construction ? 1 : 0 }}
          className={cn("pointer-events-none absolute inset-0", FADE)}
        >
          <svg className="absolute inset-0 size-full overflow-visible">
            {/* Half a pixel in: the middle of the container's own border. */}
            <g transform="translate(0.5 0)">
              {/* To where the flat edge starts, which is the whole problem. */}
              <line
                y1={-4}
                y2={CONTAINER_TOP + radius}
                className="stroke-muted-foreground/60"
              />
              {method !== "flush" && (
                <line
                  x1={inset}
                  x2={inset}
                  y1={-4}
                  y2={CONTAINER_TOP + arcDepth(radius, inset)}
                  strokeDasharray={INK[method].dash}
                  className={INK[method].stroke}
                />
              )}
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
            <span className="w-11 text-right font-medium text-foreground">
              {px(inset)}
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------- chart */

/**
 * 150 is what is left of the diagram's height under the preview. 3px per px
 * of radius and 4px per px of inset fill it, and keep every tick on a whole
 * pixel.
 */
const CHART = { width: 261, height: 150, left: 30, bottom: 120 }
const MAX_INSET = 24
const X_TICKS = [0, 24, 48, 72]
const Y_TICKS = [0, 8, 16, 24]

const chartX = (radius: number) => CHART.left + radius * 3
const chartY = (inset: number) => CHART.bottom - inset * 4

/* No labels at the line ends: 21.1, 22.9 and 24 finish 12px apart in all, too
   close for three lines of text. The selector under the frame is the legend. */
function Chart({
  radius,
  inset,
  method,
  className,
}: {
  radius: number
  inset: number
  method: LabelInsetMethod
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label="Line chart of title inset against corner radius, 0 to 72px. Each rule is a straight line from zero. At 72px the 45° point gives 21.1px, r ÷ π gives 22.9px and r ÷ 3 gives 24px."
      className={cn(PANEL, "flex items-center", className)}
    >
      <svg
        aria-hidden
        viewBox={`-0.5 -0.5 ${CHART.width} ${CHART.height}`}
        shapeRendering="geometricPrecision"
        className="block h-auto w-full"
      >
        {X_TICKS.map((tick) => (
          <line
            key={tick}
            x1={chartX(tick)}
            x2={chartX(tick)}
            y1={chartY(0)}
            y2={chartY(MAX_INSET)}
            className={tick === 0 ? "stroke-foreground/25" : GRID}
            {...HAIRLINE}
          />
        ))}
        {Y_TICKS.map((tick) => (
          <line
            key={tick}
            x1={chartX(0)}
            x2={chartX(MAX_RADIUS)}
            y1={chartY(tick)}
            y2={chartY(tick)}
            className={tick === 0 ? "stroke-foreground/25" : GRID}
            {...HAIRLINE}
          />
        ))}
        <g className="fill-muted-foreground text-[10px] tabular-nums">
          {X_TICKS.map((tick) => (
            <text
              key={tick}
              x={chartX(tick)}
              y={CHART.bottom + 12}
              textAnchor="middle"
            >
              {tick}
            </text>
          ))}
          {Y_TICKS.map((tick) => (
            <text
              key={tick}
              x={CHART.left - 7}
              y={chartY(tick) + 3.5}
              textAnchor="end"
            >
              {tick}
            </text>
          ))}
          <text x={11} y={14}>
            Title inset, px
          </text>
          <text x={chartX(MAX_RADIUS / 2)} y={144} textAnchor="middle">
            Corner radius, px
          </text>
        </g>

        {(["flush", ...selectedLast(method)] as const).map((rule) => (
          <line
            key={rule}
            x1={chartX(0)}
            y1={chartY(0)}
            x2={chartX(MAX_RADIUS)}
            y2={chartY(labelInset(MAX_RADIUS, rule))}
            strokeWidth={rule === method ? 1.5 : 1}
            strokeDasharray={INK[rule].dash}
            opacity={rule === method ? 1 : QUIET}
            className={INK[rule].stroke}
            {...HAIRLINE}
          />
        ))}

        <line
          x1={chartX(radius)}
          x2={chartX(radius)}
          y1={chartY(0)}
          y2={chartY(MAX_INSET)}
          className="stroke-foreground/40"
          {...HAIRLINE}
        />
        {METHODS.filter((rule) => rule !== method).map((rule) => (
          <circle
            key={rule}
            cx={chartX(radius)}
            cy={chartY(labelInset(radius, rule))}
            r={2}
            className={INK[rule].fill}
          />
        ))}
        {/* At the inset drawn, not the rule's own, so it crosses from line to
            line in step with the label when the rule changes. */}
        <circle
          cx={chartX(radius)}
          cy={chartY(inset)}
          r={5}
          strokeWidth={2}
          className={cn("stroke-background", INK[method].fill)}
        />
      </svg>
    </div>
  )
}

/* ---------------------------------------------------------------- controls */

/** Picks the rule, and is the legend for the diagram and the chart. */
function RuleSelector({
  radius,
  method,
  onChange,
}: {
  radius: number
  method: LabelInsetMethod
  onChange: (method: LabelInsetMethod) => void
}) {
  return (
    <ToggleGroup
      aria-label="Inset rule"
      size="sm"
      spacing={1}
      value={[method]}
      onValueChange={(next) => {
        // Single choice: ignore the click that would clear it.
        const picked = next[0] as LabelInsetMethod | undefined
        if (picked) onChange(picked)
      }}
      className="grid w-full grid-cols-2 sm:flex"
    >
      {METHODS.map((key) => (
        <ToggleGroupItem
          key={key}
          value={key}
          className="flex-auto justify-start gap-1.5 px-2 text-xs"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-4">
            <line
              x2={16}
              y1={8}
              y2={8}
              strokeWidth={2}
              strokeDasharray={INK[key].dash}
              className={INK[key].stroke}
            />
          </svg>
          {LABEL_INSET_METHODS[key].name}
          {/* Wide enough for 24.0px, so no item changes size. */}
          <span className="ml-auto w-10 text-right font-normal text-muted-foreground tabular-nums">
            {px(labelInset(radius, key))}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/**
 * One corner radius, seen three ways: the geometry that says where the label
 * belongs, the label and container themselves, and the inset as the radius
 * grows. All of it is drawn from `radius` and `factor`, so nothing can drift.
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
          className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:grid-rows-[auto_1fr]"
        >
          <Preview
            {...view}
            construction={construction}
            className="sm:col-start-2 sm:row-start-1"
          />
          <Diagram
            {...view}
            construction={construction}
            className="sm:col-start-1 sm:row-span-2 sm:row-start-1"
          />
          <Chart {...view} className="sm:col-start-2 sm:row-start-2" />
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

        <RuleSelector
          radius={radius}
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

        <label className="flex cursor-pointer items-center gap-2.5 self-start text-sm text-muted-foreground select-none">
          <Switch
            size="sm"
            checked={construction}
            onCheckedChange={setConstruction}
          />
          Construction
        </label>
      </div>
    </div>
  )
}
