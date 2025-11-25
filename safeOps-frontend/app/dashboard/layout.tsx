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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [userRoles, setUserRoles] = useState<string[]>([])

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/auth")
      return
    }

    // Fetch user roles
    const fetchUserRoles = async () => {
      try {
        const response = await fetch("/api/auth/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })
        if (response.ok) {
          const data = await response.json()
          setUserRoles(data.user?.roles || [])
        }
      } catch (error) {
        console.error("Failed to fetch user roles:", error)
      }
    }

    fetchUserRoles()
  }, [router])

  const isAdmin = userRoles.includes("ADMIN")

  const handleLogout = () => {
    localStorage.removeItem("token")
    router.push("/auth")
  }

  const navItems = [
    {
      title: "Logs",
      href: "/dashboard/logs",
      icon: FileText,
    },
    {
      title: "Collect",
      href: "/dashboard/logs/collect",
      icon: PlusCircle,
    },
    {
      title: "Statistics",
      href: "/dashboard/logs/stats",
      icon: BarChart3,
    },
    {
      title: "Upload",
      href: "/dashboard/logs/upload",
      icon: Upload,
    },
    {
      title: "Webhooks",
      href: "/dashboard/webhooks",
      icon: LayoutDashboard,
    },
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

