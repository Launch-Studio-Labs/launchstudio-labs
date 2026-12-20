"use client"

import { useState, type ComponentProps, type CSSProperties } from "react"
import { KeyIcon } from "@phosphor-icons/react"

import { EXAMPLE_BOX, Mark } from "@/components/demos/accessibility-demo"
import { DemoFrame } from "@/components/demos/demo-frame"
import { PENCIL } from "@/components/docs/scribbled-formula"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

/**
 * The specimens on the autofill page: one small form per field type, drawn
 * rather than built. Real inputs with real `autocomplete` tokens would make
 * the visitor's own password manager pop up on a docs page, so the fields
 * are pictures of fields, and the Autofill button plays what a browser or
 * password manager would put in them. The attributes under each field are
 * the ones it is pretending to have.
 */

type Side = {
  /** The attributes the field carries, as they would be written. */
  attrs: string
  /** What autofill puts in it, or null when it is skipped. */
  fill: string | null
  /** Drawn as dots, like a password field. */
  masked?: boolean
  /** Drawn as this many one-digit boxes instead of one field. */
  boxes?: number
}

type Field = {
  label: string
  /** Spans both columns. */
  wide?: boolean
  wrong: Side
  right: Side
}

type Outcome = { good: boolean; note: string }

export type AutofillCase = {
  /** Names the little form, for screen readers. */
  name: string
  fields: Field[]
  wrong: Outcome
  right: Outcome
}

const EMAIL: AutofillCase = {
  name: "An email field",
  fields: [
    {
      label: "Email",
      wide: true,
      wrong: { attrs: 'type="text" name="field_3"', fill: null },
      right: {
        attrs:
          'type="email" autocomplete="email" autocapitalize="none" spellcheck="false"',
        fill: "jane@example.com",
      },
    },
  ],
  wrong: { good: false, note: "no suggestion" },
  right: { good: true, note: "offers your email" },
}

const SIGN_IN: AutofillCase = {
  name: "A sign in form",
  fields: [
    {
      label: "Email",
      wrong: { attrs: 'type="text" autocomplete="off"', fill: null },
      right: {
        attrs: 'type="email" autocomplete="username"',
        fill: "jane@example.com",
      },
    },
    {
      label: "Password",
      wrong: { attrs: 'type="text" class="masked"', fill: null },
      right: {
        attrs: 'type="password" autocomplete="current-password"',
        fill: "correcthorse9",
        masked: true,
      },
    },
  ],
  wrong: { good: false, note: "the manager can't find it" },
  right: { good: true, note: "fills both" },
}

const NEW_PASSWORD: AutofillCase = {
  name: "A sign up form",
  fields: [
    {
      label: "New password",
      wrong: {
        attrs: 'type="password" autocomplete="current-password"',
        fill: "correcthorse9",
        masked: true,
      },
      right: {
        attrs: 'type="password" autocomplete="new-password"',
        fill: "kqbFe7-zymhu8-Wodpox",
      },
    },
    {
      label: "Confirm password",
      wrong: {
        attrs: 'type="password" autocomplete="current-password"',
        fill: "correcthorse9",
        masked: true,
      },
      right: {
        attrs: 'type="password" autocomplete="new-password"',
        fill: "kqbFe7-zymhu8-Wodpox",
        masked: true,
      },
    },
  ],
  wrong: { good: false, note: "offers your old password" },
  right: { good: true, note: "suggests a strong one" },
}

const ONE_TIME_CODE: AutofillCase = {
  name: "A one-time code field",
  fields: [
    {
      label: "Verification code",
      wide: true,
      wrong: {
        attrs: 'type="number" maxlength="1" (six boxes)',
        fill: "4",
        boxes: 6,
      },
      right: {
        attrs:
          'type="text" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]*"',
        fill: "482913",
      },
    },
  ],
  wrong: { good: false, note: "only the first digit lands" },
  right: { good: true, note: "the whole code, one tap" },
}

const CARD: AutofillCase = {
  name: "A payment card form",
  fields: [
    {
      label: "Name on card",
      wide: true,
      wrong: { attrs: 'name="holder"', fill: null },
      right: { attrs: 'autocomplete="cc-name"', fill: "Jane Appleseed" },
    },
    {
      label: "Card number",
      wide: true,
      wrong: { attrs: 'type="number" name="card"', fill: null },
      right: {
        attrs: 'type="text" inputmode="numeric" autocomplete="cc-number"',
        fill: "4242 4242 4242 4242",
      },
    },
    {
      label: "Expiry",
      wrong: { attrs: 'name="exp"', fill: null },
      right: { attrs: 'autocomplete="cc-exp"', fill: "08/29" },
    },
    {
      label: "CVC",
      wrong: { attrs: 'type="number" name="code"', fill: null },
      right: {
        attrs: 'inputmode="numeric" autocomplete="cc-csc"',
        fill: "123",
      },
    },
  ],
  wrong: { good: false, note: "typed in by hand" },
  right: { good: true, note: "fills the whole card" },
}

