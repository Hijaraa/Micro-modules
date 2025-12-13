"use client"

import { Badge } from "@/components/ui/badge"
import type { Severity } from "@/types/parsed-log.types"
import { cn } from "@/lib/utils"

interface SeverityBadgeProps {
  severity: Severity
  className?: string
}

const severityConfig: Record<
  Severity,
  {
    label: string
    className: string
  }
> = {
  CRITICAL: {
    label: "Critical",
    className: "bg-red-600/20 text-red-400 border-red-600/50",
  },
  HIGH: {
    label: "High",
    className: "bg-orange-600/20 text-orange-400 border-orange-600/50",
  },
  MEDIUM: {
    label: "Medium",
    className: "bg-yellow-600/20 text-yellow-400 border-yellow-600/50",
  },
  LOW: {
    label: "Low",
    className: "bg-blue-600/20 text-blue-400 border-blue-600/50",
  },
  INFO: {
    label: "Info",
    className: "bg-gray-600/20 text-gray-400 border-gray-600/50",
  },
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const config = severityConfig[severity]

  return (
    <Badge
      variant="outline"
      className={cn("text-xs border", config.className, className)}
    >
      {config.label}
    </Badge>
  )
}




