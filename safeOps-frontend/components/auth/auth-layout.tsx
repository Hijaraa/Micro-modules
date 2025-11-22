"use client"

import type { ReactNode } from "react"
import { Shield } from "lucide-react"

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-950 border-r border-blue-900/30">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Shield className="w-8 h-8 text-blue-400" strokeWidth={1.5} />
            </div>
            <h1 className="text-3xl font-bold text-white">SafeOps</h1>
          </div>
          <p className="text-blue-300/80 text-sm">LogMiner</p>
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-2xl font-light text-white mb-2">Secure Your CI/CD Pipeline</p>
            <p className="text-blue-200/60 text-sm leading-relaxed">
              Advanced log analysis and security monitoring for your entire DevOps infrastructure. Real-time threat
              detection and comprehensive audit trails.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-1 h-1 rounded-full bg-emerald-400 mt-2" />
              <p className="text-blue-100/70 text-sm">End-to-end encrypted log storage</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-1 h-1 rounded-full bg-emerald-400 mt-2" />
              <p className="text-blue-100/70 text-sm">Real-time threat detection & alerts</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-1 h-1 rounded-full bg-emerald-400 mt-2" />
              <p className="text-blue-100/70 text-sm">Compliance-ready audit trails</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-blue-300/40">© 2025 SafeOps. All rights reserved.</p>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Shield className="w-6 h-6 text-blue-400" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">SafeOps</h1>
              <p className="text-blue-300/60 text-xs">LogMiner</p>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}