const CONTACT: AutofillCase = {
  name: "A contact form",
  fields: [
    {
      label: "Full name",
      wide: true,
      wrong: { attrs: 'name="field_1"', fill: null },
      right: { attrs: 'autocomplete="name"', fill: "Jane Appleseed" },
    },
    {
      label: "Phone",
      wrong: { attrs: 'type="number" name="mobile"', fill: null },
      right: {
        attrs: 'type="tel" autocomplete="tel"',
        fill: "+1 415 555 0132",
      },
    },
    {
      label: "Company",
      wrong: { attrs: 'name="org"', fill: null },
      right: {
        attrs: 'autocomplete="organization"',
        fill: "Appleseed Studio",
      },
    },
  ],
  wrong: { good: false, note: "fills nothing" },
  right: { good: true, note: "fills all three" },
}

const ADDRESS: AutofillCase = {
  name: "A delivery address form",
  fields: [
    {
      label: "Street",
      wide: true,
      wrong: { attrs: 'name="line"', fill: null },
      right: {
        attrs: 'autocomplete="shipping address-line1"',
        fill: "12 Beacon St",
      },
    },
    {
      label: "City",
      wrong: { attrs: 'name="town"', fill: "Boston" },
      right: {
        attrs: 'autocomplete="shipping address-level2"',
        fill: "Boston",
      },
    },
    {
      label: "Postal code",
      wrong: { attrs: 'type="number" name="zip"', fill: "2134" },
      right: {
        attrs: 'type="text" autocomplete="shipping postal-code"',
        fill: "02134",
      },
    },
    {
      label: "Country",
      wide: true,
      wrong: { attrs: '<div role="combobox">', fill: null },
      right: {
        attrs: '<select autocomplete="shipping country">',
        fill: "United States",
      },
    },
  ],
  wrong: { good: false, note: "half of it, and 02134 lost its 0" },
  right: { good: true, note: "the whole address" },
}

const LEAVE_ALONE: AutofillCase = {
  name: "A search box and an invite field",
  fields: [
    {
      label: "Search people",
      wrong: {
        attrs: 'type="text" id="user-search"',
        fill: "jane@example.com",
      },
      right: {
        attrs: 'type="search" autocomplete="off" data-1p-ignore',
        fill: null,
      },
    },
    {
      label: "Invite a teammate",
      wrong: {
        attrs: 'type="email" autocomplete="email"',
        fill: "jane@example.com",
      },
      right: {
        attrs: 'type="email" autocomplete="off" data-1p-ignore',
        fill: null,
      },
    },
  ],
  wrong: { good: false, note: "fills in your own email" },
  right: { good: true, note: "left alone" },
}

/** What autofill paints a filled field with: Chrome's pale blue. */
const FILLED =
  "border-[#bcd0f5] bg-[#e8f0fe] dark:border-[#3a5280] dark:bg-[#1d2a42]"

/** A value or note swapping in and out: opacity only, nothing moves. */
const FADE =
  "transition-opacity duration-200 ease-out motion-reduce:transition-none"

/** Both versions share one grid cell, so swapping never changes the size. */
const STACK = "grid *:[grid-area:1/1]"

function FakeInput({
  side,
  filled,
  delay,
}: {
  side: Side
  filled: boolean
  delay: number
}) {
  const value = filled ? side.fill : null
  const shown = value && side.masked ? "•".repeat(value.length) : value
  // Fills cascade field by field; clearing is instant.
  const style: CSSProperties = {
    transitionDelay: filled ? `${delay}ms` : "0ms",
  }
  const box =
    "flex h-8 min-w-0 items-center rounded-md border border-border bg-background text-sm text-foreground transition-[background-color,border-color] duration-200 ease-out motion-reduce:transition-none"

  if (side.boxes) {
    return (
      <span className="flex gap-1.5">
        {Array.from({ length: side.boxes }, (_, index) => {
          const digit = index === 0 ? value : null
          return (
            <span
              key={index}
              style={style}
              className={cn(box, "w-8 justify-center", digit && FILLED)}
            >
              <span style={style} className={cn(FADE, !digit && "opacity-0")}>
                {digit ?? "\u00a0"}
              </span>
            </span>
          )
        })}
      </span>
    )
  }

  return (
    <span style={style} className={cn(box, "px-2.5", value && FILLED)}>
      <span
        style={style}
        className={cn(FADE, "truncate", !value && "opacity-0")}
      >
        {shown ?? "\u00a0"}
      </span>
    </span>
  )
}

/**
 * One drawn field: its label, the box, and the attributes it is pretending to
 * have. Both sets of attributes sit in one cell and crossfade, so the form
 * keeps its size whichever way it is tagged.
 */
