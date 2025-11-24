"use client"

import type { ReactNode } from "react"
import { Shield, Activity, GitBranch, Server, Lock, Github, Gitlab } from "lucide-react"

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex relative overflow-hidden">
      {/* Animated background gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.15),_transparent_55%)] dark:bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.25),_transparent_55%)] pointer-events-none" />
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-transparent via-primary/30 to-transparent blur-xl" />

      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative border-r border-border/60 bg-gradient-to-br from-background via-background to-muted/20">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-primary/10 dark:bg-primary/20 text-primary shadow-lg">
              <Shield className="w-8 h-8" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">SafeOps</h1>
              <p className="text-muted-foreground text-sm">LogMiner</p>
            </div>
          </div>
        </div>

        <div className="space-y-6 max-w-md">
          <div>
            <p className="text-2xl font-semibold mb-2 text-foreground">Secure Your CI/CD Pipeline</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Advanced log analysis and security monitoring for your entire DevOps infrastructure. Real-time threat
              detection and comprehensive audit trails.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
              <span>End-to-end encrypted log storage</span>
            </div>
            <div className="flex items-start gap-3 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
              <span>Real-time threat detection & alerts</span>
            </div>
            <div className="flex items-start gap-3 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
              <span>Compliance-ready audit trails</span>
            </div>
          </div>

          {/* Platform integrations */}
          <div className="flex items-center gap-4 pt-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Github className="h-5 w-5" />
              <span className="text-xs font-medium">GitHub</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Gitlab className="h-5 w-5" />
              <span className="text-xs font-medium">GitLab</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Server className="h-5 w-5" />
              <span className="text-xs font-medium">Jenkins</span>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 dark:bg-card/40 p-4 shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <Activity className="h-4 w-4" />
              Live Pipelines
            </div>
            <div className="mt-4 space-y-2 text-sm font-mono">
              <p className="flex items-center justify-between text-foreground">
                <span className="flex items-center gap-2 text-primary">
                  <GitBranch className="h-4 w-4" /> Deploy
                </span>
                <span className="text-xs text-muted-foreground">SUCCESS • 1m 43s</span>
              </p>
              <p className="flex items-center justify-between text-foreground">
                <span className="flex items-center gap-2 text-primary">
                  <Server className="h-4 w-4" /> Build
                </span>
                <span className="text-xs text-muted-foreground">RUNNING…</span>
              </p>
              <p className="flex items-center justify-between text-foreground">
                <span className="flex items-center gap-2 text-primary">
                  <Lock className="h-4 w-4" /> Security Scan
                </span>
                <span className="text-xs text-muted-foreground">QUEUED</span>
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground/70">© 2025 SafeOps. All rights reserved.</p>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative">
        <div className="w-full max-w-md space-y-8 animate-fade-up">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="p-2 rounded-lg bg-primary/15 text-primary">
              <Shield className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">SafeOps</h1>
              <p className="text-muted-foreground text-xs">LogMiner</p>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card/90 dark:bg-card/80 shadow-2xl backdrop-blur-sm px-6 py-8 sm:px-8 animate-auth-card">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
