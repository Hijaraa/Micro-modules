"use client"

import { Github, Gitlab } from "lucide-react"
import Image from "next/image"
import type { Platform } from "@/types/parsed-log.types"
import { cn } from "@/lib/utils"

interface ParsedLogPlatformIconProps {
  platform: Platform
  className?: string
  size?: number
}

// Jenkins Logo Component - Uses the exact image file
function JenkinsIcon({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/logos/jenkins.png"
      alt="Jenkins"
      width={size}
      height={size}
      className={cn("object-contain", className)}
      unoptimized
    />
  )
}

export function ParsedLogPlatformIcon({
  platform,
  className,
  size = 20,
}: ParsedLogPlatformIconProps) {
  const iconProps = {
    className: cn(className),
    size,
  }

  switch (platform) {
    case "GITHUB":
      return <Github {...iconProps} className={cn("text-purple-500", className)} />
    case "GITLAB":
      return <Gitlab {...iconProps} className={cn("text-orange-500", className)} />
    case "JENKINS":
      return <JenkinsIcon {...iconProps} className={cn(className)} />
    default:
      return null
  }
}

export function getParsedLogPlatformName(platform: Platform): string {
  switch (platform) {
    case "GITHUB":
      return "GitHub"
    case "GITLAB":
      return "GitLab"
    case "JENKINS":
      return "Jenkins"
    default:
      return platform
  }
}

export function getParsedLogPlatformColor(platform: Platform): string {
  switch (platform) {
    case "GITHUB":
      return "bg-purple-500/10 text-purple-500 border-purple-500/20"
    case "GITLAB":
      return "bg-orange-500/10 text-orange-500 border-orange-500/20"
    case "JENKINS":
      return "bg-red-500/10 text-red-500 border-red-500/20"
    default:
      return "bg-slate-500/10 text-slate-500 border-slate-500/20"
  }
}




