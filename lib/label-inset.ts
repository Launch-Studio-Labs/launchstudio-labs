/**
 * The optical inset for a label that sits above a rounded container.
 *
 * A corner of radius r leaves the container's left edge at the 45° point of
 * its arc: r − r·cos 45° in from the flat side. A label set flush with the
 * flat side hangs out past where the corner visibly starts, so it is nudged
 * in by that much.
 */

/** 1 − 1/√2: how far in the 45° point sits, as a share of the radius. */
export const LABEL_INSET_FACTOR = 1 - Math.SQRT1_2

/** Under this the nudge can't be seen, so the label stays flush. */
export const LABEL_INSET_MINIMUM = 2

export const LABEL_INSET_METHODS = {
  flush: { name: "Flush", formula: "0", factor: 0 },
  exact: {
    name: "45° point",
    formula: "r × 0.293",
    factor: LABEL_INSET_FACTOR,
  },
} as const

export type LabelInsetMethod = keyof typeof LABEL_INSET_METHODS

/** The inset in px for a corner radius, by the exact rule unless told otherwise. */
export function labelInset(radius: number, method: LabelInsetMethod = "exact") {
  return Math.max(0, radius) * LABEL_INSET_METHODS[method].factor
}

/**
 * How far down the arc sits at `x` px in from the edge, for a corner of
 * radius `radius`: the y of the point a vertical guide at x lands on.
 */
export function arcDepth(radius: number, x: number) {
  if (x >= radius) return 0
  const fromCentre = radius - Math.max(0, x)
  return radius - Math.sqrt(radius * radius - fromCentre * fromCentre)
}
