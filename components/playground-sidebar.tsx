"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { demos } from "@/components/demos/registry"
import { experiments } from "@/components/experiments/registry"
import { Switch } from "@/components/ui/switch"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

/**
 * The only chrome the playground has: a list of demos, the experiments under
 * one small label, and one switch at the foot for the frame demos draw around
 * themselves. No header, no titles — anything up here would end up in a
 * screen capture of the canvas beside it.
 */
export function PlaygroundSidebar({
  framed,
  onFramedChange,
}: {
  framed: boolean
  onFramedChange: (framed: boolean) => void
}) {
  const pathname = usePathname()

  return (
    <Sidebar className="group-data-[side=left]:border-r-0 group-data-[side=right]:border-l-0">
      <SidebarContent>
        <SidebarGroup className="px-4 pt-8">
          <SidebarGroupContent>
            <SidebarMenu>
              {demos.map((demo) => (
                <PlaygroundLink
                  key={demo.id}
                  href={`/playground/${demo.id}`}
                  title={demo.title}
                  isActive={pathname === `/playground/${demo.id}`}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/*
          Experiments sit apart from the demos: things we are trying and will
          probably never ship. The label opens their index.
        */}
        <SidebarGroup className="px-4">
          <SidebarGroupLabel
            className="px-2 hover:text-foreground"
            render={<Link href="/playground/experiments" />}
          >
            Experiments
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {experiments.map((experiment) => {
                const href = `/playground/experiments/${experiment.id}`
                return (
                  <PlaygroundLink
                    key={experiment.id}
                    href={href}
                    title={experiment.title}
                    isActive={pathname === href}
                  />
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-6 pb-8">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
          <Switch size="sm" checked={framed} onCheckedChange={onFramedChange} />
          Frame
        </label>
      </SidebarFooter>
    </Sidebar>
  )
}

function PlaygroundLink({
  href,
  title,
  isActive,
}: {
  href: string
  title: string
  isActive: boolean
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        className="h-8 rounded-none px-2 hover:bg-transparent active:bg-transparent data-active:bg-transparent"
        render={<Link href={href} />}
      >
        <span
          className={cn(
            isActive &&
              "bg-gradient-to-r from-neutral-950 to-neutral-600 bg-clip-text font-medium text-transparent"
          )}
        >
          {title}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
