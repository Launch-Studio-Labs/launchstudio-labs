"use client"

import {
  Fragment,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { CreditCardIcon } from "@phosphor-icons/react"

import { DemoFrame } from "@/components/demos/demo-frame"
import { SEGMENT } from "@/components/demos/label-inset-demo"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { labelInset, type LabelInsetMethod } from "@/lib/label-inset"
import { cn } from "@/lib/utils"

/**
 * The label inset on four pieces of real UI, each at the radius that kind of
 * element tends to have. One toggle moves all four labels at once, so the
 * difference is judged by eye rather than read off a diagram.
 *
 * The specimens are drawn, not built: no field to type in and no setting to
 * flip, so the two controls under the frame are the only things to focus.
 */

/** The alignments on offer: the naive one and the rule. */
const ALIGNMENTS = [
  { method: "flush", text: "Flush" },
  { method: "exact", text: "45° point" },
] as const satisfies readonly { method: LabelInsetMethod; text: string }[]

type Alignment = (typeof ALIGNMENTS)[number]["method"]

/** Between a label and its container. The guides have to cross it. */
const LABEL_GAP = 8

/**
 * How far the guides run on past the 45° point. That point is as far down the
 * arc as it is in from the edge, so each guide needs the inset plus a little
 * to be seen crossing the corner rather than stopping short of it.
 */
const GUIDE_OVERSHOOT = 4

/** "7.0px", or a plain "0px": a decimal on nothing reads as false precision. */
function formatInset(inset: number) {
  return inset === 0 ? "0px" : `${inset.toFixed(1)}px`
}

/** A card on file. Centred on two lines, which clears the arc at 16px in. */
function PaymentCard() {
  return (
    // Tight gaps on purpose: two columns leave this row 195px, and the card
    // number and "Change" should both fit without truncating.
    <div className="flex items-center gap-2 p-4">
      <CreditCardIcon
        aria-hidden
        className="size-5 shrink-0 text-muted-foreground"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">Visa ending 4242</span>
        <span className="truncate text-xs text-muted-foreground tabular-nums">
          Expires 08/28
        </span>
      </div>
      {/* A picture of an action, so it stays out of the reading order. */}
      <span aria-hidden className="shrink-0 text-xs text-muted-foreground">
        Change
      </span>
    </div>
  )
}

/**
 * A field as a picture of a field. A read-only input would still offer a
 * caret and invite a password manager, for nothing in return.
 */
function PillField() {
  return (
    <div className="flex h-full items-center px-4.5">
      <span className="truncate text-sm text-muted-foreground">
        you@company.com
      </span>
    </div>
  )
}

/** The small Switch's shape without its behaviour, or its tab stop. */
function SwitchGlyph({ on }: { on: boolean }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "flex h-4 w-7 shrink-0 rounded-full p-0.5",
          on ? "justify-end bg-primary" : "bg-switch-off"
        )}
      >
        <span
          className={cn(
            "h-3 w-4 rounded-full bg-background",
            on ? "dark:bg-primary-foreground" : "dark:bg-foreground"
          )}
        />
      </span>
      <span className="sr-only">{on ? "On" : "Off"}</span>
    </>
  )
}

const SETTINGS: { name: string; value: string | boolean }[] = [
  { name: "Push", value: true },
  { name: "Email digest", value: "Weekly" },
  { name: "Mentions only", value: false },
]

function SettingsGroup() {
  return (
    <div className="flex flex-col">
      {SETTINGS.map(({ name, value }, index) => (
        <Fragment key={name}>
          {/* Hairlines start at the text, the way iOS draws a group. */}
          {index > 0 && (
            <Separator aria-hidden className="ml-4 data-horizontal:w-auto" />
          )}
          <div className="flex h-10 items-center justify-between gap-3 px-4">
            <span className="truncate text-sm">{name}</span>
            {typeof value === "boolean" ? (
              <SwitchGlyph on={value} />
            ) : (
              <span className="shrink-0 text-sm text-muted-foreground">
                {value}
              </span>
            )}
          </div>
        </Fragment>
      ))}
    </div>
  )
}

/** The roundest of the four, so its content sits further in, at 24px. */
function RevenueCard() {
  return (
    <div className="flex flex-col gap-1 p-6">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-2xl font-medium tracking-tight tabular-nums">
          $12,480
        </span>
        <span className="text-sm font-medium text-in-range-text tabular-nums">
          +8.2%
        </span>
      </div>
      <span className="text-sm text-muted-foreground">Revenue</span>
    </div>
  )
}

type SpecimenSpec = {
  id: string
  label: string
  labelClassName?: string
  /**
   * The container's corner radius in px. CSS shrinks a radius that doesn't
   * fit, so the container must be at least twice this tall.
   */
  radius: number
  /** Sizing for the container, where its content doesn't set the height. */
  containerClassName?: string
  content: ReactNode
}

