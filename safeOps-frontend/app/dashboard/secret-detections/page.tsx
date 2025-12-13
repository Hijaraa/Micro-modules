"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Eye,
  Trash2,
  Search,
  Filter,
  Plus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  ChevronLeft,
  ChevronRight,
  Edit,
} from "lucide-react"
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
import { LogTableSkeleton } from "@/components/ui/skeletons"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { SeverityBadge } from "@/components/logs/SeverityBadge"
import {
  getAllSecretDetections,
  deleteSecretDetection,
  getSecretDetectionsBySeverity,
  getSecretDetectionsBySecretType,
  getUnresolvedSecretDetections,
  getFalsePositiveSecretDetections,
  getSecretDetectionsByPatternName,
  updateSecretDetection,
  getAllParsedLogs,
} from "@/lib/services/parsed-log.service"
import type { SecretDetectionDto, Severity, ParsedLogDto } from "@/types/parsed-log.types"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react"

export default function SecretDetectionsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [secrets, setSecrets] = useState<SecretDetectionDto[]>([])
  const [allSecrets, setAllSecrets] = useState<SecretDetectionDto[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [severityFilter, setSeverityFilter] = useState<Severity | "ALL">("ALL")
  const [patternFilter, setPatternFilter] = useState<string>("ALL_PATTERNS")
  const [activeTab, setActiveTab] = useState<"all" | "unresolved" | "false-positive">("all")
  const [selectedSecret, setSelectedSecret] = useState<SecretDetectionDto | null>(null)
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingSecret, setEditingSecret] = useState<SecretDetectionDto | null>(null)
  const [editFormData, setEditFormData] = useState<Partial<SecretDetectionDto>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shouldCloseEditDialog, setShouldCloseEditDialog] = useState(false)
  const isProgrammaticCloseRef = useRef(false)
  const [parsedLogs, setParsedLogs] = useState<ParsedLogDto[]>([])
  const [mounted, setMounted] = useState(false)
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Fix hydration error by only rendering Radix UI components after mount
  useEffect(() => {
    setMounted(true)
  }, [])


  useEffect(() => {
    if (mounted) {
      loadSecrets()
      setCurrentPage(1) // Reset pagination when filters change
    }
  }, [activeTab, severityFilter, patternFilter, mounted])

  // Close edit dialog when flag is set
  useEffect(() => {
    if (shouldCloseEditDialog) {
      // Mark as programmatic close
      isProgrammaticCloseRef.current = true
      // Reset submitting state FIRST so onOpenChange doesn't block the close
      setIsSubmitting(false)
      // Then close the dialog
      setIsEditDialogOpen(false)
      setEditingSecret(null)
      setEditFormData({})
      setShouldCloseEditDialog(false)
      loadSecrets()
      // Reset flag after a tick
      setTimeout(() => {
        isProgrammaticCloseRef.current = false
      }, 0)
    }
  }, [shouldCloseEditDialog])

  const loadSecrets = async () => {
    try {
      setLoading(true)
      let result: SecretDetectionDto[]

      if (activeTab === "unresolved") {
        result = await getUnresolvedSecretDetections()
      } else if (activeTab === "false-positive") {
        result = await getFalsePositiveSecretDetections()
      } else if (severityFilter !== "ALL") {
        result = await getSecretDetectionsBySeverity(severityFilter)
      } else {
        result = await getAllSecretDetections()
      }

      // Apply pattern name filter using the endpoint if specified
      if (patternFilter && patternFilter.trim() !== "" && patternFilter !== "ALL_PATTERNS") {
        try {
          const patternResults = await getSecretDetectionsByPatternName(patternFilter)
          // Intersect with current results
          const resultIds = new Set(result.map((s) => s.id))
          result = patternResults.filter((s) => resultIds.has(s.id))
        } catch (error) {
          console.error("Error filtering by pattern name:", error)
          // Fallback to client-side filtering
          result = result.filter((s) =>
            s.patternName?.toLowerCase().includes(patternFilter.toLowerCase()) ||
            s.secretPatternDto?.name?.toLowerCase().includes(patternFilter.toLowerCase())
          )
        }
      }

      setAllSecrets(result)
      setSecrets(result)
      setCurrentPage(1) // Reset to first page when filters change
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load secret detections",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this secret detection?")) return

    try {
      await deleteSecretDetection(id)
      toast({
        title: "Success",
        description: "Secret detection deleted successfully",
      })
      loadSecrets()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete secret detection",
      })
    }
  }

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "N/A"
    return date.toLocaleString()
  }

  const filteredSecrets = secrets.filter((secret) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        secret.secretType?.toLowerCase().includes(searchLower) ||
        secret.patternName?.toLowerCase().includes(searchLower) ||
        secret.secretPatternDto?.name?.toLowerCase().includes(searchLower) ||
        secret.matchedValue?.toLowerCase().includes(searchLower) ||
        secret.variableName?.toLowerCase().includes(searchLower) ||
        secret.stepName?.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  // Get unique pattern names from secretPatternDto.name (from database)
  const uniquePatternNames = Array.from(
    new Set(
      allSecrets
        .map((s) => s.secretPatternDto?.name || s.patternName)
        .filter(Boolean) as string[]
    )
  ).sort()

  // Pagination calculations
  const totalPages = Math.ceil(filteredSecrets.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedSecrets = filteredSecrets.slice(startIndex, endIndex)

  const handleViewDetails = (secret: SecretDetectionDto) => {
    setSelectedSecret(secret)
    setIsDetailDialogOpen(true)
  }

  const handleEdit = async (secret: SecretDetectionDto) => {
    try {
      // Load parsed logs if not already loaded
      if (parsedLogs.length === 0) {
        const logs = await getAllParsedLogs()
        setParsedLogs(logs)
      }
      
      setEditingSecret(secret)
      setEditFormData({
        secretType: secret.secretType || "",
        patternName: secret.patternName || "",
        severity: secret.severity || "MEDIUM",
        lineNumber: secret.lineNumber,
        columnStart: secret.columnStart,
        columnEnd: secret.columnEnd,
        matchedValue: secret.matchedValue || "",
        contextBefore: secret.contextBefore || "",
        contextLine: secret.contextLine || "",
        contextAfter: secret.contextAfter || "",
        variableName: secret.variableName || "",
        stepName: secret.stepName || "",
        isFalsePositive: secret.isFalsePositive || false,
        isResolved: secret.isResolved || false,
        parsedLogDto: secret.parsedLogDto,
      })
      setIsEditDialogOpen(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load secret detection data",
      })
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!editFormData.secretType || !editFormData.matchedValue || !editingSecret?.id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Secret type and matched value are required",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const secretDetection: SecretDetectionDto = {
        ...editFormData,
        severity: editFormData.severity || "MEDIUM",
      } as SecretDetectionDto

      await updateSecretDetection(editingSecret.id, secretDetection)
      
      toast({
        title: "Success",
        description: "Secret detection updated successfully",
      })
      
      // Set flag to close dialog (will trigger useEffect)
      setShouldCloseEditDialog(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update secret detection",
      })
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Secret Detections</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all secret detections across all logs
          </p>
        </div>
        <Link href="/dashboard/secret-detections/create">
          <Button className="bg-primary text-primary-foreground shadow hover:opacity-90">
            <Plus className="w-4 h-4 mr-2" />
            Create Secret Detection
          </Button>
        </Link>
      </div>

      {/* Tabs */}
      {mounted && (
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
          <TabsList className="grid w-full grid-cols-3 bg-muted/40">
            <TabsTrigger value="all">All Secrets</TabsTrigger>
            <TabsTrigger value="unresolved">Unresolved</TabsTrigger>
            <TabsTrigger value="false-positive">False Positives</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 border rounded-xl bg-card border-border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <Input
            placeholder="Search by type, pattern, value, variable, or step..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-muted/40 border-border text-foreground"
          />
        </div>
        {mounted && (
          <>
            <Select
              value={severityFilter}
              onValueChange={(value) => setSeverityFilter(value as Severity | "ALL")}
            >
              <SelectTrigger className="w-full sm:w-[180px] bg-muted/40 border-border text-foreground">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Severities</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="INFO">Info</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={patternFilter}
              onValueChange={(value) => setPatternFilter(value)}
            >
              <SelectTrigger className="w-full sm:w-[200px] bg-muted/40 border-border text-foreground">
                <SelectValue placeholder="Pattern Name" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_PATTERNS">All Patterns</SelectItem>
                {uniquePatternNames.map((pattern) => (
                  <SelectItem key={pattern} value={pattern}>
                    {pattern}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-2xl bg-card border-border shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6">
            <LogTableSkeleton rows={5} />
          </div>
        ) : filteredSecrets.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">No secret detections found</p>
            <Link href="/dashboard/secret-detections/create">
              <Button variant="outline" className="mt-4">
                Create Your First Secret Detection
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/50">
                  <TableHead>Severity</TableHead>
                  <TableHead>Pattern Name</TableHead>
                  <TableHead>Matched Value</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSecrets.map((secret) => (
                  <TableRow
                    key={secret.id}
                    className="border-border/60 hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <SeverityBadge severity={secret.severity} />
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {secret.secretPatternDto?.name || secret.patternName || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-foreground max-w-[300px] truncate">
                      {secret.matchedValue?.substring(0, 50) || "N/A"}
                      {secret.matchedValue && secret.matchedValue.length > 50 ? "..." : ""}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                          onClick={() => handleViewDetails(secret)}
                        >
                          <Info className="w-4 h-4" />
                        </Button>
                        {secret.id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                            onClick={() => handleEdit(secret)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        {secret.parsedLogDto?.logId && (
                          <Link href={`/dashboard/parsed-logs/${secret.parsedLogDto.logId}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-primary hover:text-primary/80"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive/80"
                          onClick={() => handleDelete(secret.id!)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  Showing {startIndex + 1} to {Math.min(endIndex, filteredSecrets.length)} of {filteredSecrets.length} results
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </Button>
                  <div className="text-sm text-foreground">
                    Page {currentPage} of {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Secret Detection Details</DialogTitle>
            <DialogDescription>
              Complete information about this secret detection
            </DialogDescription>
          </DialogHeader>
          {selectedSecret && (
            <div className="space-y-4">
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Severity</p>
                      <div className="mt-1">
                        <SeverityBadge severity={selectedSecret.severity} />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <div className="mt-1 flex items-center gap-2">
                        {selectedSecret.isResolved && (
                          <Badge variant="secondary" className="text-xs">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Resolved
                          </Badge>
                        )}
                        {selectedSecret.isFalsePositive && (
                          <Badge variant="outline" className="text-xs">
                            <XCircle className="w-3 h-3 mr-1" />
                            False Positive
                          </Badge>
                        )}
                        {!selectedSecret.isResolved && !selectedSecret.isFalsePositive && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Unresolved
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Pattern Name</p>
                      <p className="text-sm text-foreground mt-1">
                        {selectedSecret.secretPatternDto?.name || selectedSecret.patternName || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Secret Type</p>
                      <p className="text-sm text-foreground mt-1">
                        {selectedSecret.secretType || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Line Number</p>
                      <p className="text-sm text-foreground mt-1">
                        {selectedSecret.lineNumber || "N/A"}
                        {selectedSecret.columnStart && selectedSecret.columnEnd && 
                          ` (Columns ${selectedSecret.columnStart}-${selectedSecret.columnEnd})`}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Created At</p>
                      <p className="text-sm text-foreground mt-1">
                        {formatDate(selectedSecret.createdAt)}
                      </p>
                    </div>
                  </div>
                  
                  {selectedSecret.matchedValue && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Matched Value</p>
                      <p className="text-sm font-mono text-foreground bg-muted/40 p-2 rounded border border-border break-all">
                        {selectedSecret.matchedValue}
                      </p>
                    </div>
                  )}
                  
                  {selectedSecret.contextLine && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Context Line</p>
                      <pre className="text-xs font-mono text-foreground bg-muted/40 p-2 rounded border border-border overflow-x-auto">
                        {selectedSecret.contextLine}
                      </pre>
                    </div>
                  )}
                  
                  {selectedSecret.contextBefore && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Context Before</p>
                      <pre className="text-xs font-mono text-foreground bg-muted/40 p-2 rounded border border-border overflow-x-auto">
                        {selectedSecret.contextBefore}
                      </pre>
                    </div>
                  )}
                  
                  {selectedSecret.contextAfter && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Context After</p>
                      <pre className="text-xs font-mono text-foreground bg-muted/40 p-2 rounded border border-border overflow-x-auto">
                        {selectedSecret.contextAfter}
                      </pre>
                    </div>
                  )}
                  
                  {selectedSecret.variableName && (
                    <div>
                      <p className="text-xs text-muted-foreground">Variable Name</p>
                      <p className="text-sm text-foreground mt-1">{selectedSecret.variableName}</p>
                    </div>
                  )}
                  
                  {selectedSecret.stepName && (
                    <div>
                      <p className="text-xs text-muted-foreground">Step Name</p>
                      <p className="text-sm text-foreground mt-1">{selectedSecret.stepName}</p>
                    </div>
                  )}
                  
                  {selectedSecret.resolutionNote && (
                    <div>
                      <p className="text-xs text-muted-foreground">Resolution Note</p>
                      <p className="text-sm text-foreground mt-1">{selectedSecret.resolutionNote}</p>
                      {selectedSecret.resolvedBy && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Resolved by {selectedSecret.resolvedBy} on {formatDate(selectedSecret.resolvedAt)}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {selectedSecret.falsePositiveReason && (
                    <div>
                      <p className="text-xs text-muted-foreground">False Positive Reason</p>
                      <p className="text-sm text-foreground mt-1">{selectedSecret.falsePositiveReason}</p>
                      {selectedSecret.markedBy && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Marked by {selectedSecret.markedBy} on {formatDate(selectedSecret.markedAt)}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {selectedSecret.parsedLogDto?.logId && (
                    <div className="pt-2 border-t border-border">
                      <Link href={`/dashboard/parsed-logs/${selectedSecret.parsedLogDto.logId}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          <Eye className="w-4 h-4 mr-2" />
                          View Associated Log
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog 
        open={isEditDialogOpen} 
        onOpenChange={(open) => {
          // If closing programmatically, allow it
          if (!open && isProgrammaticCloseRef.current) {
            return // Let useEffect handle the close
          }
          // Allow manual close only if not submitting
          if (!open && !isSubmitting) {
            setIsEditDialogOpen(false)
            setEditingSecret(null)
            setEditFormData({})
            setIsSubmitting(false)
          }
        }}
      >
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Edit Secret Detection</DialogTitle>
            <DialogDescription>
              Update the details of the secret detection
            </DialogDescription>
          </DialogHeader>
          {editingSecret && (
            <form onSubmit={handleUpdateSubmit}>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Secret Type */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-secretType">Secret Type *</Label>
                    <Input
                      id="edit-secretType"
                      value={editFormData.secretType || ""}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, secretType: e.target.value })
                      }
                      placeholder="e.g., AWS_ACCESS_KEY, GITHUB_TOKEN"
                      className="bg-muted/40 border-border text-foreground"
                      required
                    />
                  </div>

                  {/* Pattern Name */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-patternName">Pattern Name</Label>
                    <Input
                      id="edit-patternName"
                      value={editFormData.patternName || ""}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, patternName: e.target.value })
                      }
                      placeholder="e.g., AWS Access Key Pattern"
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Severity */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-severity">Severity *</Label>
                    {mounted && (
                      <Select
                        value={editFormData.severity}
                        onValueChange={(value) =>
                          setEditFormData({ ...editFormData, severity: value as Severity })
                        }
                      >
                        <SelectTrigger
                          id="edit-severity"
                          className="bg-muted/40 border-border text-foreground"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CRITICAL">Critical</SelectItem>
                          <SelectItem value="HIGH">High</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="LOW">Low</SelectItem>
                          <SelectItem value="INFO">Info</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Parsed Log (Optional) */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-parsedLogId">Associated Parsed Log</Label>
                    {mounted && (
                      <Select
                        value={editFormData.parsedLogDto?.id?.toString() || "NONE"}
                        onValueChange={(value) => {
                          if (value === "NONE") {
                            setEditFormData({
                              ...editFormData,
                              parsedLogDto: undefined,
                            })
                          } else {
                            const log = parsedLogs.find((l) => l.id?.toString() === value)
                            setEditFormData({
                              ...editFormData,
                              parsedLogDto: log || undefined,
                            })
                          }
                        }}
                      >
                        <SelectTrigger
                          id="edit-parsedLogId"
                          className="bg-muted/40 border-border text-foreground"
                        >
                          <SelectValue placeholder="Select a parsed log (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">None</SelectItem>
                          {parsedLogs.map((log) => (
                            <SelectItem key={log.id} value={log.id?.toString() || "NONE"}>
                              {log.logId} - {log.projectName || "N/A"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Line Number */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-lineNumber">Line Number</Label>
                    <Input
                      id="edit-lineNumber"
                      type="number"
                      value={editFormData.lineNumber || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          lineNumber: e.target.value ? parseInt(e.target.value) : undefined,
                        })
                      }
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Column Start */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-columnStart">Column Start</Label>
                    <Input
                      id="edit-columnStart"
                      type="number"
                      value={editFormData.columnStart || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          columnStart: e.target.value ? parseInt(e.target.value) : undefined,
                        })
                      }
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Column End */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-columnEnd">Column End</Label>
                    <Input
                      id="edit-columnEnd"
                      type="number"
                      value={editFormData.columnEnd || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          columnEnd: e.target.value ? parseInt(e.target.value) : undefined,
                        })
                      }
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Variable Name */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-variableName">Variable Name</Label>
                    <Input
                      id="edit-variableName"
                      value={editFormData.variableName || ""}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, variableName: e.target.value })
                      }
                      placeholder="e.g., API_KEY"
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>

                  {/* Step Name */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-stepName">Step Name</Label>
                    <Input
                      id="edit-stepName"
                      value={editFormData.stepName || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, stepName: e.target.value })}
                      placeholder="e.g., build-step-1"
                      className="bg-muted/40 border-border text-foreground"
                    />
                  </div>
                </div>

                {/* Matched Value */}
                <div className="space-y-2">
                  <Label htmlFor="edit-matchedValue">Matched Value *</Label>
                  <Textarea
                    id="edit-matchedValue"
                    value={editFormData.matchedValue || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, matchedValue: e.target.value })}
                    placeholder="The actual secret value that was detected"
                    className="bg-muted/40 border-border text-foreground font-mono"
                    required
                  />
                </div>

                {/* Context */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-contextBefore">Context Before</Label>
                    <Textarea
                      id="edit-contextBefore"
                      value={editFormData.contextBefore || ""}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, contextBefore: e.target.value })
                      }
                      placeholder="Lines before the secret"
                      className="bg-muted/40 border-border text-foreground font-mono text-sm"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-contextLine">Context Line</Label>
                    <Textarea
                      id="edit-contextLine"
                      value={editFormData.contextLine || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, contextLine: e.target.value })}
                      placeholder="The line containing the secret"
                      className="bg-muted/40 border-border text-foreground font-mono text-sm"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-contextAfter">Context After</Label>
                    <Textarea
                      id="edit-contextAfter"
                      value={editFormData.contextAfter || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, contextAfter: e.target.value })}
                      placeholder="Lines after the secret"
                      className="bg-muted/40 border-border text-foreground font-mono text-sm"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!isSubmitting) {
                      setIsEditDialogOpen(false)
                      setEditingSecret(null)
                      setEditFormData({})
                    }
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-primary text-primary-foreground">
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
