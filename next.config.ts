import { availableParallelism } from "node:os"
import type { NextConfig } from "next"

/**
 * Preview builds are a static export served as Workers assets. The ordinary
 * `next build` stays a server build, so this flag is the only switch.
 */
const staticExport = process.env.NEXT_STATIC_EXPORT === "1"

/**
 * `*.dev.ts` route files only exist under `next dev`: the step video editor's
 * save endpoint writes into the repo, which a deployed build must never do.
 */
const devOnly = process.env.NODE_ENV === "development"

const nextConfig: NextConfig = {
  pageExtensions: devOnly
    ? ["dev.ts", "tsx", "ts", "jsx", "js"]
    : ["tsx", "ts", "jsx", "js"],
  // The dev preview reaches this server over Tailscale, not localhost.
  allowedDevOrigins: ["*.tail3d6805.ts.net"],
  // Next defaults to one build worker per core minus one, up to the page count.
  // Four is plenty for a site this size and keeps shared machines responsive.
  experimental: {
    cpus: Math.min(4, Math.max(1, availableParallelism() - 1)),
  },
  ...(staticExport
    ? {
        output: "export" as const,
        // The default image optimizer needs a server. Preview assets are files.
        images: { unoptimized: true },
      }
    : {
        // The same as public/_redirects, which serves the static preview.
        async redirects() {
          return [
            ["/voice-input", "/dictation-input"],
            ["/playground/voice-input", "/playground/dictation-input"],
            ["/r/voice-input.json", "/r/dictation-input.json"],
            ["/skills/voice-input/:path*", "/skills/dictation-input/:path*"],
          ]
            .map(([source, destination]) => ({
              source,
              destination,
              permanent: true,
            }))
            .concat({
              // The Empty state page was removed.
              source: "/playground/empty-state",
              destination: "/playground/dictation-input",
              permanent: false,
            })
        },
      }),
}

export default nextConfig
