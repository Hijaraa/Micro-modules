"use client"

import { Github, Gitlab, Server } from "lucide-react"
import type { Platform } from "@/types/logs.types"
import { cn } from "@/lib/utils"

interface PlatformIconProps {
  platform: Platform
  className?: string
  size?: number
}

export function PlatformIcon({ platform, className, size = 20 }: PlatformIconProps) {
  const iconProps = {
    className: cn(className),
    size,
  }

  switch (platform) {
    case "GITHUB_ACTIONS":
      return <Github {...iconProps} className={cn("text-purple-500", className)} />
    case "GITLAB_CI":
      return <Gitlab {...iconProps} className={cn("text-orange-500", className)} />
    case "JENKINS":
      return <Server {...iconProps} className={cn("text-blue-500", className)} />
    default:
      return null
  }
}

export function getPlatformName(platform: Platform): string {
  switch (platform) {
    case "GITHUB_ACTIONS":
      return "GitHub Actions"
    case "GITLAB_CI":
      return "GitLab CI"
    case "JENKINS":
      return "Jenkins"
    default:
      return platform
  }
}

export function getPlatformColor(platform: Platform): string {
  switch (platform) {
    case "GITHUB_ACTIONS":
      return "bg-purple-500/10 text-purple-500 border-purple-500/20"
    case "GITLAB_CI":
      return "bg-orange-500/10 text-orange-500 border-orange-500/20"
    case "JENKINS":
      return "bg-blue-500/10 text-blue-500 border-blue-500/20"
    default:
      return "bg-slate-500/10 text-slate-500 border-slate-500/20"
  }
}

