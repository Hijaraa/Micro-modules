"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  Download,
  Trash2,
  Copy,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { ParsedLogStatusBadge } from "@/components/logs/ParsedLogStatusBadge"
import {
  ParsedLogPlatformIcon,
  getParsedLogPlatformName,
} from "@/components/logs/ParsedLogPlatformIcon"
import { SeverityBadge } from "@/components/logs/SeverityBadge"
import {
  getParsedLogByLogId,
  deleteParsedLog,
  updateSecretDetection,
  getSecretDetectionsByParsedLogId,
} from "@/lib/services/parsed-log.service"
import type {
  ParsedLogDto,
  SecretDetectionDto,
} from "@/types/parsed-log.types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"

export default function ParsedLogDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [log, setLog] = useState<ParsedLogDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [secretDetections, setSecretDetections] = useState<SecretDetectionDto[]>([])
  const [selectedSecret, setSelectedSecret] = useState<SecretDetectionDto | null>(null)
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false)
  const [isFalsePositiveDialogOpen, setIsFalsePositiveDialogOpen] = useState(false)
  const [resolveNote, setResolveNote] = useState("")
  const [falsePositiveReason, setFalsePositiveReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shouldCloseResolveDialog, setShouldCloseResolveDialog] = useState(false)
  const [shouldCloseFalsePositiveDialog, setShouldCloseFalsePositiveDialog] = useState(false)

  const logId = params.logId as string

  useEffect(() => {
    loadLog()
  }, [logId])

  // Close resolve dialog when flag is set
  useEffect(() => {
    if (shouldCloseResolveDialog) {
      setIsResolveDialogOpen(false)
      setResolveNote("")
      setSelectedSecret(null)
      setShouldCloseResolveDialog(false)
    }
  }, [shouldCloseResolveDialog])

  // Close false positive dialog when flag is set
  useEffect(() => {
    if (shouldCloseFalsePositiveDialog) {
      setIsFalsePositiveDialogOpen(false)
      setFalsePositiveReason("")
      setSelectedSecret(null)
      setShouldCloseFalsePositiveDialog(false)
    }
  }, [shouldCloseFalsePositiveDialog])

  const loadLog = async () => {
    try {
      setLoading(true)
      const data = await getParsedLogByLogId(logId)
      setLog(data)
      if (data.id) {
        const secrets = await getSecretDetectionsByParsedLogId(data.id)
        setSecretDetections(secrets)
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load log",
      })
      router.push("/dashboard/parsed-logs")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this parsed log?")) return

    try {
      await deleteParsedLog(logId)
      toast({
        title: "Success",
        description: "Parsed log deleted successfully",
      })
      router.push("/dashboard/parsed-logs")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete log",
      })
    }
  }

  const handleCopy = () => {
    if (!log || !log.rawLog) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No log content available to copy",
      })
      return
    }
    navigator.clipboard.writeText(log.rawLog)
    toast({
      title: "Copied",
      description: "Log content copied to clipboard",
    })
  }

  const handleDownload = () => {
    if (!log) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No log data available to download",
      })
      return
    }

    // Build comprehensive report
    let content = "=".repeat(80) + "\n"
    content += "PARSED LOG DETAILED REPORT\n"
    content += "=".repeat(80) + "\n\n"

    // Basic Information
    content += "BASIC INFORMATION\n"
    content += "-".repeat(80) + "\n"
    content += `Log ID: ${log.logId || "N/A"}\n`
    content += `Project Name: ${log.projectName || "N/A"}\n`
    content += `Platform: ${getParsedLogPlatformName(log.platform)}\n`
    content += `Branch: ${log.branch || "N/A"}\n`
    content += `Commit SHA: ${log.commitSha || "N/A"}\n`
    content += `Pipeline ID: ${log.pipelineId || "N/A"}\n`
    content += `Status: ${log.status}\n`
    content += `Created At: ${formatDate(log.createdAt)}\n`
    content += `Duration: ${formatDuration(log.parsingDurationMs)}\n\n`

    // Statistics
    content += "STATISTICS\n"
    content += "-".repeat(80) + "\n"
    content += `Total Lines: ${log.totalLines ?? 0}\n`
    content += `Total Artifacts: ${log.totalArtifacts ?? 0}\n`
    content += `Errors: ${log.errorCount ?? 0}\n`
    content += `Warnings: ${log.warningCount ?? 0}\n`
    content += `Secrets Found: ${log.secretsFound ?? 0}\n`
    if (log.errorMessage) {
      content += `Error Message: ${log.errorMessage}\n`
    }
    content += "\n"

    // Secret Detections
    content += "SECRET DETECTIONS\n"
    content += "=".repeat(80) + "\n\n"
    
    if (secretDetections.length === 0) {
      content += "No secret detections found.\n\n"
    } else {
      const unresolved = secretDetections.filter(s => !s.isResolved && !s.isFalsePositive)
      const resolved = secretDetections.filter(s => s.isResolved)
      const falsePositives = secretDetections.filter(s => s.isFalsePositive)

      content += `Summary:\n`
      content += `  - Total: ${secretDetections.length}\n`
      content += `  - Unresolved: ${unresolved.length}\n`
      content += `  - Resolved: ${resolved.length}\n`
      content += `  - False Positives: ${falsePositives.length}\n\n`

      // All Secrets
      secretDetections.forEach((secret, index) => {
        content += `\n${"-".repeat(80)}\n`
        content += `SECRET DETECTION #${index + 1}\n`
        content += `-`.repeat(80) + "\n"
        content += `ID: ${secret.id || "N/A"}\n`
        content += `Type: ${secret.secretType || "Unknown"}\n`
        content += `Pattern Name: ${secret.patternName || secret.secretPatternDto?.name || "N/A"}\n`
        content += `Severity: ${secret.severity}\n`
        content += `Status: ${secret.isResolved ? "RESOLVED" : secret.isFalsePositive ? "FALSE POSITIVE" : "UNRESOLVED"}\n`
        
        if (secret.lineNumber) {
          content += `Location: Line ${secret.lineNumber}`
          if (secret.columnStart && secret.columnEnd) {
            content += `, Columns ${secret.columnStart}-${secret.columnEnd}`
          }
          content += "\n"
        }

        if (secret.matchedValue) {
          content += `Matched Value: ${secret.matchedValue}\n`
        }

        if (secret.contextLine) {
          content += `Context Line: ${secret.contextLine}\n`
        }

        if (secret.isResolved) {
          content += `\nRESOLUTION DETAILS:\n`
          content += `  Resolved At: ${formatDate(secret.resolvedAt)}\n`
          content += `  Resolved By: ${secret.resolvedBy || "N/A"}\n`
          if (secret.resolutionNote) {
            content += `  Resolution Note: ${secret.resolutionNote}\n`
          }
        }

        if (secret.isFalsePositive) {
          content += `\nFALSE POSITIVE DETAILS:\n`
          content += `  Marked At: ${formatDate(secret.markedAt)}\n`
          content += `  Marked By: ${secret.markedBy || "N/A"}\n`
          if (secret.falsePositiveReason) {
            content += `  Reason: ${secret.falsePositiveReason}\n`
          }
        }
        content += "\n"
      })
    }

    // Raw Log
    if (log.rawLog) {
      content += "\n" + "=".repeat(80) + "\n"
      content += "RAW LOG CONTENT\n"
      content += "=".repeat(80) + "\n\n"
      content += log.rawLog
      content += "\n\n"
    }

    content += "\n" + "=".repeat(80) + "\n"
    content += `Report Generated: ${new Date().toLocaleString()}\n`
    content += "=".repeat(80) + "\n"

    // Download file
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `parsed-log-${log.logId}-details-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "Download Complete",
      description: "All log details have been downloaded successfully",
    })
  }

  const handleResolveSecret = async () => {
    if (!selectedSecret || isSubmitting) return

    // Save values before clearing state
    const noteToSave = resolveNote
    const secretToUpdate = selectedSecret

    try {
      setIsSubmitting(true)
      
      // Make API call
      await updateSecretDetection(secretToUpdate.id!, {
        ...secretToUpdate,
        isResolved: true,
        resolvedAt: new Date().toISOString(),
        resolvedBy: localStorage.getItem("username") || "unknown",
        resolutionNote: noteToSave,
      })
      
      toast({
        title: "Success",
        description: "Secret detection marked as resolved",
      })
      
      // Set flag to close dialog (will be handled by useEffect)
      setShouldCloseResolveDialog(true)
      
      // Refresh the log and secret detections
      await loadLog()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to resolve secret",
      })
      // Keep modal open on error so user can retry
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMarkFalsePositive = async () => {
    if (!selectedSecret || isSubmitting) return

    // Save values before clearing state
    const reasonToSave = falsePositiveReason
    const secretToUpdate = selectedSecret

    try {
      setIsSubmitting(true)
      
      // Make API call
      await updateSecretDetection(secretToUpdate.id!, {
        ...secretToUpdate,
        isFalsePositive: true,
        markedAt: new Date().toISOString(),
        markedBy: localStorage.getItem("username") || "unknown",
        falsePositiveReason: reasonToSave,
      })
      
      toast({
        title: "Success",
        description: "Secret detection marked as false positive",
      })
      
      // Set flag to close dialog (will be handled by useEffect)
      setShouldCloseFalsePositiveDialog(true)
      
      // Refresh the log and secret detections
      await loadLog()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to mark as false positive",
      })
      // Keep modal open on error so user can retry
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "N/A"
    return date.toLocaleString()
  }

  const formatDuration = (ms?: number): string => {
    if (!ms) return "N/A"
    const seconds = Math.floor(ms / 1000)
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (remainingSeconds === 0) return `${minutes}m`
    return `${minutes}m ${remainingSeconds}s`
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-full bg-slate-800" />
        <Skeleton className="h-64 w-full bg-slate-800" />
        <Skeleton className="h-96 w-full bg-slate-800" />
      </div>
    )
  }

  if (!log) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Parsed log not found</p>
        <Button onClick={() => router.push("/dashboard/parsed-logs")} className="mt-4">
          Back to Parsed Logs
        </Button>
      </div>
    )
  }

  const unresolvedSecrets = secretDetections.filter((s) => !s.isResolved && !s.isFalsePositive)
  const resolvedSecrets = secretDetections.filter((s) => s.isResolved)
  const falsePositiveSecrets = secretDetections.filter((s) => s.isFalsePositive)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/parsed-logs")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <ParsedLogPlatformIcon platform={log.platform} size={24} />
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {log.projectName || log.logId}
              </h1>
              <p className="text-sm text-muted-foreground">
                {getParsedLogPlatformName(log.platform)} • {log.branch || "N/A"}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            onClick={handleDownload}
            className="bg-primary text-primary-foreground hover:opacity-90 shadow-md font-semibold"
          >
            <Download className="w-4 h-4 mr-2" />
            Download All Details
          </Button>
          <Button
            variant="outline"
            onClick={handleDelete}
            className="border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center gap-3 p-4 border rounded-xl bg-card border-border shadow-sm">
        <ParsedLogStatusBadge status={log.status} />
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">
          Secrets Found: {log.secretsFound ?? 0}
        </span>
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">
          Duration: {formatDuration(log.parsingDurationMs)}
        </span>
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">
          Created: {formatDate(log.createdAt)}
        </span>
      </div>

      {/* Metadata Card */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground">Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Log ID</p>
              <p className="text-foreground font-mono break-all">{log.logId}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Platform</p>
              <p className="text-foreground">{getParsedLogPlatformName(log.platform)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Project Name</p>
              <p className="text-foreground">{log.projectName || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Branch</p>
              <p className="text-foreground">{log.branch || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Commit SHA</p>
              <p className="text-foreground font-mono">
                {log.commitSha?.substring(0, 7) || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Pipeline ID</p>
              <p className="text-foreground">{log.pipelineId || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <ParsedLogStatusBadge status={log.status} className="mt-1" />
            </div>
            <div>
              <p className="text-muted-foreground">Total Lines</p>
              <p className="text-foreground">{log.totalLines ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Total Artifacts</p>
              <p className="text-foreground">{log.totalArtifacts ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Errors</p>
              <p className="text-foreground">{log.errorCount ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Warnings</p>
              <p className="text-foreground">{log.warningCount ?? 0}</p>
            </div>
            {log.errorMessage && (
              <div className="col-span-full">
                <p className="text-muted-foreground">Error Message</p>
                <p className="text-foreground text-red-400">{log.errorMessage}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Secret Detections */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground">Secret Detections</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="w-full justify-start bg-muted/40">
              <TabsTrigger value="all">
                All ({secretDetections.length})
              </TabsTrigger>
              <TabsTrigger value="unresolved">
                Unresolved ({unresolvedSecrets.length})
              </TabsTrigger>
              <TabsTrigger value="resolved">
                Resolved ({resolvedSecrets.length})
              </TabsTrigger>
              <TabsTrigger value="false-positive">
                False Positive ({falsePositiveSecrets.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4 space-y-4">
              {secretDetections.length === 0 ? (
                <p className="text-sm text-muted-foreground">No secret detections found</p>
              ) : (
                secretDetections.map((secret) => (
                  <SecretDetectionCard
                    key={secret.id}
                    secret={secret}
                    onResolve={() => {
                      setSelectedSecret(secret)
                      setIsResolveDialogOpen(true)
                    }}
                    onMarkFalsePositive={() => {
                      setSelectedSecret(secret)
                      setIsFalsePositiveDialogOpen(true)
                    }}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="unresolved" className="mt-4 space-y-4">
              {unresolvedSecrets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No unresolved secrets</p>
              ) : (
                unresolvedSecrets.map((secret) => (
                  <SecretDetectionCard
                    key={secret.id}
                    secret={secret}
                    onResolve={() => {
                      setSelectedSecret(secret)
                      setIsResolveDialogOpen(true)
                    }}
                    onMarkFalsePositive={() => {
                      setSelectedSecret(secret)
                      setIsFalsePositiveDialogOpen(true)
                    }}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="resolved" className="mt-4 space-y-4">
              {resolvedSecrets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No resolved secrets</p>
              ) : (
                resolvedSecrets.map((secret) => (
                  <SecretDetectionCard
                    key={secret.id}
                    secret={secret}
                    onResolve={() => {
                      setSelectedSecret(secret)
                      setIsResolveDialogOpen(true)
                    }}
                    onMarkFalsePositive={() => {
                      setSelectedSecret(secret)
                      setIsFalsePositiveDialogOpen(true)
                    }}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="false-positive" className="mt-4 space-y-4">
              {falsePositiveSecrets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No false positive secrets</p>
              ) : (
                falsePositiveSecrets.map((secret) => (
                  <SecretDetectionCard
                    key={secret.id}
                    secret={secret}
                    onResolve={() => {
                      setSelectedSecret(secret)
                      setIsResolveDialogOpen(true)
                    }}
                    onMarkFalsePositive={() => {
                      setSelectedSecret(secret)
                      setIsFalsePositiveDialogOpen(true)
                    }}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Raw Log */}
      {log.rawLog && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-foreground">Raw Log</CardTitle>
              <Button
                variant="outline"
                onClick={handleCopy}
                className="bg-muted/40 border-border text-foreground"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[600px] overflow-auto rounded-lg bg-background/70 p-4 text-sm text-foreground whitespace-pre-wrap border border-border">
              {log.rawLog}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Resolve Dialog */}
      <Dialog 
        open={isResolveDialogOpen} 
        onOpenChange={(open) => {
          // Always allow state changes, but prevent manual close during submission
          if (!open && !isSubmitting) {
            setIsResolveDialogOpen(false)
            setResolveNote("")
            setSelectedSecret(null)
          } else if (open) {
            setIsResolveDialogOpen(true)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Secret Detection</DialogTitle>
            <DialogDescription>
              Mark this secret detection as resolved. Add a note explaining how it was
              resolved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resolve-note">Resolution Note</Label>
              <Textarea
                id="resolve-note"
                value={resolveNote}
                onChange={(e) => setResolveNote(e.target.value)}
                placeholder="Describe how this secret was resolved..."
                className="bg-muted/40 border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsResolveDialogOpen(false)
                setResolveNote("")
                setSelectedSecret(null)
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleResolveSecret}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Resolving...
                </>
              ) : (
                "Resolve"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* False Positive Dialog */}
      <Dialog
        open={isFalsePositiveDialogOpen}
        onOpenChange={(open) => {
          // Always allow state changes, but prevent manual close during submission
          if (!open && !isSubmitting) {
            setIsFalsePositiveDialogOpen(false)
            setFalsePositiveReason("")
            setSelectedSecret(null)
          } else if (open) {
            setIsFalsePositiveDialogOpen(true)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark as False Positive</DialogTitle>
            <DialogDescription>
              Mark this secret detection as a false positive. Add a reason explaining why
              it's not a real secret.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="false-positive-reason">Reason</Label>
              <Textarea
                id="false-positive-reason"
                value={falsePositiveReason}
                onChange={(e) => setFalsePositiveReason(e.target.value)}
                placeholder="Explain why this is a false positive..."
                className="bg-muted/40 border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsFalsePositiveDialogOpen(false)
                setFalsePositiveReason("")
                setSelectedSecret(null)
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleMarkFalsePositive}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Marking...
                </>
              ) : (
                "Mark as False Positive"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SecretDetectionCard({
  secret,
  onResolve,
  onMarkFalsePositive,
}: {
  secret: SecretDetectionDto
  onResolve: () => void
  onMarkFalsePositive: () => void
}) {
  return (
    <Card className="border border-border bg-muted/20">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <SeverityBadge severity={secret.severity} />
              {secret.isResolved && (
                <Badge variant="secondary" className="text-xs">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Resolved
                </Badge>
              )}
              {secret.isFalsePositive && (
                <Badge variant="outline" className="text-xs">
                  <XCircle className="w-3 h-3 mr-1" />
                  False Positive
                </Badge>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {secret.secretType || "Unknown Secret Type"}
              </p>
              {secret.patternName && (
                <p className="text-xs text-muted-foreground">
                  Pattern: {secret.patternName}
                </p>
              )}
            </div>
            {secret.matchedValue && (
              <div>
                <p className="text-xs text-muted-foreground">Matched Value:</p>
                <p className="text-sm font-mono text-foreground bg-background/40 p-2 rounded border border-border">
                  {secret.matchedValue.substring(0, 100)}
                  {secret.matchedValue.length > 100 ? "..." : ""}
                </p>
              </div>
            )}
            {secret.lineNumber && (
              <p className="text-xs text-muted-foreground">
                Line {secret.lineNumber}
                {secret.columnStart &&
                  secret.columnEnd &&
                  `, Columns ${secret.columnStart}-${secret.columnEnd}`}
              </p>
            )}
            {secret.contextLine && (
              <div>
                <p className="text-xs text-muted-foreground">Context:</p>
                <pre className="text-xs font-mono text-foreground bg-background/40 p-2 rounded border border-border overflow-x-auto">
                  {secret.contextLine}
                </pre>
              </div>
            )}
            {secret.resolutionNote && (
              <div>
                <p className="text-xs text-muted-foreground">Resolution Note:</p>
                <p className="text-sm text-foreground">{secret.resolutionNote}</p>
              </div>
            )}
            {secret.falsePositiveReason && (
              <div>
                <p className="text-xs text-muted-foreground">False Positive Reason:</p>
                <p className="text-sm text-foreground">{secret.falsePositiveReason}</p>
              </div>
            )}
          </div>
          {!secret.isResolved && !secret.isFalsePositive && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onResolve}
                className="text-xs"
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Resolve
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onMarkFalsePositive}
                className="text-xs"
              >
                <XCircle className="w-3 h-3 mr-1" />
                False Positive
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}



