/**
 * AI fill for the Image Cropper experiment: the crop with its empty parts and
 * a mask go to OpenAI's image edit endpoint, and the filled picture comes
 * back as a PNG. The key stays here, on the server.
 *
 * Every call spends real credits, so the route is safe by default:
 *
 * - Off unless switched on: IMAGE_FILL_ENABLED=1 and OPENAI_API_KEY, or 503.
 * - Same-origin only: the request needs an Origin header naming this host
 *   (or Sec-Fetch-Site: same-origin), or 403.
 * - Rate limited, best effort and per server instance: IMAGE_FILL_PER_HOUR
 *   requests per IP per hour (default 10) and IMAGE_FILL_PER_DAY in all per
 *   day (default 50), or 429.
 *
 * The demo falls back to its stand-in fill on any of those answers.
 *
 * Named `route.server.ts` so only the server build picks it up
 * (next.config.ts adds the "server.ts" page extension there). The static
 * preview export has no server and no route.
 */

/** Sizes the image models accept for edits. */
const SIZES = new Set(["1024x1024", "1536x1024", "1024x1536"])
const MAX_UPLOAD = 8 * 1024 * 1024

const PROMPT = [
  "Outpaint this photograph.",
  "The sharp photo is the original; the blurred areas around it are placeholders.",
  "Replace only the blurred areas with sharp, realistic detail that continues the scene past the photo's edges:",
  "same perspective, horizon, lighting, colour grading, depth of field and grain.",
  "Keep the framing exactly as it is: do not zoom, crop, rotate, shift or re-compose the picture, and keep the original photo where it is.",
  "No borders, frames, vignettes, checkerboards, text, watermarks or new subjects.",
].join(" ")

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

/** A positive whole number from the environment, or the fallback. */
function limit(name: string, fallback: number) {
  const value = Number(process.env[name])
  return Number.isInteger(value) && value > 0 ? value : fallback
}

/** Request times per IP over the last hour, and the day's running total. */
const perIp = new Map<string, number[]>()
let day = { start: 0, count: 0 }

/**
 * Counts one request against the limits, or says how many seconds until
 * there is room again. In memory, so each server instance keeps its own
 * count and a restart clears it: a brake on mistakes and casual abuse, not
 * a billing guarantee.
 */
function take(ip: string, now = Date.now()): number | null {
  const perHour = limit("IMAGE_FILL_PER_HOUR", 10)
  const perDay = limit("IMAGE_FILL_PER_DAY", 50)

  if (now - day.start >= DAY) day = { start: now, count: 0 }
  if (day.count >= perDay) return Math.ceil((day.start + DAY - now) / 1000)

  const recent = (perIp.get(ip) ?? []).filter((t) => now - t < HOUR)
  if (recent.length >= perHour) {
    perIp.set(ip, recent)
    return Math.ceil((recent[0] + HOUR - now) / 1000)
  }

  // Keep the map from growing without bound: drop IPs with nothing recent.
  if (perIp.size > 10_000) {
    for (const [key, times] of perIp) {
      if (times.every((t) => now - t >= HOUR)) perIp.delete(key)
    }
  }

  recent.push(now)
  perIp.set(ip, recent)
  day.count += 1
  return null
}

function clientIp(request: Request) {
  const headers = request.headers
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  )
}

/** Only this site's own pages may call the route. */
function isSameOrigin(request: Request) {
  if (request.headers.get("sec-fetch-site") === "same-origin") return true

  const origin = request.headers.get("origin")
  if (!origin) return false
  try {
    const from = new URL(origin).host
    const hosts = [
      new URL(request.url).host,
      request.headers.get("x-forwarded-host"),
      request.headers.get("host"),
    ]
    return hosts.includes(from)
  } catch {
    return false
  }
}

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY
  if (process.env.IMAGE_FILL_ENABLED !== "1" || !key) {
    return Response.json({ error: "unconfigured" }, { status: 503 })
  }

  if (!isSameOrigin(request)) {
    return Response.json({ error: "forbidden" }, { status: 403 })
  }

  const retryAfter = take(clientIp(request))
  if (retryAfter !== null) {
    return Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    )
  }

  const form = await request.formData().catch(() => null)
  const image = form?.get("image")
  const mask = form?.get("mask")
  const size = String(form?.get("size") ?? "")
  if (
    !(image instanceof Blob) ||
    !(mask instanceof Blob) ||
    !SIZES.has(size) ||
    image.size > MAX_UPLOAD ||
    mask.size > MAX_UPLOAD
  ) {
    return Response.json({ error: "bad_request" }, { status: 400 })
  }

  const body = new FormData()
  body.set("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-2")
  body.set("image", image, "image.png")
  body.set("mask", mask, "mask.png")
  body.set("prompt", PROMPT)
  body.set("size", size)
  body.set("n", "1")
  body.set("quality", process.env.OPENAI_IMAGE_QUALITY || "low")

  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body,
    signal: request.signal,
  }).catch(() => null)

  if (!response?.ok) {
    // Log the status and OpenAI's message, never the key or the request.
    const detail = await response?.text().catch(() => "")
    console.error(
      "image-fill: OpenAI edit failed",
      response?.status,
      detail?.slice(0, 500)
    )
    return Response.json({ error: "failed" }, { status: 502 })
  }

  const json = (await response.json()) as { data?: { b64_json?: string }[] }
  const b64 = json.data?.[0]?.b64_json
  if (!b64) return Response.json({ error: "failed" }, { status: 502 })

  return new Response(Buffer.from(b64, "base64"), {
    headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
  })
}
