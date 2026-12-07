/** The pencil line's box height, and how long each of its waves is. */
export const WAVY_HEIGHT = 6
const WAVE = 18

/** A fixed stand-in for randomness: the same 0..1 for the same n, always. */
function noise(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

/**
 * One wavy pencil line `width` px long, as SVG path data. Its waves are
 * uneven on purpose (a fixed pattern, not random, so server and client
 * agree). Used under the nav's current page and above the footer.
 *
 * `loose` is for a long line seen whole: short stretches of the even line
 * look hand-drawn, but across a full column its rhythm shows. Loose waves
 * vary in length and height, the line drifts off its centre, and now and
 * then two bumps go the same way.
 */
export function wavyPath(width: number, { loose = false } = {}) {
  const mid = WAVY_HEIGHT / 2
  if (!loose) {
    let d = `M0 ${mid}`
    for (let x = 0, n = 0; x < width; x += WAVE, n++) {
      const end = Math.min(x + WAVE, width)
      const lift = (n % 2 ? 1 : -1) * (0.9 + 0.7 * Math.abs(Math.sin(n * 2.4)))
      d += ` Q${(x + end) / 2} ${mid + lift} ${end} ${mid}`
    }
    return d
  }

  const round = (value: number) => Math.round(value * 100) / 100
  let y = mid
  let side = -1
  let d = `M0 ${mid}`
  for (let x = 0, n = 0; x < width; n++) {
    // 10 to 34px a wave. The control point lifts 1 to 3.2px, which draws
    // a bump about half that high.
    const end = Math.min(x + 10 + noise(n) * 24, width)
    const lift = 1 + noise(n + 100) * 2.2
    // Mostly alternate; about one time in five, bump the same way again.
    if (noise(n + 200) > 0.2) side = -side
    // Where the wave lands drifts up to 0.8px either side of centre.
    const nextY = mid + (noise(n + 300) - 0.5) * 1.6
    // The peak sits off the wave's middle, as a hand would leave it.
    const peak = x + (end - x) * (0.35 + noise(n + 400) * 0.3)
    d += ` Q${round(peak)} ${round((y + nextY) / 2 + side * lift)} ${round(end)} ${round(nextY)}`
    x = end
    y = nextY
  }
  return d
}
