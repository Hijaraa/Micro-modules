"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

export interface UserRoles {
  roles: string[]
  isAdmin: boolean
  isDeveloper: boolean
  isViewer: boolean
  isUser: boolean
  canUpload: boolean
  canCollect: boolean
  canDelete: boolean
  canManageUsers: boolean
  canConfigureWebhooks: boolean
  canModifySettings: boolean
}

/**
 * Hook to get current user roles and permissions
 * 
 * Permissions by role:
 * - VIEWER: Read-only (view logs, stats only)
 * - USER: View + Upload logs (no collect, no webhooks, no delete)
 * - DEVELOPER: USER permissions + Collect logs + Webhooks + Delete logs
 * - ADMIN: Full access (all permissions + user management)
 */
export function useUserRoles(): UserRoles & { loading: boolean } {
  const router = useRouter()
  const [roles, setRoles] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          setRoles([])
          setLoading(false)
          return
        }

        const response = await fetch("/api/auth/me", {
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        })

        if (response.ok) {
          const data = await response.json()
          setRoles(data.user?.roles || [])
        } else if (response.status === 401 || response.status === 403) {
          // Token invalid - clear and redirect
          localStorage.removeItem("token")
          router.push("/auth")
        }
      } catch (error) {
        console.error("Failed to fetch user roles:", error)
        setRoles([])
      } finally {
        setLoading(false)
      }
    }

    fetchRoles()
  }, [router])

  const isAdmin = roles.includes("ADMIN")
  const isDeveloper = roles.includes("DEVELOPER")
  const isViewer = roles.includes("VIEWER")
  const isUser = roles.includes("USER") && !isViewer && !isDeveloper && !isAdmin

  // Permission checks
  const canUpload = !isViewer // VIEWER cannot upload
  const canCollect = isDeveloper || isAdmin // Only DEVELOPER and ADMIN can collect
  const canDelete = isDeveloper || isAdmin // Only DEVELOPER and ADMIN can delete
  const canManageUsers = isAdmin // Only ADMIN can manage users
  const canConfigureWebhooks = isDeveloper || isAdmin // Only DEVELOPER and ADMIN can configure webhooks
  const canModifySettings = !isViewer // VIEWER cannot modify any settings

  return {
    roles,
    isAdmin,
    isDeveloper,
    isViewer,
    isUser,
    canUpload,
    canCollect,
    canDelete,
    canManageUsers,
    canConfigureWebhooks,
    canModifySettings,
    loading,
  }
}



