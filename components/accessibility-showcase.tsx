"use client"

import type { ComponentType } from "react"

import {
  ColorSpecimen,
  ContrastSpecimen,
  ElementSpecimen,
  ExampleBox,
  FocusSpecimen,
  MotionSpecimen,
  NamesSpecimen,
  StructureSpecimen,
  TargetSpecimen,
  ZoomSpecimen,
} from "@/components/demos/accessibility-demo"
import { JumpButton } from "@/components/docs/jump-button"
import { PromptCard } from "@/components/docs/prompt-card"
import { Section } from "@/components/docs/section"
import { Steps } from "@/components/docs/steps"
import { PageIntro } from "@/components/page-header"
import { Prose } from "@/components/prose"
import { Separator } from "@/components/ui/separator"
import { useRegistryOrigin } from "@/lib/use-registry-origin"

const INTRO = [
  "Most accessibility problems come down to the same handful of things. Get these nine right and **your site already works for a lot more people**.",
]

/**
 * The whole page: a name, a few plain sentences of why, and a specimen. Kept
 * short on purpose, and written the way you would say it out loud. It is a list to check against, not an
 * explanation of accessibility.
 */
const ITEMS: {
  title: string
  why: string
  specimen: ComponentType<{ className?: string }>
  /** Draws its own box, with a switch under it. */
  boxed?: boolean
}[] = [
  {
    title: "Contrast",
    why: "Light grey text on a white background looks clean, but a lot of people simply can't read it. Aim for **4.5:1** on normal text and **3:1** on large text.",
    specimen: ContrastSpecimen,
  },
  {
    title: "Focus ring",
    why: "If you're on a keyboard, the focus ring is the only thing telling you where you are. So if you turn off the default with `outline: none`, put your own ring in its place.",
    specimen: FocusSpecimen,
  },
  {
    title: "Tap targets",
    why: "Small buttons are easy to miss, especially with a finger. Keep the clickable area at **24px** or more everywhere, and **44px** on touch screens. The icon itself can stay small.",
    specimen: TargetSpecimen,
  },
  {
    title: "Reduced motion",
    why: "Big sliding and zooming animations make some people feel sick, which is why they turn on reduced motion. When `prefers-reduced-motion` is set, swap the movement for a simple fade.",
    specimen: MotionSpecimen,
    boxed: true,
  },
  {
    title: "Real buttons and links",
    why: "A div with a click handler only works with a mouse. Use a real `<button>` or `<a>` and you get keyboard and screen reader support without doing anything.",
    specimen: ElementSpecimen,
  },
  {
    title: "Names",
    why: 'A screen reader can\'t see your icons or images, so it reads out the name you gave them. Add a label to icon-only buttons and alt text to images. If an image is only decoration, give it `alt=""` so it gets skipped.',
    specimen: NamesSpecimen,
  },
  {
    title: "Color, not alone",
    why: "Color is fine, it just can't be the only thing doing the talking. Red and green are the pair colorblind people most often can't tell apart, so back them up with an icon or a word. A tooltip doesn't count: there's no hover on a keyboard or a phone.",
    specimen: ColorSpecimen,
    boxed: true,
  },
  {
    title: "Zoom",
    why: "Plenty of people zoom in to read. At **200%** your text should still all be there, so let boxes grow with their text instead of cutting it off.",
    specimen: ZoomSpecimen,
  },
  {
    title: "Screen reader structure",
    why: "People using a screen reader jump around a page by its landmarks and headings, so use real ones and keep them in order. Add `aria-live` to anything that updates on its own, and visually hidden text where the meaning is only in the picture.",
    specimen: StructureSpecimen,
    boxed: true,
  },
]

/**
 * What the Copy prompt button puts on the clipboard. Short on purpose: the
 * skill carries the workflow (scan, report, wait, fix). The origin is the host
 * the page is served from, so a preview copies a skill URL that exists there.
 */
function buildPrompt(origin: string) {
  return `Review my project against the accessibility basics from Launch Studio Labs.

Skill (follow it): ${origin}/skills/accessibility-review/SKILL.md`
}

const SKILL_STEPS = [
  {
    title: "Scans your project",
    body: "Goes through your colors, styles and markup looking for the nine things above. It doesn't change anything yet.",
  },
  {
    title: "Asks for your OK",
    body: "Shows you what it found in a short table, sorted by how much each one matters, with a fix for each. Then it waits for you.",
  },
  {
    title: "Fixes what you approved",
    body: "Fixes only the ones you picked, using the styles your project already has, then checks everything again.",
  },
]

/**
 * The checklist, then the skill that runs it on a project. No hand-copy CSS:
 * the skill carries the fallback patterns. The specimens live
 * in `components/demos` and are shared with the playground.
 */
export function AccessibilityShowcase({ skill }: { skill: string }) {
  const prompt = buildPrompt(useRegistryOrigin())

  return (
    <>
      <PageIntro
        href="/accessibility"
        action={<JumpButton href="#usage">Get the prompt</JumpButton>}
      >
        <Prose paragraphs={INTRO} />
      </PageIntro>

      {/* Each item is a heading, so a screen reader can jump between them.
          They stay out of "On This Page": nine short rows need no index. */}
      <ol
        data-toc-ignore
        aria-label="The nine things"
        className="labs-enter labs-enter-delay-3 flex flex-col gap-10"
      >
        {ITEMS.map(({ title, why, specimen: Specimen, boxed }, index) => (
          <li key={title} className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm leading-5 font-medium tracking-tight">
                  {title}
                </h2>
                <Prose paragraphs={[why]} />
              </div>
              {boxed ? (
                <Specimen />
              ) : (
                <ExampleBox>
                  <Specimen />
                </ExampleBox>
              )}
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
              skill, which checks your project against this list and only fixes
              what you say yes to.
            </p>
          </Prose>
          <Steps steps={SKILL_STEPS} />
          <PromptCard
            prompt={prompt}
            skill={skill}
            skillTitle="Accessibility review skill"
          />
        </div>
      </Section>
    </>
  )
}
