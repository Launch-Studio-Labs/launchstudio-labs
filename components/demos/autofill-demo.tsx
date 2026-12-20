"use client"

import { useState, type ComponentProps, type CSSProperties } from "react"

import { EXAMPLE_BOX } from "@/components/demos/accessibility-demo"
import { DemoFrame } from "@/components/demos/demo-frame"
import { PENCIL } from "@/components/docs/scribbled-formula"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * The specimens on the autofill page: one small form per field type, tagged
 * the right way, drawn rather than built. Real inputs with real
 * `autocomplete` tokens would make the visitor's own password manager pop up
 * on a docs page, so the fields are pictures of fields, and the Autofill
 * button plays what a browser or password manager puts in them. The
 * attributes under each field are the ones it is pretending to have.
 */

type Field = {
  label: string
  /** The attributes the field carries, as they would be written. */
  attrs: string
  /** What autofill puts in it, or null when it is rightly skipped. */
  fill: string | null
  /** Spans both columns. */
  wide?: boolean
  /** Drawn as dots, like a password field. */
  masked?: boolean
  /** Drawn as one slot per character, like a one-time code input. */
  slots?: number
}

export type AutofillCase = {
  /** Names the little form, for screen readers. */
  name: string
  fields: Field[]
  /** The pencil note on what autofill does with it. */
  note: string
}

const EMAIL: AutofillCase = {
  name: "An email field",
  fields: [
    {
      label: "Email",
      wide: true,
      attrs:
        'type="email" autocomplete="email" autocapitalize="none" spellcheck="false"',
      fill: "jane@example.com",
    },
  ],
  note: "offers your email",
}

const SIGN_IN: AutofillCase = {
  name: "A sign in form",
  fields: [
    {
      label: "Email",
      attrs: 'type="email" autocomplete="username"',
      fill: "jane@example.com",
    },
    {
      label: "Password",
      attrs: 'type="password" autocomplete="current-password"',
      fill: "correcthorse9",
      masked: true,
    },
  ],
  note: "fills both",
}

const NEW_PASSWORD: AutofillCase = {
  name: "A sign up form",
  fields: [
    {
      label: "New password",
      attrs: 'type="password" autocomplete="new-password"',
      fill: "kqbFe7-zymhu8-Wodpox",
    },
    {
      label: "Confirm password",
      attrs: 'type="password" autocomplete="new-password"',
      fill: "kqbFe7-zymhu8-Wodpox",
      masked: true,
    },
  ],
  note: "suggests a strong one",
}

const ONE_TIME_CODE: AutofillCase = {
  name: "A six digit one-time code input",
  fields: [
    {
      label: "Verification code",
      wide: true,
      attrs: 'autocomplete="one-time-code" inputmode="numeric"',
      fill: "482913",
      slots: 6,
    },
  ],
  note: "every digit, one tap",
}

const CARD: AutofillCase = {
  name: "A payment card form",
  fields: [
    {
      label: "Name on card",
      wide: true,
      attrs: 'autocomplete="cc-name"',
      fill: "Jane Appleseed",
    },
    {
      label: "Card number",
      wide: true,
      attrs: 'type="text" inputmode="numeric" autocomplete="cc-number"',
      fill: "4242 4242 4242 4242",
    },
    { label: "Expiry", attrs: 'autocomplete="cc-exp"', fill: "08/29" },
    {
      label: "CVC",
      attrs: 'inputmode="numeric" autocomplete="cc-csc"',
      fill: "123",
    },
  ],
  note: "fills the whole card",
}

const CONTACT: AutofillCase = {
  name: "A contact form",
  fields: [
    {
      label: "Full name",
      wide: true,
      attrs: 'autocomplete="name"',
      fill: "Jane Appleseed",
    },
    {
      label: "Phone",
      attrs: 'type="tel" autocomplete="tel"',
      fill: "+1 415 555 0132",
    },
    {
      label: "Company",
      attrs: 'autocomplete="organization"',
      fill: "Appleseed Studio",
    },
  ],
  note: "fills all three",
}

const ADDRESS: AutofillCase = {
  name: "A delivery address form",
  fields: [
    {
      label: "Street",
      wide: true,
      attrs: 'autocomplete="shipping address-line1"',
      fill: "12 Beacon St",
    },
    {
      label: "City",
      attrs: 'autocomplete="shipping address-level2"',
      fill: "Boston",
    },
    {
      label: "Postal code",
      attrs: 'type="text" autocomplete="shipping postal-code"',
      fill: "02134",
    },
    {
      label: "Country",
      wide: true,
      attrs: '<select autocomplete="shipping country">',
      fill: "United States",
    },
  ],
  note: "the whole address, 0 kept",
}

