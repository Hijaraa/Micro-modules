"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

/**
 * Redirects to /setup when the backend indicates the system needs initial setup
 * (no admin user exists). This guarantees the first-run admin page shows up
 * even if the user navigates directly to /register or /auth.
 */
export function SetupGuard() {
  const pathname = usePathname()

  useEffect(() => {
    // Don't redirect while already on setup pages
    if (pathname.startsWith("/setup")) return

    const checkSetup = async () => {
      try {
        const response = await fetch("/api/setup/check", { cache: "no-store" })
        const data = await response.json()

        if (data?.needsSetup === true) {
          // Clear any stale auth state (browser token from a previous DB)
          localStorage.removeItem("token")
          localStorage.removeItem("username")
          localStorage.removeItem("rememberMe")

          window.location.href = "/setup"
        }
      } catch {
        // If backend is unreachable we don't force redirect here
        // (landing page handles the safe default)
      }
    }

    checkSetup()
  }, [pathname])

  return null
}



