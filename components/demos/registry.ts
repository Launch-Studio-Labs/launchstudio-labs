import type { ComponentType } from "react"

import { AccessibilityDemo } from "@/components/demos/accessibility-demo"
import { AutofillDemo } from "@/components/demos/autofill-demo"
import { BodyCopyDemo } from "@/components/demos/body-copy-demo"
import { ConcentricRadiiDemo } from "@/components/demos/concentric-radii-demo"
import { LabelInsetDemo } from "@/components/demos/label-inset-demo"
import { LabelInsetExamplesDemo } from "@/components/demos/label-inset-examples-demo"
import { MeasureDemo } from "@/components/demos/measure-demo"
import { DictationInputDemo } from "@/components/demos/dictation-input-demo"

export type Demo = {
  /** Also the playground's URL segment: /playground/<id>. */
  id: string
  /** Shown in the playground sidebar, and nowhere else. */
  title: string
  component: ComponentType<{ className?: string }>
}

/**
 * Every interactive piece in the labs, in one list. The docs pages import the
 * same components directly, so a demo is written once and the playground picks
 * it up by being added here — there is no second copy to keep in step.
 */
export const demos: Demo[] = [
  {
    id: "dictation-input",
    title: "Dictation Input",
    component: DictationInputDemo,
  },
  {
    id: "width-and-leading",
    title: "Width & leading",
    component: MeasureDemo,
  },
  {
    id: "body-copy-card",
    title: "Body copy card",
    component: BodyCopyDemo,
  },
  {
    id: "concentric-radii",
    title: "Concentric radii",
    component: ConcentricRadiiDemo,
  },
  {
    id: "label-inset",
    title: "Label inset",
    component: LabelInsetDemo,
  },
  {
    id: "label-inset-examples",
    title: "Label inset examples",
    component: LabelInsetExamplesDemo,
  },
  {
    id: "accessibility",
    title: "Accessibility",
    component: AccessibilityDemo,
  },
  {
    id: "autofill",
    title: "Autofill",
    component: AutofillDemo,
  },
]

export function getDemo(id: string) {
  return demos.find((demo) => demo.id === id)
}
