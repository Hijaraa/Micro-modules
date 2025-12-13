"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Eye, Trash2, ChevronLeft, ChevronRight, Search, Filter, Edit, Loader2 } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LogTableSkeleton } from "@/components/ui/skeletons"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { ParsedLogStatusBadge } from "@/components/logs/ParsedLogStatusBadge"
import {
  ParsedLogPlatformIcon,
  getParsedLogPlatformName,
} from "@/components/logs/ParsedLogPlatformIcon"
import {
  getAllParsedLogs,
  deleteParsedLog,
  getParsedLogsByStatus,
  getParsedLogsByDateRange,
  getParsedLogsByKeycloakId,
  getParsedLogByLogId,
  updateParsedLog,
} from "@/lib/services/parsed-log.service"
import type { ParsedLogDto, LogStatus, Platform } from "@/types/parsed-log.types"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

export default function ParsedLogsListPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [logs, setLogs] = useState<ParsedLogDto[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<LogStatus | "ALL">("ALL")
  const [platformFilter, setPlatformFilter] = useState<Platform | "ALL">("ALL")
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)
  const [showDateFilter, setShowDateFilter] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingLog, setEditingLog] = useState<ParsedLogDto | null>(null)
  const [editFormData, setEditFormData] = useState<Partial<ParsedLogDto>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shouldCloseEditDialog, setShouldCloseEditDialog] = useState(false)

  useEffect(() => {
    loadLogs()
  }, [statusFilter, dateFrom, dateTo])

  // Close edit dialog when flag is set
  useEffect(() => {
    if (shouldCloseEditDialog) {
      setIsEditDialogOpen(false)
      setEditingLog(null)
      setEditFormData({})
      setIsSubmitting(false)
      setShouldCloseEditDialog(false)
      loadLogs()
    }
  }, [shouldCloseEditDialog])

  const loadLogs = async () => {
    try {
      setLoading(true)
      let result: ParsedLogDto[]

      // Priority: date range > status > all
      if (dateFrom && dateTo) {
        const start = dateFrom.toISOString()
        const end = dateTo.toISOString()
        result = await getParsedLogsByDateRange(start, end)
        // Apply status filter if not ALL
        if (statusFilter !== "ALL") {
          result = result.filter((log) => log.status === statusFilter)
        }
      } else if (statusFilter !== "ALL") {
        result = await getParsedLogsByStatus(statusFilter)
      } else {
        result = await getAllParsedLogs()
      }
      setLogs(result)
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

  const handleDelete = async (logId: string) => {
    if (!confirm("Are you sure you want to delete this parsed log?")) return

    try {
      await deleteParsedLog(logId)
      toast({
        title: "Success",
        description: "Parsed log deleted successfully",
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

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "N/A"
    return date.toLocaleString()
  }

  const handleEdit = async (log: ParsedLogDto) => {
    try {
      // Load full log data
      const fullLog = await getParsedLogByLogId(log.logId)
      setEditingLog(fullLog)
      setEditFormData({
        logId: fullLog.logId,
        platform: fullLog.platform,
        projectName: fullLog.projectName || "",
        pipelineId: fullLog.pipelineId || "",
        branch: fullLog.branch || "",
        commitSha: fullLog.commitSha || "",
        status: fullLog.status,
        keycloakId: fullLog.keycloakId || "",
        errorMessage: fullLog.errorMessage || "",
        rawLog: fullLog.rawLog || "",
      })
      setIsEditDialogOpen(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load log data",
      })
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!editingLog?.logId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Log ID is required",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updatedLog: ParsedLogDto = {
        ...editFormData,
        logId: editingLog.logId,
        platform: editFormData.platform || editingLog.platform,
        status: editFormData.status || editingLog.status,
      } as ParsedLogDto

      await updateParsedLog(editingLog.logId, updatedLog)
      
      toast({
        title: "Success",
        description: "Parsed log updated successfully",
      })
      
      // Set flag to close dialog (will trigger useEffect)
      setShouldCloseEditDialog(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update parsed log",
      })
      setIsSubmitting(false)
    }
  }

  const filteredLogs = logs.filter((log) => {
    if (platformFilter !== "ALL" && log.platform !== platformFilter) return false
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        log.logId?.toLowerCase().includes(searchLower) ||
        log.projectName?.toLowerCase().includes(searchLower) ||
        log.branch?.toLowerCase().includes(searchLower) ||
        log.commitSha?.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Parsed Logs</h1>
          <p className="text-muted-foreground mt-1">
            View and manage parsed logs with secret detection
          </p>
        </div>
        <Link href="/dashboard/parsed-logs/parse">
          <Button className="bg-primary text-primary-foreground shadow hover:opacity-90">
            Parse New Log
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="space-y-4 p-4 border rounded-xl bg-card border-border shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
            <Input
              placeholder="Search by log ID, project, branch, or commit..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-muted/40 border-border text-foreground"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as LogStatus | "ALL")}
          >
            <SelectTrigger className="w-full sm:w-[180px] bg-muted/40 border-border text-foreground">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="INPROGRESS">In Progress</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={platformFilter}
            onValueChange={(value) => setPlatformFilter(value as Platform | "ALL")}
          >
            <SelectTrigger className="w-full sm:w-[180px] bg-muted/40 border-border text-foreground">
              <SelectValue placeholder="Platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Platforms</SelectItem>
              <SelectItem value="GITHUB">GitHub</SelectItem>
              <SelectItem value="GITLAB">GitLab</SelectItem>
              <SelectItem value="JENKINS">Jenkins</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Advanced Filters */}
        <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-border">
          <div className="flex gap-2 items-end">
            <Popover open={showDateFilter} onOpenChange={setShowDateFilter}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-[280px] justify-start text-left font-normal bg-muted/40 border-border text-foreground"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateFrom && dateTo ? (
                    `${format(dateFrom, "PPP")} - ${format(dateTo, "PPP")}`
                  ) : (
                    <span>Pick date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={{ from: dateFrom, to: dateTo }}
                  onSelect={(range) => {
                    setDateFrom(range?.from)
                    setDateTo(range?.to)
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            {(dateFrom || dateTo) && (
              <Button
                variant="outline"
                onClick={() => {
                  setDateFrom(undefined)
                  setDateTo(undefined)
                }}
                className="bg-muted/40 border-border text-foreground"
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-2xl bg-card border-border shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6">
            <LogTableSkeleton rows={5} />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">No parsed logs found</p>
            <Link href="/dashboard/parsed-logs/parse">
              <Button variant="outline" className="mt-4">
                Parse Your First Log
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/50">
                  <TableHead>Status</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Log ID</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Secrets</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow
                    key={log.id || log.logId}
                    className="border-border/60 hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <ParsedLogStatusBadge status={log.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <ParsedLogPlatformIcon platform={log.platform} />
                        <span className="text-sm text-foreground">
                          {getParsedLogPlatformName(log.platform)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-foreground">
                      {log.logId || "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {log.projectName || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {log.branch || "-"}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-foreground">
                        {log.secretsFound ?? 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                          onClick={() => handleEdit(log)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Link href={`/dashboard/parsed-logs/${log.logId}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive/80"
                          onClick={() => handleDelete(log.logId)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog 
        open={isEditDialogOpen} 
        onOpenChange={(open) => {
          // Allow manual close only if not submitting
          if (!open && !isSubmitting) {
            setIsEditDialogOpen(false)
            setEditingLog(null)
            setEditFormData({})
            setIsSubmitting(false)
          }
        }}
      >
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Edit Parsed Log</DialogTitle>
            <DialogDescription>
              Update the details of the parsed log
            </DialogDescription>
          </DialogHeader>
          {editingLog && (
            <form onSubmit={handleUpdateSubmit}>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Log ID (read-only) */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-logId">Log ID</Label>
                    <Input
                      id="edit-logId"
                      value={editFormData.logId || ""}
                      disabled
                      className="bg-muted/60 border-border text-muted-foreground"
                    />
                  </div>

                  {/* Platform */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-platform">Platform *</Label>
                    <Select
                      value={editFormData.platform}
                      onValueChange={(value) =>
                        setEditFormData({ ...editFormData, platform: value as Platform })
                      }
                    >
                      <SelectTrigger
                        id="edit-platform"
                        className="bg-muted/40 border-border text-foreground"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GITHUB">GitHub</SelectItem>
                        <SelectItem value="GITLAB">GitLab</SelectItem>
                        <SelectItem value="JENKINS">Jenkins</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Project Name */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-projectName">Project Name</Label>
                    <Input
                      id="edit-projectName"
                      value={editFormData.projectName || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, projectName: e.target.value })}
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Pipeline ID */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-pipelineId">Pipeline ID</Label>
                    <Input
                      id="edit-pipelineId"
                      value={editFormData.pipelineId || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, pipelineId: e.target.value })}
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Branch */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-branch">Branch</Label>
                    <Input
                      id="edit-branch"
                      value={editFormData.branch || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, branch: e.target.value })}
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Commit SHA */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-commitSha">Commit SHA</Label>
                    <Input
                      id="edit-commitSha"
                      value={editFormData.commitSha || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, commitSha: e.target.value })}
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-status">Status *</Label>
                    <Select
                      value={editFormData.status}
                      onValueChange={(value) => setEditFormData({ ...editFormData, status: value as LogStatus })}
                    >
                      <SelectTrigger
                        id="edit-status"
                        className="bg-muted/40 border-border text-foreground"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="INPROGRESS">In Progress</SelectItem>
                        <SelectItem value="COMPLETED">Completed</SelectItem>
                        <SelectItem value="FAILED">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Keycloak ID */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-keycloakId">Keycloak ID</Label>
                    <Input
                      id="edit-keycloakId"
                      value={editFormData.keycloakId || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, keycloakId: e.target.value })}
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>
                </div>

                {/* Error Message */}
                <div className="space-y-2">
                  <Label htmlFor="edit-errorMessage">Error Message</Label>
                  <Textarea
                    id="edit-errorMessage"
                    value={editFormData.errorMessage || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, errorMessage: e.target.value })}
                    placeholder="Error message if any"
                    className="bg-muted/40 border-border text-foreground"
                    rows={3}
                  />
                </div>

                {/* Raw Log */}
                <div className="space-y-2">
                  <Label htmlFor="edit-rawLog">Raw Log</Label>
                  <Textarea
                    id="edit-rawLog"
                    value={editFormData.rawLog || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, rawLog: e.target.value })}
                    placeholder="Raw log content"
                    className="bg-muted/40 border-border text-foreground font-mono text-sm"
                    rows={10}
                  />
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false)
                    setEditingLog(null)
                    setEditFormData({})
                    setIsSubmitting(false)
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="bg-primary text-primary-foreground"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}



