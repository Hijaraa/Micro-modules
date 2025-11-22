"use client"

import { CheckCircle, XCircle, Clock, AlertCircle, Ban, SkipForward } from "lucide-react"
import type { LogStatus } from "@/types/logs.types"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface StatusBadgeProps {
  status: LogStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const statusConfig = {
    SUCCESS: {
      icon: CheckCircle,
      color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
      label: "Success",
    },
    FAILURE: {
      icon: XCircle,
      color: "bg-red-500/10 text-red-500 border-red-500/20",
      label: "Failure",
    },
    RUNNING: {
      icon: Clock,
      color: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      label: "Running",
    },
    CANCELLED: {
      icon: Ban,
      color: "bg-gray-500/10 text-gray-500 border-gray-500/20",
      label: "Cancelled",
    },
    PENDING: {
      icon: AlertCircle,
      color: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      label: "Pending",
    },
    SKIPPED: {
      icon: SkipForward,
      color: "bg-slate-500/10 text-slate-500 border-slate-500/20",
      label: "Skipped",
    },
  }

  const config = statusConfig[status] || statusConfig.PENDING
  const Icon = config.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        "flex items-center gap-1.5 px-2 py-0.5",
        config.color,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      <span>{config.label}</span>
    </Badge>
  )
}

