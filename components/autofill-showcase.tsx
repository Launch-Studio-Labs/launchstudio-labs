"use client"

import type { ComponentType, ReactNode } from "react"

import {
  AddressSpecimen,
  CardSpecimen,
  ContactSpecimen,
  EmailSpecimen,
  LeaveAloneSpecimen,
  NewPasswordSpecimen,
  OneTimeCodeSpecimen,
  SignInSpecimen,
} from "@/components/demos/autofill-demo"
import { JumpButton } from "@/components/docs/jump-button"
import { PromptCard } from "@/components/docs/prompt-card"
import { Code, Section } from "@/components/docs/section"
import { Steps } from "@/components/docs/steps"
import { PageIntro } from "@/components/page-header"
import { Prose } from "@/components/prose"
import { Separator } from "@/components/ui/separator"
import { useRegistryOrigin } from "@/lib/use-registry-origin"

const INTRO = [
  "Browsers and password managers fill a form by reading a few attributes on each field. Tag them right and **people sign in, pay and get things delivered without typing a thing**.",
]

const LINK =
  "font-medium text-foreground underline decoration-foreground/20 underline-offset-2 hover:decoration-foreground/60"

/** The OTP primitives worth reaching for, each checked against its docs. */
const OTP_PRIMITIVES = [
  { name: "Base UI", href: "https://base-ui.com/react/components/otp-field" },
  {
    name: "Radix",
    href: "https://www.radix-ui.com/primitives/docs/components/one-time-password-field",
  },
  { name: "input-otp", href: "https://input-otp.rodz.dev/" },
]

function ExternalLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/**
 * The one item with links in it, so it is written out rather than passed as
 * a string with markers.
 */
function OneTimeCodeWhy() {
  return (
    <Prose>
      <p>
        With <Code>autocomplete=&quot;one-time-code&quot;</Code> and{" "}
        <Code>inputmode=&quot;numeric&quot;</Code>, the code from a text message
        or an authenticator shows up above the keyboard and fills every slot in
        one tap. Slots that paste, step back and fill on their own are harder
        than they look, so use a primitive that already gets it right:{" "}
        {OTP_PRIMITIVES.map(({ name, href }, index) => (
          <span key={name}>
            {index > 0 && (index === OTP_PRIMITIVES.length - 1 ? " or " : ", ")}
            <ExternalLink href={href}>{name}</ExternalLink>
          </span>
        ))}
        .
      </p>
    </Prose>
  )
}

/**
 * The whole page: a name, a few plain sentences of why, and a specimen you
 * can autofill. Written the way you would say it out loud. It is a list to
 * check against, not a reference of every token: the skill carries that.
 */
const ITEMS: {
  title: string
  /** A paragraph with markers, or the whole paragraph when it has links. */
  why: string | ReactNode
  specimen: ComponentType
}[] = [
  {
    title: "Email",
    why: 'Tag it as an email and the phone shows the @ keyboard, stops capitalizing the first letter and offers the address it already knows. `type="email"` with `autocomplete="email"` does all of that.',
    specimen: EmailSpecimen,
  },
  {
    title: "Sign in",
    why: 'Password managers look for a username next to a real password field. Mark them `username` and `current-password`, keep the password `type="password"`, and don\'t switch it off with `autocomplete="off"`.',
    specimen: SignInSpecimen,
  },
  {
    title: "New passwords",
    why: "On sign up, change and reset, mark every password field `new-password`. Then the manager **suggests a strong password and saves it**, instead of offering the old one.",
    specimen: NewPasswordSpecimen,
  },
  {
    title: "One-time codes",
    why: <OneTimeCodeWhy />,
    specimen: OneTimeCodeSpecimen,
  },
  {
    title: "Payment cards",
    why: 'Saved cards only fill fields marked `cc-name`, `cc-number`, `cc-exp` and `cc-csc`. Keep them `type="text"` with `inputmode="numeric"`: `type="number"` drops leading zeros and adds spinners.',
    specimen: CardSpecimen,
  },
  {
    title: "Contact details",
    why: 'Name, phone and company each have their own token: `name`, `tel` and `organization`. Make the phone `type="tel"` so it gets the number pad and keeps its plus.',
    specimen: ContactSpecimen,
  },
  {
    title: "Delivery and billing",
    why: "Put `shipping` or `billing` in front of every address token, so the right address lands in the right form. Postal codes stay text, or **02134 turns into 2134**.",
    specimen: AddressSpecimen,
  },
  {
    title: "Fields to leave alone",
    why: 'A search box or an invite field shouldn\'t get your own email. Use `type="search"`, `autocomplete="off"` and the password manager hints like `data-1p-ignore`, and they\'re left alone.',
    specimen: LeaveAloneSpecimen,
  },
]

/**
 * What the Copy prompt button puts on the clipboard. Short on purpose: the
 * skill carries the workflow (scan, report, wait, fix). The origin is the host
 * the page is served from, so a preview copies a skill URL that exists there.
 */
function buildPrompt(origin: string) {
  return `Review the form fields in my project for autofill and password managers, using the autofill basics from Launch Studio Labs.

Skill (follow it): ${origin}/skills/autofill-review/SKILL.md`
}

const SKILL_STEPS = [
  {
    title: "Scans your project",
    body: "Goes through every form field, wrappers included, looking for the eight things above. It doesn't change anything yet.",
  },
  {
    title: "Asks for your OK",
    body: "Shows you each field that's tagged wrong in a short table, sorted by how much it matters, with the exact attributes to fix it. Then it waits for you.",
  },
  {
    title: "Fixes what you approved",
    body: "Changes only the attributes you picked, without touching how anything looks, then checks everything again.",
  },
]

/**
 * The field types, then the skill that checks a project against them. The
 * specimens live in `components/demos` and are shared with the playground.
 */
export function AutofillShowcase({ skill }: { skill: string }) {
  const prompt = buildPrompt(useRegistryOrigin())

  return (
    <>
      <PageIntro
        href="/autofill"
        action={<JumpButton href="#usage">Get the prompt</JumpButton>}
      >
        <Prose paragraphs={INTRO} />
      </PageIntro>

      {/* Each item is a heading, so a screen reader can jump between them.
          They stay out of "On This Page": eight short rows need no index. */}
      <ol
        data-toc-ignore
        aria-label="The eight kinds of field"
        className="labs-enter labs-enter-delay-3 flex flex-col gap-10"
      >
        {ITEMS.map(({ title, why, specimen: Specimen }, index) => (
          <li key={title} className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm leading-5 font-medium tracking-tight">
                  {title}
                </h2>
                {typeof why === "string" ? <Prose paragraphs={[why]} /> : why}
              </div>
              <Specimen />
            </div>
            {/* Between items only: the shell's own Separator closes the list. */}
            {index < ITEMS.length - 1 && <Separator />}
          </li>
        ))}
      </ol>

      <Separator className="labs-enter labs-enter-delay-3" />

      <Section
        id="usage"
        title="Usage"
        className="labs-enter labs-enter-delay-3"
      >
        {/* 32px apart, as on the other skill pages' prompt tab. */}
        <div className="flex flex-col gap-8">
          <Prose>
            <p>
              Copy this into your coding agent. It points the agent at the
              skill, which checks every form field in your project against this
              list and only fixes what you say yes to.
            </p>
          </Prose>
          <Steps steps={SKILL_STEPS} />
          <PromptCard
            prompt={prompt}
            skill={skill}
            skillTitle="Autofill review skill"
          />
        </div>
      </Section>
    </>
  )
}
