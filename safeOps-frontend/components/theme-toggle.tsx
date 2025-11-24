"use client"

import { useEffect, useState } from "react"
import { Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export function ThemeToggle() {
  const { resolvedTheme, theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = (resolvedTheme ?? theme) === "dark"

  const handleToggle = () => {
    setTheme(isDark ? "light" : "dark")
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className="relative rounded-full border border-border bg-transparent text-foreground hover:bg-muted"
      aria-label="Toggle theme"
    >
      {mounted ? (
        <>
          <Sun className={`h-4 w-4 transition-all ${isDark ? "scale-0 opacity-0" : "scale-100 opacity-100"}`} />
          <Moon className={`absolute h-4 w-4 transition-all ${isDark ? "scale-100 opacity-100" : "scale-0 opacity-0"}`} />
        </>
      ) : (
        <Sun className="h-4 w-4" />
      )}
    </Button>
  )
}

