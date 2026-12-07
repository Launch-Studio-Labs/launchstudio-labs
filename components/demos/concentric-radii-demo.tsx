"use client"

import { useState, type ComponentProps } from "react"
import {
  CheckCircleIcon,
  MicrophoneIcon,
  XCircleIcon,
} from "@phosphor-icons/react"

import { DemoFrame } from "@/components/demos/demo-frame"
import { clamp } from "@/components/demos/measuring"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import {
  naiveConcentricRadius,
  VISUAL_CONCENTRIC_MINIMUM,
  VISUAL_CONCENTRIC_RATIO,
  visualConcentricRadius,
} from "@/lib/visual-concentric-radius"

/**
 * Opens on a 4px field with a 28px mic button inset by 6px. The textbook rule
 * leaves that button at 0px, square inside round; the visual rule keeps 2px.
 */
const DEFAULT_OUTER = 4
const DEFAULT_PADDING = 6
/** The mic button's size. Fixed: only the radius and the padding move. */
const SIZE = 28

/** Whole pixels: nobody sets a radius of 4.3px, so the slider snaps. */
const OUTER_RANGE = { min: 0, max: 32, step: 1 }
/**
 * Runs past the default outer radius, so the cutoff can be seen, but stops at
 * 10: past that the padded field outgrows the loupe.
 */
const PADDING_RANGE = { min: 0, max: 10, step: 1 }

/** The field's width before it is magnified. */
const SPECIMEN_WIDTH = 216

/**
 * The loupe's height, how far in from its top-right the corner sits, and its
 * zoom. The zoom is fixed, not fitted to the specimen: a fitted zoom steps
 * down as the padding grows and the whole view jumps. At 3× the button still
 * fits at the largest padding (12 + 3 × (1 + 10 + 28) = 129).
 */
const LOUPE_HEIGHT = 129
const LOUPE_INSET = 12
const LOUPE_ZOOM = 3

/** The panel's padding. The loupe runs out through it to the panel's left edge. */
const PANEL_PADDING = 16

/** What a pill resolves to in CSS — larger than any box it is set on. */
const PILL = 9999

/** Placeholder sits where an input's text would, whatever the padding. */
const TEXT_INSET = 12

function formatRadius(radius: number) {
  return radius >= PILL ? "full" : `${Number(radius.toFixed(1))}px`
}

function sliderValue(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : (value as number)
}

/**
 * A field with a button in it, the shape the rule is about. The button is a
 * real control's proportions — icon at half its size — so a large size reads
 * as a tile rather than a stretched button.
 */
function Field({
  outer,
  padding,
  size,
  inner,
}: {
  outer: number
  padding: number
  size: number
  inner: number
}) {
  const icon = clamp(Math.round(size * 0.5), 10, 32)

  return (
    <div
      style={{ width: SPECIMEN_WIDTH, borderRadius: outer, padding }}
      className="flex items-center border border-input bg-background"
    >
      <span
        style={{ paddingLeft: Math.max(0, TEXT_INSET - padding) }}
        className="min-w-0 flex-1 truncate pr-2 text-sm text-muted-foreground"
      >
        Ask anything
      </span>
      <span
        style={{ width: size, height: size, borderRadius: inner }}
        className="flex shrink-0 items-center justify-center bg-primary text-primary-foreground"
      >
        <MicrophoneIcon weight="fill" style={{ width: icon, height: icon }} />
      </span>
    </div>
  )
}

/**
 * The field's top-right corner, magnified. A 2px difference in radius is hard
 * to call at 1×; up close you can see whether the button's corner bends with
 * the field's or sits square inside it. The zoom stays put while the sliders
 * move, so only the corner and the button change.
 *
 * No backing of its own: just the magnified field, cropped. The crop runs out
 * through the panel's padding to its left edge and across to the right edge
 * of the panel's content.
 */
function Loupe(props: ComponentProps<typeof Field>) {
  return (
    <div
      aria-hidden
      style={{ height: LOUPE_HEIGHT, marginLeft: -PANEL_PADDING }}
      className="relative mt-auto shrink-0 overflow-hidden rounded-bl-[calc(var(--radius-lg)-1px)]"
    >
      <div
        style={{
          top: LOUPE_INSET,
          right: LOUPE_INSET,
          transform: `scale(${LOUPE_ZOOM})`,
          transformOrigin: "top right",
        }}
        className="absolute"
      >
        <Field {...props} />
      </div>
    </div>
  )
}

function Panel({
  label,
  good,
  inner,
  ...field
}: {
  label: string
  good: boolean
} & ComponentProps<typeof Field>) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 self-stretch rounded-lg border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        {/* size-4 pairs with text-sm: the icon matches the cap height. */}
        {good ? (
          <CheckCircleIcon
            weight="fill"
            className="size-4 shrink-0 text-in-range"
          />
        ) : (
          <XCircleIcon
            weight="fill"
            className="size-4 shrink-0 text-muted-foreground"
          />
        )}
        <span className="text-sm font-medium">{label}</span>
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          inner {formatRadius(inner)}
        </span>
      </div>
      <Loupe inner={inner} {...field} />
    </div>
  )
}

