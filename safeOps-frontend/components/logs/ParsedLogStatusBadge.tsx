"use client"

import { Badge } from "@/components/ui/badge"
import type { LogStatus } from "@/types/parsed-log.types"
import { cn } from "@/lib/utils"

interface ParsedLogStatusBadgeProps {
  status: LogStatus
  className?: string
}

const statusConfig: Record<
  LogStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  PENDING: { label: "Pending", variant: "outline" },
  INPROGRESS: { label: "In Progress", variant: "default" },
  COMPLETED: { label: "Completed", variant: "secondary" },
  FAILED: { label: "Failed", variant: "destructive" },
}

export function ParsedLogStatusBadge({
  status,
  className,
}: ParsedLogStatusBadgeProps) {
  const config = statusConfig[status]

  return (
    <Badge variant={config.variant} className={cn("text-xs", className)}>
      {config.label}
    </Badge>
  )
}




