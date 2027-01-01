/**
 * The optical inset for a label that sits above a rounded container.
 *
 * A corner of radius r leaves the container's left edge at the 45° point of
 * its arc: r − r·cos 45° in from the flat side. A label set flush with the
 * flat side hangs out past where the corner visibly starts, so it is nudged
 * in by that much. r / π and r / 3 are the same idea, rounded for mental
 * maths: they meet the arc a couple of degrees further round.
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
  pi: { name: "÷ π", formula: "r / π", factor: 1 / Math.PI },
  third: { name: "÷ 3", formula: "r / 3", factor: 1 / 3 },
} as const

export type LabelInsetMethod = keyof typeof LABEL_INSET_METHODS

/** The inset in px for a corner radius, by the exact rule unless told otherwise. */
export function labelInset(radius: number, method: LabelInsetMethod = "exact") {
  return Math.max(0, radius) * LABEL_INSET_METHODS[method].factor
}

/**
 * Where a vertical line `factor × r` in from the edge meets the corner arc,
 * as an angle round the arc in degrees: 0 at the flat side, 90 at the top.
 * 45.0 for the exact rule, 47.0 for r / π, 48.2 for r / 3.
 */
export function labelInsetAngle(factor: number) {
  return (Math.acos(1 - factor) * 180) / Math.PI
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