/**
 * The thumb's width: its label is held to 28px between 10px of padding each
 * side, so the thumb never changes size and a mark can be set exactly where
 * the thumb's centre lands.
 */
const THUMB_WIDTH = 48

/**
 * Where on the outer slider the two rules change, for a given padding: the
 * point the textbook radius reaches 0, and the point the two rules meet.
 * Under the first the padding is past the outer radius; past the second there
 * is nothing left to see.
 */
function outerMarks(padding: number) {
  if (padding <= 0) return []
  return [padding, Math.max(padding * 2, padding + VISUAL_CONCENTRIC_MINIMUM)]
}

/**
 * The same two points on the padding slider, for a given outer radius: the
 * last padding the two rules still agree on, and the padding that takes the
 * textbook radius to 0.
 */
function paddingMarks(outer: number) {
  if (outer <= 0) return []
  const floor = Math.max(
    outer * VISUAL_CONCENTRIC_RATIO,
    Math.min(VISUAL_CONCENTRIC_MINIMUM, outer)
  )
  return [Math.floor(outer - floor), outer]
}

function ControlRow({
  label,
  value,
  range,
  marks = [],
  disabled,
  onChange,
  children,
}: {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  /** Values worth dragging to, shown as dots under the track. No labels. */
  marks?: number[]
  disabled?: boolean
  onChange: (value: number) => void
  children?: React.ReactNode
}) {
  // Only marks the thumb can reach, each once, and not the track's own start.
  const shown = Array.from(new Set(marks)).filter(
    (mark) => mark > range.min && mark <= range.max
  )
  return (
    <>
      <span
        className={cn(
          "text-sm text-muted-foreground",
          disabled && "opacity-50"
        )}
      >
        {label}
      </span>
      <div className="relative">
        <Slider
          aria-label={label}
          {...range}
          value={[value]}
          disabled={disabled}
          onValueChange={(next) => onChange(sliderValue(next))}
          thumbLabel={
            <span className="inline-block w-7 text-center text-[10px] font-medium tracking-wide uppercase tabular-nums">
              {disabled ? "full" : `${Number(value.toFixed(1))}px`}
            </span>
          }
        />
        {/* Quiet guidance: a dot under the track at each value where the two
            rules change. The thumb covers a dot when it sits on it. They move
            as the other slider does, and say nothing a screen reader needs. */}
        {!disabled &&
          shown.map((mark) => (
            <span
              key={mark}
              aria-hidden="true"
              style={{
                left: `calc(${THUMB_WIDTH / 2}px + (100% - ${THUMB_WIDTH}px) * ${(mark - range.min) / (range.max - range.min)})`,
              }}
              className="pointer-events-none absolute top-[calc(50%+7px)] size-[3px] -translate-x-1/2 rounded-full bg-foreground/30"
            />
          ))}
      </div>
      {/* Every row fills the third column, so the tracks end together. */}
      <div className="flex justify-end">{children}</div>
    </>
  )
}

/**
 * The same field twice, one inner radius from the textbook rule and one from
 * `visualConcentricRadius`. Everything else — the field, the padding, the
 * button — is shared, so the corner is the only thing that differs.
 */
export function ConcentricRadiiDemo({
  className,
  ...props
}: ComponentProps<"div">) {
  const [outer, setOuter] = useState(DEFAULT_OUTER)
  const [padding, setPadding] = useState(DEFAULT_PADDING)
  const size = SIZE

  const naive = naiveConcentricRadius(outer, padding)
  // Without an `own` radius the helper falls back to the floor once the
  // padding passes the outer radius.
  const visual = visualConcentricRadius({ outer, padding, size })

  // Both report what is drawn: a radius past half the button is a circle.
  const naiveShown = Math.min(naive, size / 2)
  const visualShown = Math.min(visual, size / 2)
  const field = { outer, padding, size }

  return (
    <div
      className={cn("flex w-content max-w-full flex-col gap-6", className)}
      {...props}
    >
      <DemoFrame className="max-sm:w-full max-sm:min-w-0">
        <div className="flex flex-col gap-4 self-stretch sm:flex-row sm:items-center sm:justify-between">
          <Panel
            label="Naive"
            good={naiveShown >= visualShown - 0.05}
            inner={naiveShown}
            {...field}
          />
          <Panel label="Visual" good inner={visualShown} {...field} />
        </div>
      </DemoFrame>

      <div className="grid auto-rows-8 grid-cols-[4.5rem_1fr_auto] items-center gap-x-4 gap-y-2">
        <ControlRow
          label="Outer"
          value={outer}
          range={OUTER_RANGE}
          marks={outerMarks(padding)}
          onChange={setOuter}
        />
        <ControlRow
          label="Padding"
          value={padding}
          range={PADDING_RANGE}
          marks={paddingMarks(outer)}
          onChange={setPadding}
        />
      </div>
    </div>
  )
}
