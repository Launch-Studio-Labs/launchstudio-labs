"use client"

import { useState, type CSSProperties, type ReactNode } from "react"
import { usePathname } from "next/navigation"

import { DemoFrameProvider } from "@/components/demos/demo-frame"
import { getDemo } from "@/components/demos/registry"
import { PlaygroundSidebar } from "@/components/playground-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

/**
 * A demo on a bare canvas, for screenshots and screen recordings: the
 * component is centred with nothing around it — no header, no title, no
 * caption — so a capture of the canvas holds the component and the background
 * and nothing else. ⌘B (Ctrl+B) hides the sidebar too when even that is one
 * thing too many in frame.
 *
 * The frame demos draw around themselves is switched from here, and the state
 * lives in the layout, so it holds while you move between demos.
 */
export function PlaygroundShell({ children }: { children: ReactNode }) {
  const [framed, setFramed] = useState(true)
  const demo = getDemo(usePathname().split("/").pop() ?? "")

  return (
    <SidebarProvider
      className="h-svh min-h-0 overflow-hidden"
      style={
        {
          "--sidebar-width": "200px",
          "--sidebar-width-icon": "200px",
        } as CSSProperties
      }
    >
      <PlaygroundSidebar framed={framed} onFramedChange={setFramed} />
      <SidebarInset className="h-svh min-h-0 overflow-y-auto">
        <SidebarTrigger className="absolute top-6 left-5 z-10 size-10 md:hidden" />
        {/* The canvas shows no title, so a capture holds only the demo. A
            screen reader still needs one: the page's name, visually hidden.
            PageHeader is for docs pages, hence the exception. */}
        {/* eslint-disable-next-line no-restricted-syntax */}
        <h1 className="sr-only">{demo ? demo.title : "Playground"}</h1>
        {/*
          Held at the top, not centred. A centred demo moves half of every
          height change, so the controls above the box would drift the moment
          the text under them rewrapped. The offset is a constant: it reads as
          centred for the demos on the canvas, and it never moves.
        */}
        <div className="flex min-h-full w-full items-start justify-center px-5 pt-[30svh] pb-12 sm:px-8 lg:px-12">
          <DemoFrameProvider framed={framed}>{children}</DemoFrameProvider>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
