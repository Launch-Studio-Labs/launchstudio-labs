"use client"

import type { ReactNode } from "react"

import { CodeBlock } from "@/components/code-block"
import { LabelInsetDemo } from "@/components/demos/label-inset-demo"
import { LabelInsetExamplesDemo } from "@/components/demos/label-inset-examples-demo"
import {
  HandFormula,
  HandFormulaLine,
  HandTerm,
} from "@/components/docs/hand-formula"
import { JumpButton } from "@/components/docs/jump-button"
import { PromptCard } from "@/components/docs/prompt-card"
import { Section } from "@/components/docs/section"
import { Steps } from "@/components/docs/steps"
import { PageIntro } from "@/components/page-header"
import { Prose } from "@/components/prose"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRegistryOrigin } from "@/lib/use-registry-origin"

const INTRO = [
  "Put a label above a rounded card and line the two up on the left, and the label looks like it **sticks out past the card**. The numbers say they are aligned. The eye says they aren't.",
]

const WHY = [
  "A rounded corner only reaches the flat left edge at the very end of its curve. Up where the label sits, the card has already pulled away, so the eye places its edge **about halfway round the corner**. The bigger the radius, the further in that is, and the more a flush label seems to hang over nothing.",
  "So nudge the label in to meet it. The amount grows with the radius:",
]

const GEOMETRY = [
  "Halfway round the corner is the **45° point** of its arc. The arc's centre sits one radius in from the edge, and the 45° point sits `r × cos 45°` back out from the centre. The gap left over is the inset:",
]

const SHORTCUTS = [
  "Nobody divides by √2 in their head. The tip first went round as **radius divided by 3**, which lands at 48.2° on the arc. Dividing by π lands at 47.0°, close enough that it looks like the reason, but it is a coincidence: the corner is about the 45° point, not about circles and π.",
  "All three agree to within a pixel until the radius gets big: at 24px they give 7.0, 7.6 and 8.0px. **Use 0.293 in code**, where the browser does the maths, and a third when you are nudging by hand in a design tool.",
]

const EXAMPLES = [
  "It is the same move wherever a label starts at the edge of something round: a title above a card, a field label above a pill, a section header above a grouped list. Switch between the two and watch the left edge.",
]

/** When the nudge is wrong or not worth it. Each one is a single line. */
const EXCEPTIONS = [
  "**Sharp or tiny corners.** Under about 7px of radius the inset is less than 2px. Nobody can see it, so leave the label flush.",
  "**Labels inside the container.** They follow the container's padding, which already clears the corner.",
  "**Centred labels, and labels beside the container.** There is no shared left edge to correct.",
  "**Labels that belong to a column.** In a form where every label and hint lines up, move the whole column or none of it.",
]

const LINK =
  "font-medium text-foreground underline decoration-foreground/20 underline-offset-2 hover:decoration-foreground/60"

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
 * What the Copy prompt button puts on the clipboard. Short on purpose: the
 * skill carries the workflow (read the styling, plan, wait for the OK, add
 * the utility). The origin is the host the page is served from, so a preview
 * copies a skill URL that exists on that preview.
 */
function buildPrompt(origin: string) {
  return `Add the optical label inset from Launch Studio Labs to my project.

Skill (follow it): ${origin}/skills/label-inset/SKILL.md`
}

const SKILL_STEPS = [
  {
    title: "Reads your project",
    body: "Works out how to add the utility the way your project writes styles, and finds the labels that sit flush above a rounded card, field or group. Changes nothing.",
  },
  {
    title: "Asks for your OK",
    body: "Explains how it will add the utility, then lists the labels it would nudge in a short table, with the radius and the inset for each. Then waits.",
  },
  {
    title: "Does what you confirmed",
    body: "Adds the utility and updates only the labels you picked, then checks one of them lands where the rule says.",
  },
]

const SNIPPETS = {
  css: `/* Set --radius to the container's corner radius.
   A pill's radius is half its height, not 9999px.
   Under about 7px the inset is less than 2px: leave the label flush. */
.label-inset {
  padding-inline-start: calc(var(--radius) * 0.2929);
}`,
  tailwind: `/* globals.css */
@utility label-inset {
  padding-inline-start: calc(var(--radius) * 0.2929);
}

/* component.tsx */
<section className="[--radius:24px]">
  <h3 className="label-inset">Payment method</h3>
  <div className="rounded-(--radius) border p-6" />
</section>`,
}