const LEAVE_ALONE: AutofillCase = {
  name: "A search box and an invite field",
  fields: [
    {
      label: "Search people",
      attrs: 'type="search" autocomplete="off" data-1p-ignore',
      fill: null,
    },
    {
      label: "Invite a teammate",
      attrs: 'type="email" autocomplete="off" data-1p-ignore',
      fill: null,
    },
  ],
  note: "left alone, as it should be",
}

/** What autofill paints a filled field with: Chrome's pale blue. */
const FILLED =
  "border-[#bcd0f5] bg-[#e8f0fe] dark:border-[#3a5280] dark:bg-[#1d2a42]"

/** A value swapping in and out: opacity only, nothing moves. */
const FADE =
  "transition-opacity duration-200 ease-out motion-reduce:transition-none"

/** Both versions share one grid cell, so swapping never changes the size. */
const STACK = "grid *:[grid-area:1/1]"

const BOX =
  "flex h-8 min-w-0 items-center rounded-md border border-border bg-background text-sm text-foreground transition-[background-color,border-color] duration-200 ease-out motion-reduce:transition-none"

/** Fills cascade, field by field and slot by slot; clearing is instant. */
function cascade(filled: boolean, delay: number): CSSProperties {
  return { transitionDelay: filled ? `${delay}ms` : "0ms" }
}

/** One slot per digit, split three and three, as code inputs are drawn. */
function Slots({
  field,
  filled,
  delay,
}: {
  field: Field
  filled: boolean
  delay: number
}) {
  const count = field.slots ?? 0
  const half = Math.ceil(count / 2)
  const slot = (index: number) => {
    const digit = filled ? (field.fill?.[index] ?? null) : null
    const style = cascade(filled, delay + index * 40)
    return (
      <span
        key={index}
        style={style}
        className={cn(
          BOX,
          "h-9 w-9 justify-center tabular-nums",
          digit && FILLED
        )}
      >
        <span style={style} className={cn(FADE, !digit && "opacity-0")}>
          {digit ?? "\u00a0"}
        </span>
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1.5">
      {Array.from({ length: half }, (_, index) => slot(index))}
      <span
        aria-hidden
        className="mx-1 h-px w-2 rounded-full bg-foreground/30"
      />
      {Array.from({ length: count - half }, (_, index) => slot(half + index))}
    </span>
  )
}

function FakeInput({
  field,
  filled,
  delay,
}: {
  field: Field
  filled: boolean
  delay: number
}) {
  if (field.slots) return <Slots field={field} filled={filled} delay={delay} />

  const value = filled ? field.fill : null
  const shown = value && field.masked ? "•".repeat(value.length) : value
  const style = cascade(filled, delay)
  return (
    <span style={style} className={cn(BOX, "px-2.5", value && FILLED)}>
      <span
        style={style}
        className={cn(FADE, "truncate", !value && "opacity-0")}
      >
        {shown ?? "\u00a0"}
      </span>
    </span>
  )
}

/** One drawn field: its label, the box, and the attributes it carries. */
function FakeField({
  field,
  filled,
  delay,
}: {
  field: Field
  filled: boolean
  delay: number
}) {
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
      <FakeInput field={field} filled={filled} delay={delay} />
      <span className="font-mono text-[11px] leading-4 break-words text-muted-foreground">
        {field.attrs}
      </span>
    </div>
  )
}

/** What the status line reads out after a fill, for screen readers. */
function announce(item: AutofillCase) {
  const filled = item.fields.filter((field) => field.fill !== null).length
  return `Autofill filled ${filled} of ${item.fields.length} fields: ${item.note}.`
}

/**
 * A drawn form in a box. Along the bottom, the pencil note on the left and
 * the Autofill button on the right, which plays what a password manager
 * fills and clears it again. Nothing changes size when it does.
 */
export function AutofillSpecimen({
  item,
  className,
  ...props
}: { item: AutofillCase } & Omit<ComponentProps<"div">, "children">) {
  const [filled, setFilled] = useState(false)

  return (
    <div
      role="group"
      aria-label={item.name}
      className={cn(EXAMPLE_BOX, "flex flex-col gap-4", className)}
      {...props}
    >
      <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
        {item.fields.map((field, index) => (
          <FakeField
            key={field.label}
            field={field}
            filled={filled}
            delay={index * 60}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span aria-hidden className={cn(PENCIL, "min-w-0")}>
          {item.note}
        </span>
        <Button
          size="xs"
          variant="outline"
          aria-pressed={filled}
          onClick={() => setFilled((current) => !current)}
        >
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
        {filled ? announce(item) : ""}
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
