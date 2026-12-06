import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ExperimentalBadge } from "@/components/experiments/experimental-badge"
import {
  experiments,
  getExperiment,
} from "@/components/experiments/registry"

export function generateStaticParams() {
  return experiments.map((experiment) => ({ id: experiment.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const experiment = getExperiment(id)
  return {
    title: `${experiment?.title ?? "Experiment"} · Experiments · Playground · Launch Studio Labs`,
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const experiment = getExperiment(id)

  if (!experiment) {
    notFound()
  }

  const Experiment = experiment.component

  return (
    <div className="flex w-content max-w-full flex-col items-start gap-6">
      <ExperimentalBadge />
      <Experiment />
    </div>
  )
}
