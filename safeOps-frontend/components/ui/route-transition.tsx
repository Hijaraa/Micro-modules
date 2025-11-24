"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

export function RouteTransitionOverlay() {
  const pathname = usePathname()
  const lastPath = useRef(pathname)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (lastPath.current !== pathname) {
      setIsVisible(true)
      lastPath.current = pathname
      const timeout = setTimeout(() => setIsVisible(false), 500)
      return () => clearTimeout(timeout)
    }
  }, [pathname])

  if (!isVisible) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[200] flex items-center justify-center bg-background/70 backdrop-blur-sm animate-fade-in">
      <div className="flex flex-col items-center gap-3 text-sm font-medium text-foreground">
        <span className="h-12 w-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
        Navigating...
      </div>
    </div>
  )
}