function FakeField({
  field,
  right,
  filled,
  delay,
}: {
  field: Field
  right: boolean
  filled: boolean
  delay: number
}) {
  const side = right ? field.right : field.wrong
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1.5",
        field.wide && "sm:col-span-2"
      )}
    >
      <span className="text-xs leading-4 font-medium text-foreground">
        {field.label}
      </span>
      <FakeInput side={side} filled={filled} delay={delay} />
      <span
        className={cn(
          STACK,
          "font-mono text-[11px] leading-4 break-words text-muted-foreground"
        )}
      >
        <span className={cn(FADE, right && "opacity-0")}>
          {field.wrong.attrs}
        </span>
        <span className={cn(FADE, !right && "opacity-0")}>
          {field.right.attrs}
        </span>
      </span>
    </div>
  )
}

function Verdict({ outcome, shown }: { outcome: Outcome; shown: boolean }) {
  return (
    <span
      className={cn(
        PENCIL,
        FADE,
        "flex items-center gap-1.5",
        !shown && "opacity-0"
      )}
    >
      <Mark good={outcome.good} />
      {outcome.note}
    </span>
  )
}

/** What the status line reads out after a fill, for screen readers. */
function announce(item: AutofillCase, right: boolean) {
  const fields = item.fields
  const filled = fields.filter(
    (field) => (right ? field.right : field.wrong).fill !== null
  ).length
  const outcome = right ? item.right : item.wrong
  return `Autofill filled ${filled} of ${fields.length} fields: ${outcome.note}.`
}

/**
 * A drawn form in a box, with a switch under it that fixes its tagging and an
 * Autofill button that plays what a password manager would fill. The switch
 * starts on the wrong tagging; flipping it while the form is filled shows the
 * other result straight away.
 */
export function AutofillSpecimen({
  item,
  className,
  ...props
}: { item: AutofillCase } & Omit<ComponentProps<"div">, "children">) {
  const [right, setRight] = useState(false)
  const [filled, setFilled] = useState(false)

  return (
    <div
      className={cn("flex w-full flex-col items-start gap-3", className)}
      {...props}
    >
      <div
        role="group"
        aria-label={`${item.name}, ${right ? "tagged right" : "tagged wrong"}`}
        className={cn(EXAMPLE_BOX, "flex flex-col gap-4")}
      >
        <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
          {item.fields.map((field, index) => (
            <FakeField
              key={field.label}
              field={field}
              right={right}
              filled={filled}
              delay={index * 60}
            />
          ))}
        </div>
        {/* The verdict for each tagging, crossfading in one cell. */}
        <span aria-hidden className={STACK}>
          <Verdict outcome={item.wrong} shown={!right} />
          <Verdict outcome={item.right} shown={right} />
        </span>
      </div>
      <div className="flex w-full items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
          <Switch size="sm" checked={right} onCheckedChange={setRight} />
          Tag it right
        </label>
        <Button
          size="xs"
          variant="outline"
          aria-pressed={filled}
          onClick={() => setFilled((current) => !current)}
        >
          <KeyIcon data-icon="inline-start" />
          {/* Both labels in one cell, so the button keeps its width. */}
          <span className={STACK}>
            <span className={cn(FADE, filled && "opacity-0")}>Autofill</span>
            <span aria-hidden className={cn(FADE, !filled && "opacity-0")}>
              Clear
            </span>
          </span>
        </Button>
      </div>
      <span role="status" className="sr-only">
        {filled ? announce(item, right) : ""}
      </span>
    </div>
  )
}

export function EmailSpecimen() {
  return <AutofillSpecimen item={EMAIL} />
}
export function SignInSpecimen() {
  return <AutofillSpecimen item={SIGN_IN} />
}
export function NewPasswordSpecimen() {
  return <AutofillSpecimen item={NEW_PASSWORD} />
}
export function OneTimeCodeSpecimen() {
  return <AutofillSpecimen item={ONE_TIME_CODE} />
}
export function CardSpecimen() {
  return <AutofillSpecimen item={CARD} />
}
export function ContactSpecimen() {
  return <AutofillSpecimen item={CONTACT} />
}
export function AddressSpecimen() {
  return <AutofillSpecimen item={ADDRESS} />
}
export function LeaveAloneSpecimen() {
  return <AutofillSpecimen item={LEAVE_ALONE} />
}

const SPECIMENS = [
  { name: "Email", component: EmailSpecimen },
  { name: "Sign in", component: SignInSpecimen },
  { name: "New password", component: NewPasswordSpecimen },
  { name: "One-time code", component: OneTimeCodeSpecimen },
  { name: "Payment card", component: CardSpecimen },
  { name: "Contact details", component: ContactSpecimen },
  { name: "Delivery address", component: AddressSpecimen },
  { name: "Leave alone", component: LeaveAloneSpecimen },
]

/** Every specimen on one sheet, for the playground. */
export function AutofillDemo({ className, ...props }: ComponentProps<"div">) {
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
