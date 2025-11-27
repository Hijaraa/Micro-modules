"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Eye, Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { LogFilters } from "@/components/logs/LogFilters"
import { PlatformIcon, getPlatformName } from "@/components/logs/PlatformIcon"
import { StatusBadge } from "@/components/logs/StatusBadge"
import { getLogs, deleteLog, type LogResponse } from "@/lib/services/logs.service"
import type { LogFilters as LogFiltersType, PaginationParams } from "@/types/logs.types"
import { useUserRoles } from "@/hooks/useUserRoles"

export default function LogsListPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { canCollect, canDelete, isViewer } = useUserRoles()
  const [logs, setLogs] = useState<LogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<LogFiltersType>({})
  const [pagination, setPagination] = useState<PaginationParams>({
    page: 0,
    size: 20,
    sort: "startedAt",
    order: "desc",
  })
  const [total, setTotal] = useState(0)
  const [selectedLogs, setSelectedLogs] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadLogs()
  }, [filters, pagination])

  const loadLogs = async () => {
    try {
      setLoading(true)
      const result = await getLogs(filters, pagination)
      setLogs(result.logs)
      setTotal(result.total)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load logs",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this log?")) return

    try {
      await deleteLog(id)
      toast({
        title: "Success",
        description: "Log deleted successfully",
      })
      loadLogs()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete log",
      })
    }
  }

  const formatDuration = (seconds?: number): string => {
    if (!seconds || Number.isNaN(seconds)) return "N/A"
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (remainingSeconds === 0) return `${minutes}m`
    return `${minutes}m ${remainingSeconds}s`
  }

  const formatRelativeTime = (dateString?: string): string => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "N/A"
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return "Just now"
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`
    return date.toLocaleDateString()
  }

  const totalPages = Math.ceil(total / pagination.size)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Logs</h1>
          <p className="text-muted-foreground mt-1">
            {isViewer ? "View collected logs (Read-only)" : "View and manage collected logs"}
          </p>
        </div>
        {canCollect && (
          <Link href="/dashboard/logs/collect">
            <Button className="bg-primary text-primary-foreground shadow hover:opacity-90">
              Collect Logs
            </Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <LogFilters
        filters={filters}
        onFiltersChange={setFilters}
        onReset={() => setFilters({})}
      />

      {/* Table */}
      <div className="border rounded-2xl bg-card border-border shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">No logs found</p>
            {canCollect && (
              <Link href="/dashboard/logs/collect">
                <Button variant="outline" className="mt-4">
                  Collect Your First Log
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/50">
                  <TableHead>Status</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Repository</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Started At</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="border-border/60 hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <StatusBadge status={log.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <PlatformIcon platform={log.platform} />
                        <span className="text-sm text-foreground">
                          {getPlatformName(log.platform)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-foreground">
                      {log.repository || "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {log.branch || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {log.author || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {formatDuration(log.duration)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatRelativeTime(log.startedAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Link href={`/dashboard/logs/${log.id}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive/80"
                            onClick={() => handleDelete(log.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between p-4 border-t border-border/60 bg-muted/20">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  Showing {logs.length} of {total} logs
                </span>
                <Select
                  value={pagination.size.toString()}
                  onValueChange={(value) =>
                    setPagination({ ...pagination, size: parseInt(value), page: 0 })
                  }
                >
                  <SelectTrigger className="w-20 bg-muted/40 border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPagination({ ...pagination, page: Math.max(0, pagination.page - 1) })
                  }
                  disabled={pagination.page === 0}
                  className="bg-muted/40 border-border text-foreground"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {pagination.page + 1} of {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPagination({
                      ...pagination,
                      page: Math.min(totalPages - 1, pagination.page + 1),
                    })
                  }
                  disabled={pagination.page >= totalPages - 1}
                  className="bg-muted/40 border-border text-foreground"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

