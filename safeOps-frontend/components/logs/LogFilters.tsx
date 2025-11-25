"use client"

import { useEffect, useState } from "react"
import { Search, Filter, Calendar } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import type { LogFilters, Platform, LogStatus } from "@/types/logs.types"

interface LogFiltersProps {
  filters: LogFilters
  onFiltersChange: (filters: LogFilters) => void
  onReset: () => void
}

export function LogFilters({ filters, onFiltersChange, onReset }: LogFiltersProps) {
  const [localFilters, setLocalFilters] = useState<LogFilters>(filters)

  useEffect(() => {
    setLocalFilters(filters)
  }, [filters])

  const handleChange = (key: keyof LogFilters, value: string) => {
    const newFilters = { ...localFilters, [key]: value === "ALL" ? undefined : value }
    setLocalFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const handleReset = () => {
    const emptyFilters: LogFilters = {}
    setLocalFilters(emptyFilters)
    onReset()
  }

  return (
    <div className="space-y-4 p-4 border rounded-2xl bg-card border-border shadow-sm">
      <div className="flex items-center gap-2 mb-4 text-muted-foreground">
        <Filter className="w-4 h-4" />
        <h3 className="text-sm font-semibold text-foreground">Filters</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Platform Filter */}
        <div className="space-y-2">
          <Label htmlFor="platform" className="text-xs text-muted-foreground">
            Platform
          </Label>
          <Select
            value={localFilters.platform || "ALL"}
            onValueChange={(value) => handleChange("platform", value)}
          >
            <SelectTrigger
              id="platform"
              className="bg-muted/40 border-border text-foreground"
              suppressHydrationWarning
            >
              <SelectValue placeholder="All Platforms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Platforms</SelectItem>
              <SelectItem value="GITHUB_ACTIONS">GitHub Actions</SelectItem>
              <SelectItem value="GITLAB_CI">GitLab CI</SelectItem>
              <SelectItem value="JENKINS">Jenkins</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="space-y-2">
          <Label htmlFor="status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={localFilters.status || "ALL"}
            onValueChange={(value) => handleChange("status", value)}
          >
            <SelectTrigger
              id="status"
              className="bg-muted/40 border-border text-foreground"
              suppressHydrationWarning
            >
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="SUCCESS">Success</SelectItem>
              <SelectItem value="FAILURE">Failure</SelectItem>
              <SelectItem value="RUNNING">Running</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="SKIPPED">Skipped</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Repository Search */}
        <div className="space-y-2">
          <Label htmlFor="repository" className="text-xs text-muted-foreground">
            Repository
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
            <Input
              id="repository"
              placeholder="Search repository..."
              value={localFilters.repository || ""}
              onChange={(e) => handleChange("repository", e.target.value)}
              className="pl-10 bg-muted/40 border-border text-foreground placeholder:text-muted-foreground/70"
            />
          </div>
        </div>

        {/* Date Range */}
        <div className="space-y-2">
          <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
            Date From
          </Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
            <Input
              id="dateFrom"
              type="date"
              value={localFilters.dateFrom || ""}
              onChange={(e) => handleChange("dateFrom", e.target.value)}
              className="pl-10 bg-muted/40 border-border text-foreground"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
            Date To
          </Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
            <Input
              id="dateTo"
              type="date"
              value={localFilters.dateTo || ""}
              onChange={(e) => handleChange("dateTo", e.target.value)}
              className="pl-10 bg-muted/40 border-border text-foreground"
            />
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <div className="flex justify-end pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
        >
          Reset Filters
        </Button>
      </div>
    </div>
  )
}

