import type { Metadata } from "next"
import { Caveat, Geist, Geist_Mono, Lora } from "next/font/google"

import "./globals.css"
import { pageTitle } from "@/app/(docs)/pages"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const fontSans = Geist({ subsets: ["latin"], variable: "--font-sans-family" })

const fontSerif = Lora({
  subsets: ["latin"],
  // Italic for the step video's captions (components/step-video).
  style: ["normal", "italic"],
  variable: "--font-serif-family",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

/** Handwriting, for formulas written out as if on a whiteboard. */
const fontHand = Caveat({ subsets: ["latin"], variable: "--font-hand-family" })

export const metadata: Metadata = {
  // The site's own name and pitch. Every page overrides both with its own,
  // built from the title it carries in the page list.
  title: pageTitle("Labs"),
  description: "Carefully made interface pieces for ambitious products.",
  metadataBase: new URL("https://labs.launchstudio.space"),
  openGraph: {
    title: pageTitle("Labs"),
    description: "Carefully made interface pieces for ambitious products.",
    url: "/",
    siteName: "Launch Studio Labs",
    type: "website",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      // Page entrance animations only play in production builds. In dev the
      // page renders in its final state, so design-tool snapshots never
      // catch it mid-fade.
      data-enter-animations={
        process.env.NODE_ENV === "production" ? "on" : "off"
      }
      className={cn(
        "font-sans antialiased",
        fontSans.variable,
        fontSerif.variable,
        fontMono.variable,
        fontHand.variable
      )}
    >
      <body>
        {/*
          Dark mode is off at the root, not removed: the .dark block in
          globals.css and the provider below are intact. Drop forcedTheme to
          turn it back on.
        */}
        <ThemeProvider forcedTheme="light" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
