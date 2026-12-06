import type { ComponentType } from "react"

import { ImageCropperDemo } from "@/components/experiments/image-cropper/demo"

export type Experiment = {
  /** Also the URL segment: /playground/experiments/<id>. */
  id: string
  /** Shown in the playground sidebar and on the experiments index. */
  title: string
  /** One line for the index: what is being tried. */
  description: string
  /** When it was added, as YYYY-MM-DD. */
  added: string
  /** "active" while someone is trying things; "parked" once it is left alone. */
  status: "active" | "parked"
  component: ComponentType<{ className?: string }>
}

/**
 * Components we are trying out and will probably never ship. Each lives in
 * its own folder, components/experiments/<id>/, and is listed here; that is
 * all it takes to give it a playground route and an entry on the index.
 *
 * Experiments stay out of everything the site publishes: no docs page, no
 * entry in app/(docs)/pages.ts, no registry item, no skill. The playground
 * that shows them is unlisted and noindex.
 */
export const experiments: Experiment[] = [
  {
    id: "image-cropper",
    title: "Image Cropper",
    description:
      "Crop, straighten, turn and flip a photo without empty corners, with an optional AI fill past its edges.",
    added: "2026-11-25",
    status: "active",
    component: ImageCropperDemo,
  },
]

export function getExperiment(id: string) {
  return experiments.find((experiment) => experiment.id === id)
}