const SPECIMENS: SpecimenSpec[] = [
  {
    id: "payment",
    label: "Payment method",
    radius: 24,
    content: <PaymentCard />,
  },
  {
    id: "email",
    label: "Email",
    // Half of 44px: the true radius of the pill, not a stand-in like 9999px,
    // because the inset is worked out from it.
    radius: 22,
    containerClassName: "h-11",
    content: <PillField />,
  },
  {
    id: "notifications",
    label: "Notifications",
    labelClassName: "text-xs text-muted-foreground",
    radius: 20,
    content: <SettingsGroup />,
  },
  {
    id: "summary",
    label: "This month",
    radius: 28,
    content: <RevenueCard />,
  },
]

/** One of the two hairlines: where the box starts, or where it looks to. */
function Guide({
  x,
  visible,
  className,
}: {
  x: number
  visible: boolean
  className: string
}) {
  return (
    <span
      style={{ left: x }}
      className={cn(
        "absolute inset-y-0 w-px transition-opacity duration-150",
        visible ? "opacity-100" : "opacity-0",
        className
      )}
    />
  )
}

/**
 * A label over its container. The only place the alignment is worked out: the
 * container's corner, the label's nudge, the pink guide and the meta row all
 * come from the one radius, so they can't disagree.
 */
function Specimen({
  label,
  labelClassName,
  radius,
  containerClassName,
  method,
  showGuides,
  children,
}: Omit<SpecimenSpec, "id" | "content"> & {
  method: LabelInsetMethod
  showGuides: boolean
  children: ReactNode
}) {
  const labelId = useId()
  const inset = labelInset(radius, method)
  // The guide marks the corner's 45° point whichever way the label is set.
  const target = labelInset(radius)

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-background p-4"
    >
      <div style={{ gap: LABEL_GAP }} className="flex flex-col">
        <div className="relative flex">
          {/* Hung off the label's own box, so they start at its top and reach
              down by a known distance whatever the container's height. Ahead
              of the label in the markup, so the text stays on top of them. */}
          <div
            aria-hidden
            style={{ bottom: -(LABEL_GAP + target + GUIDE_OVERSHOOT) }}
            className="pointer-events-none absolute inset-x-0 top-0"
          >
            <Guide x={0} visible={showGuides} className="bg-foreground/15" />
            <Guide
              x={target}
              visible={showGuides}
              className="bg-guide-exact/60"
            />
          </div>
          {/* A transform, not padding: nothing around the label reflows. */}
          <span
            id={labelId}
            style={{ transform: `translateX(${inset}px)` }}
            className={cn(
              "text-sm font-medium transition-transform duration-200 ease-settle motion-reduce:transition-none",
              labelClassName
            )}
          >
            {label}
          </span>
        </div>

        <div
          style={{ borderRadius: radius }}
          className={cn("border border-border bg-card", containerClassName)}
        >
          {children}
        </div>
      </div>

      {/* Pinned to the bottom, so the rows line up across a pair of panels. */}
      <div className="mt-auto flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>r {radius}px</span>
        {/* The value has a fixed slot: "inset" holds still as it changes. */}
        <span>
          inset{" "}
          <span className="inline-block w-[5ch] text-right">
            {formatInset(inset)}
          </span>
        </span>
      </div>
    </div>
  )
}

/**
 * Four labels over four rounded containers, switched together between flush
 * with the box and nudged in to where the corner visibly starts.
 */
export function LabelInsetExamplesDemo({
  className,
  ...props
}: ComponentProps<"div">) {
  const [method, setMethod] = useState<Alignment>("exact")
  const [showGuides, setShowGuides] = useState(true)

  return (
    <div
      className={cn("flex w-content max-w-full flex-col gap-6", className)}
      {...props}
    >
      <DemoFrame className="max-sm:w-full max-sm:min-w-0">
        <div className="grid grid-cols-1 gap-4 self-stretch sm:grid-cols-2">
          {SPECIMENS.map(({ id, content, ...specimen }) => (
            <Specimen
              key={id}
              method={method}
              showGuides={showGuides}
              {...specimen}
            >
              {content}
            </Specimen>
          ))}
        </div>
      </DemoFrame>

      <div className="flex items-center justify-between gap-4">
        <ToggleGroup
          aria-label="Label alignment"
          variant="outline"
          size="sm"
          spacing={0}
          value={[method]}
          onValueChange={(next) => {
            // Single choice: ignore the click that would clear it.
            const picked = next[0] as Alignment | undefined
            if (picked) setMethod(picked)
          }}
        >
          {ALIGNMENTS.map(({ method: value, text }) => (
            <ToggleGroupItem key={value} value={value} className={SEGMENT}>
              {text}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <label className="flex shrink-0 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
          <Switch
            size="sm"
            checked={showGuides}
            onCheckedChange={setShowGuides}
          />
          Guides
        </label>
      </div>
    </div>
  )
}
