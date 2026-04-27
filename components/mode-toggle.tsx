"use client"

import * as React from "react"
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler"

export function ModeToggle() {
  return (
    <div className="flex items-center justify-center">
      <AnimatedThemeToggler 
        variant="circle" 
        className="flex items-center justify-center h-9 w-9 rounded-full border border-border bg-background hover:bg-muted transition-all shadow-sm"
      />
    </div>
  )
}
