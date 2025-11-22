"use client"

import { useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  BarChart3,
  Upload,
  LogOut,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/auth")
    }
  }, [router])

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
  ]

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-blue-900/30 bg-slate-900/50 backdrop-blur">
        <div className="flex h-full flex-col">
          {/* Logo/Header */}
          <div className="border-b border-blue-900/30 p-6">
            <h1 className="text-xl font-bold text-white">SafeOps LogMiner</h1>
            <p className="text-xs text-slate-400 mt-1">Log Collection</p>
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
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.title}
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="border-t border-blue-900/30 p-4">
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800/50"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  )
}

