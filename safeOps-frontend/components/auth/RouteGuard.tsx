"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useUserRoles } from "@/hooks/useUserRoles"

interface RouteGuardProps {
  children: React.ReactNode
  requireAdmin?: boolean
  requireDeveloper?: boolean
  requireUpload?: boolean
  requireCollect?: boolean
  requireWebhooks?: boolean
  blockViewer?: boolean
}

/**
 * RouteGuard component to protect routes based on user roles
 * 
 * Usage:
 * - requireAdmin: Only ADMIN can access
 * - requireDeveloper: Only DEVELOPER or ADMIN can access
 * - requireUpload: Everyone except VIEWER can access
 * - requireCollect: Only DEVELOPER or ADMIN can access
 * - requireWebhooks: Only DEVELOPER or ADMIN can access
 * - blockViewer: VIEWER cannot access (redirects to dashboard)
 */
export function RouteGuard({
  children,
  requireAdmin = false,
  requireDeveloper = false,
  requireUpload = false,
  requireCollect = false,
  requireWebhooks = false,
  blockViewer = false,
}: RouteGuardProps) {
  const router = useRouter()
  const {
    isAdmin,
    isDeveloper,
    isViewer,
    canUpload,
    canCollect,
    canConfigureWebhooks,
    loading,
  } = useUserRoles()

  useEffect(() => {
    if (loading) return // Wait for roles to load

    // Block VIEWER if specified
    if (blockViewer && isViewer) {
      router.push("/dashboard/logs")
      return
    }

    // Require ADMIN
    if (requireAdmin && !isAdmin) {
      router.push("/dashboard/logs")
      return
    }

    // Require DEVELOPER or ADMIN
    if (requireDeveloper && !isDeveloper && !isAdmin) {
      router.push("/dashboard/logs")
      return
    }

    // Require upload permission (not VIEWER)
    if (requireUpload && !canUpload) {
      router.push("/dashboard/logs")
      return
    }

    // Require collect permission (DEVELOPER or ADMIN)
    if (requireCollect && !canCollect) {
      router.push("/dashboard/logs")
      return
    }

    // Require webhooks permission (DEVELOPER or ADMIN)
    if (requireWebhooks && !canConfigureWebhooks) {
      router.push("/dashboard/logs")
      return
    }
  }, [
    loading,
    isAdmin,
    isDeveloper,
    isViewer,
    canUpload,
    canCollect,
    canConfigureWebhooks,
    requireAdmin,
    requireDeveloper,
    requireUpload,
    requireCollect,
    requireWebhooks,
    blockViewer,
    router,
  ])

  // Show loading state while checking permissions
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Check all conditions
  if (blockViewer && isViewer) {
    return null // Will redirect
  }

  if (requireAdmin && !isAdmin) {
    return null // Will redirect
  }

  if (requireDeveloper && !isDeveloper && !isAdmin) {
    return null // Will redirect
  }

  if (requireUpload && !canUpload) {
    return null // Will redirect
  }

  if (requireCollect && !canCollect) {
    return null // Will redirect
  }

  if (requireWebhooks && !canConfigureWebhooks) {
    return null // Will redirect
  }

  return <>{children}</>
}