/**
 * Prose around two demos: why a flush label looks wrong, the explorer that
 * shows where the number comes from, the geometry, the same move on real UI,
 * when to skip it, and the utility to copy. The demos live in
 * `components/demos` and are shared with the playground.
 */
export function LabelInsetShowcase({ skill }: { skill: string }) {
  const prompt = buildPrompt(useRegistryOrigin())

  return (
    <>
      <PageIntro
        href="/label-inset"
        action={<JumpButton href="#installation">Get the prompt</JumpButton>}
      >
        <Prose paragraphs={INTRO} />
      </PageIntro>

      <div className="labs-enter labs-enter-delay-2 flex flex-col gap-6">
        <Prose paragraphs={WHY} />
        <HandFormula className="px-2 [word-spacing:4px]">
          <HandFormulaLine>
            <HandTerm term="inset">inset</HandTerm> ≈{" "}
            <HandTerm term="radius">radius</HandTerm> × 0.293
          </HandFormulaLine>
        </HandFormula>
      </div>

      <LabelInsetDemo className="labs-enter labs-enter-delay-3" />

      <Separator className="labs-enter labs-enter-delay-3" />

      <Section
        id="geometry"
        title="Where 0.293 comes from"
        className="labs-enter labs-enter-delay-3"
      >
        <Prose paragraphs={GEOMETRY} />
        <HandFormula className="px-2 [word-spacing:4px]">
          <HandFormulaLine>
            <HandTerm term="inset">inset</HandTerm> ={" "}
            <HandTerm term="radius">r</HandTerm> −{" "}
            <HandTerm term="radius">r</HandTerm> × cos 45°
          </HandFormulaLine>
          <HandFormulaLine>
            {"        "}= <HandTerm term="radius">r</HandTerm> × (1 − 1/√2)
          </HandFormulaLine>
          <HandFormulaLine>
            {"        "}≈ <HandTerm term="radius">r</HandTerm> × 0.293
          </HandFormulaLine>
        </HandFormula>
        <Prose paragraphs={SHORTCUTS} />
      </Section>

      <Section
        id="examples"
        title="Examples"
        className="labs-enter labs-enter-delay-3"
      >
        <Prose paragraphs={EXAMPLES} />
        <LabelInsetExamplesDemo />
      </Section>

      <Section
        id="exceptions"
        title="When to leave it flush"
        className="labs-enter labs-enter-delay-3"
      >
        <Prose paragraphs={EXCEPTIONS} />
      </Section>

      <Separator className="labs-enter labs-enter-delay-3" />

      <Section
        id="installation"
        title="Installation"
        className="labs-enter labs-enter-delay-3"
      >
        {/* The skill first: the agent works out how the project styles and
            adds the utility there. The other two tabs are for doing it by
            hand. */}
        <Tabs defaultValue="skill" className="gap-6">
          <TabsList>
            <TabsTrigger value="skill">Skill</TabsTrigger>
            <TabsTrigger value="css">CSS</TabsTrigger>
            <TabsTrigger value="tailwind">Tailwind</TabsTrigger>
          </TabsList>
          <TabsContent value="skill" className="flex flex-col gap-8">
            <Prose>
              <p>
                Copy this into your coding agent. It points the agent at the
                skill, which recognises how your project writes styles and adds
                the rule the same way.
              </p>
            </Prose>
            <Steps steps={SKILL_STEPS} />
            <PromptCard
              prompt={prompt}
              skill={skill}
              skillTitle="Optical label inset skill"
            />
          </TabsContent>
          {Object.entries(SNIPPETS).map(([value, code]) => (
            <TabsContent key={value} value={value}>
              <CodeBlock code={code} language="css" />
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section title="Credit" className="labs-enter labs-enter-delay-3">
        <Prose>
          <p>
            The tip is <strong>Alex Abraham</strong>&apos;s:{" "}
            <ExternalLink href="https://x.com/alexabraham/status/2138323311671337395">
              nudge the label in by the corner radius divided by 3
            </ExternalLink>
            . <strong>@patcapulong</strong> pointed out that{" "}
            <ExternalLink href="https://x.com/patcapulong/status/2138747039399981512">
              the exact 45° point is r(1 − 1/√2)
            </ExternalLink>
            , and <strong>Justin Perea</strong> made{" "}
            <ExternalLink href="https://x.com/JustinPerea/status/2138750102827421797">
              the animated explainer
            </ExternalLink>{" "}
            that the explorer on this page is rebuilt from, comparing the three
            at 45°, 47° and 48°.
          </p>
        </Prose>
      </Section>
    </>
  )
}
