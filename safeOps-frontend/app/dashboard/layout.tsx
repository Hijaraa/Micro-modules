"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import {
  FileText,
  PlusCircle,
  BarChart3,
  Upload,
  LogOut,
  LayoutDashboard,
  Users,
  Settings,
  Activity,
  Shield,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useUserRoles } from "@/hooks/useUserRoles"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { 
    isAdmin, 
    canUpload, 
    canCollect, 
    canConfigureWebhooks,
    loading: rolesLoading 
  } = useUserRoles()
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    // Prevent multiple calls
    if (isInitialized) {
      console.log("Dashboard layout - Already initialized, skipping")
      return
    }

    // CRITICAL: Check authentication FIRST - if token exists, NEVER check setup
    const token = localStorage.getItem("token")
    console.log("Dashboard layout - 🔍 Initial check - Token:", token ? `EXISTS (${token.length} chars)` : "NOT FOUND")
    
    if (token && token.trim().length > 0) {
      // TOKEN EXISTS - Skip setup check COMPLETELY
      console.log("Dashboard layout - ✅ Token found, SKIPPING setup check")
      setIsInitialized(true)
      return // CRITICAL: Exit early, do NOT check setup
    }

    // NO TOKEN - check if setup is needed
    console.log("Dashboard layout - ⚠️ No token found, checking setup status")
    setIsInitialized(true)
    
    const checkSetup = async () => {
      try {
        const setupResponse = await fetch("/api/setup/check", {
          cache: "no-store",
          signal: AbortSignal.timeout(3000) // 3 second timeout
        })
        const setupData = await setupResponse.json()
        console.log("Dashboard layout - Setup check result:", setupData)
        
        if (setupResponse.ok && setupData.needsSetup === true) {
          console.log("Dashboard layout - Setup needed, redirecting to /setup")
          setIsInitialized(false)
          router.push("/setup")
          return
        }
      } catch (error) {
        console.error("Dashboard layout - Setup check error:", error)
        // If backend is not available, check if we have a dev token
        const token = localStorage.getItem("token")
        if (token && token.includes("dev-token")) {
          console.log("Dashboard layout - Dev token found, allowing access")
          setIsInitialized(true)
          return
        }
        // No dev token and backend unavailable - redirect to dev setup
        console.log("Dashboard layout - Backend unavailable, redirecting to dev setup")
        setIsInitialized(false)
        router.push("/dev-setup")
        return
      }
      // No setup needed and no token - redirect to auth
      console.log("Dashboard layout - No token and setup complete, redirecting to /auth")
      setIsInitialized(false)
      router.push("/auth")
    }
    checkSetup()
  }, [router]) // Only depend on router, isInitialized is managed internally

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("username")
    router.push("/auth")
  }

  // Build navigation items based on user permissions
  const navItems = [
    {
      title: "Logs",
      href: "/dashboard/logs",
      icon: FileText,
      // Everyone can view logs
    },
    {
      title: "Log Analysis",
      href: "/dashboard/log-analysis",
      icon: Activity,
      // Everyone can run analysis
    },
    {
      title: "Vulnerability Scan",
      href: "/dashboard/vulnerability-scan",
      icon: Shield,
      // Everyone can scan for vulnerabilities
    },
    {
      title: "Parsed Logs",
      href: "/dashboard/parsed-logs",
      icon: FileText,
      // Everyone can view parsed logs
    },
    {
      title: "Secret Detections",
      href: "/dashboard/secret-detections",
      icon: FileText,
      // Everyone can view secret detections
    },
    {
      title: "Statistics",
      href: "/dashboard/logs/stats",
      icon: BarChart3,
      // Everyone can view statistics
    },
    // Collect - Only DEVELOPER and ADMIN
    ...(canCollect ? [
      {
        title: "Collect",
        href: "/dashboard/logs/collect",
        icon: PlusCircle,
      },
    ] : []),
    // Upload - Everyone except VIEWER
    ...(canUpload ? [
      {
        title: "Upload",
        href: "/dashboard/logs/upload",
        icon: Upload,
      },
    ] : []),
    // Webhooks - Only DEVELOPER and ADMIN
    ...(canConfigureWebhooks ? [
      {
        title: "Webhooks",
        href: "/dashboard/webhooks",
        icon: LayoutDashboard,
      },
    ] : []),
    // Admin-only items
    ...(isAdmin ? [
      {
        title: "Account Management",
        href: "/dashboard/admin",
        icon: Users,
      },
    ] : []),
  ]

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-[var(--color-sidebar-border)] bg-[var(--color-sidebar)]/90 backdrop-blur">
        <div className="flex h-full flex-col">
          {/* Logo/Header */}
          <div className="border-b border-[var(--color-sidebar-border)] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-sidebar-foreground)]">SafeOps LogMiner</h1>
                <p className="text-xs text-[var(--color-sidebar-foreground)]/70 mt-1">Log Collection</p>
              </div>
              <div className="flex items-center gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[var(--color-sidebar-primary)] text-[var(--color-sidebar-primary-foreground)]"
                      : "text-[var(--color-sidebar-foreground)]/80 hover:bg-[var(--color-sidebar-accent)] hover:text-[var(--color-sidebar-accent-foreground)]"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.title}
                </Link>
              )
            })}
          </nav>

          {/* User Actions */}
          <div className="border-t border-[var(--color-sidebar-border)] p-4 space-y-2">
            <Link
              href="/dashboard/profile"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-[var(--color-sidebar-foreground)]/80 hover:bg-[var(--color-sidebar-accent)] hover:text-[var(--color-sidebar-accent-foreground)]",
                pathname === "/dashboard/profile" && "bg-[var(--color-sidebar-accent)]"
              )}
            >
              <Settings className="w-4 h-4" />
              My Account
            </Link>
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start text-[var(--color-sidebar-foreground)] hover:text-[var(--color-sidebar-primary-foreground)] hover:bg-[var(--color-sidebar-accent)]/60"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8 bg-background">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  )
}

