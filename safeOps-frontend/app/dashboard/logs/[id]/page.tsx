"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  Download,
  ExternalLink,
  Trash2,
  Copy,
  Search,
  Maximize2,
  ChevronLeft,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { PlatformIcon, getPlatformName } from "@/components/logs/PlatformIcon"
import { StatusBadge } from "@/components/logs/StatusBadge"
import { getLogById, deleteLog } from "@/lib/services/logs.service"
import { parseLogSections, type LogSection } from "@/lib/logs/parse-log"
import { LogViewer } from "@/components/logs/LogViewer"
import type { LogResponse, LogStatus } from "@/types/logs.types"

export default function LogDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [log, setLog] = useState<LogResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [fullScreen, setFullScreen] = useState(false)

  const logSections = useMemo<LogSection[]>(() => parseLogSections(log?.rawLog ?? ""), [log?.rawLog])
  const defaultTab: "structured" | "raw" = logSections.length ? "structured" : "raw"
  const [activeTab, setActiveTab] = useState<"structured" | "raw">(defaultTab)

  useEffect(() => {
    setActiveTab(logSections.length ? "structured" : "raw")
  }, [logSections.length])

  const copySection = async (section: LogSection) => {
    const text = [
      `=== ${section.title} ===`,
      ...section.metadata.map((entry) => `${entry.key}: ${entry.value}`),
      "",
      section.body,
    ]
      .filter(Boolean)
      .join("\n")

    try {
      await navigator.clipboard.writeText(text)
      toast({
        title: "Copied",
        description: `${section.title} copied to clipboard`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Unable to copy",
        description: error instanceof Error ? error.message : "Please try again",
      })
    }
  }

  const getSectionStatus = (section: LogSection) => {
    const statusEntry = section.metadata.find((entry) => entry.key.toLowerCase() === "status")
    return statusEntry?.value
  }

  const toLogStatus = (value?: string): LogStatus | undefined => {
    if (!value) return undefined
    const normalized = value.trim().toUpperCase()
    const allowed: LogStatus[] = ["SUCCESS", "FAILURE", "RUNNING", "CANCELLED", "PENDING", "SKIPPED", "UNKNOWN"]
    return (allowed as string[]).includes(normalized) ? (normalized as LogStatus) : undefined
  }

  const logId = params.id as string

  useEffect(() => {
    loadLog()
  }, [logId])

  const loadLog = async () => {
    try {
      setLoading(true)
      const data = await getLogById(logId)
      setLog(data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load log",
      })
      router.push("/dashboard/logs")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this log?")) return

    try {
      await deleteLog(logId)
      toast({
        title: "Success",
        description: "Log deleted successfully",
      })
      router.push("/dashboard/logs")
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
    if (!log || !log.rawLog) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No log content available to download",
      })
      return
    }
    const blob = new Blob([log.rawLog], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `log-${log.logId}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const formatDuration = (seconds?: number): string => {
    if (!seconds || Number.isNaN(seconds)) return "N/A"
    if (seconds < 60) return `${seconds} seconds`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (remainingSeconds === 0) return `${minutes} minute${minutes > 1 ? "s" : ""}`
    return `${minutes} minute${minutes > 1 ? "s" : ""} ${remainingSeconds} second${remainingSeconds > 1 ? "s" : ""}`
  }

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "N/A"
    return date.toLocaleString()
  }

  const getLogLines = () => {
    if (!log || !log.rawLog) return []
    const lines = log.rawLog.split("\n")
    if (!searchTerm) return lines
    return lines.filter((line) =>
      line.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }

  const logLines = getLogLines()
  const hasLogContent = Boolean(log?.rawLog && log.rawLog.trim().length)
  const noMatches = hasLogContent && !!searchTerm && logLines.length === 0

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
        <p className="text-slate-400">Log not found</p>
        <Button onClick={() => router.push("/dashboard/logs")} className="mt-4">
          Back to Logs
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/logs")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <PlatformIcon platform={log.platform} size={24} />
            <div>
              <h1 className="text-2xl font-bold text-foreground">{log.repository}</h1>
              <p className="text-sm text-muted-foreground">
                {getPlatformName(log.platform)} • {log.branch || "N/A"}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleDownload}
            className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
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
        <StatusBadge status={log.status} />
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">Author: {log.author || "N/A"}</span>
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">
          Duration: {formatDuration(log.duration)}
        </span>
        <span className="text-muted-foreground">•</span>
        <span className="text-sm text-foreground">
          Started: {formatDate(log.startedAt)}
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
              <p className="text-foreground font-mono break-all">{log.id}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Platform</p>
              <p className="text-foreground">{getPlatformName(log.platform)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Repository</p>
              <p className="text-foreground font-mono break-all">{log.repository}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Branch</p>
              <p className="text-foreground">{log.branch || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Commit</p>
              <p className="text-foreground font-mono">{log.commit?.substring(0, 7) || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Author</p>
              <p className="text-foreground">{log.author || "N/A"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <StatusBadge status={log.status} className="mt-1" />
            </div>
            {log.workflowName && (
              <div>
                <p className="text-muted-foreground">Workflow</p>
                <p className="text-foreground">{log.workflowName}</p>
              </div>
            )}
            {log.jobName && (
              <div>
                <p className="text-muted-foreground">Job</p>
                <p className="text-foreground">{log.jobName}</p>
              </div>
            )}
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="text-foreground">{formatDuration(log.duration)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Started At</p>
              <p className="text-foreground">{formatDate(log.startedAt)}</p>
            </div>
            {log.completedAt && (
              <div>
                <p className="text-muted-foreground">Completed At</p>
                <p className="text-foreground">{formatDate(log.completedAt)}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Log Content */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle className="text-foreground">Log Content</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleCopy}
                className="bg-muted/40 border-border text-foreground"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Raw
              </Button>
              <Button
                variant="outline"
                onClick={() => setFullScreen(!fullScreen)}
                className="bg-muted/40 border-border text-foreground"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {activeTab === "raw" && (
            <div className="relative w-full lg:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
              <Input
                placeholder="Search in raw log..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-muted/40 border-border text-foreground"
              />
            </div>
          )}
        </CardHeader>
        <CardContent>
          {!hasLogContent ? (
            <div className="bg-muted/40 border border-border rounded-lg p-6 text-center text-muted-foreground">
              No log content available
            </div>
          ) : (
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as "structured" | "raw")}
              defaultValue={defaultTab}
              className="w-full"
            >
              <TabsList className="w-full justify-start bg-muted/40">
                <TabsTrigger value="structured" disabled={!logSections.length}>
                  Structured
                </TabsTrigger>
                <TabsTrigger value="raw">Raw</TabsTrigger>
              </TabsList>

              <TabsContent value="structured" className="mt-4 space-y-4">
                {logSections.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No structured metadata detected for this log.</p>
                ) : (
                  <Accordion type="multiple" className="space-y-3">
                    {logSections.map((section) => {
                      const statusValue = getSectionStatus(section)
                      const displayStatus = toLogStatus(statusValue)
                      const stageLabel = section.metadata.find((entry) => entry.key.toLowerCase() === "stage")?.value
                      return (
                        <AccordionItem
                          key={section.id}
                          value={section.id}
                          className="rounded-2xl border border-border bg-muted/20 px-4"
                        >
                          <div className="flex items-center gap-2">
                            <AccordionTrigger className="flex-1 pl-0 pr-2 py-3 text-left">
                              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="font-semibold text-foreground">{section.title}</p>
                                  {statusValue && (
                                    <span className="text-xs text-muted-foreground">Status: {statusValue}</span>
                                  )}
                                  {stageLabel && (
                                    <Badge variant="secondary" className="mt-1">
                                      {stageLabel}
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {displayStatus && <StatusBadge status={displayStatus} />}
                                </div>
                              </div>
                            </AccordionTrigger>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-primary shrink-0"
                              onClick={(event) => {
                                event.stopPropagation()
                                copySection(section)
                              }}
                              title="Copy section"
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                          <AccordionContent className="space-y-4">
                            {section.metadata.length > 0 && (
                              <dl className="grid gap-4 sm:grid-cols-2">
                                {section.metadata.map((entry) => (
                                  <div key={`${section.id}-${entry.key}`} className="rounded-lg bg-background/40 p-3">
                                    <dt className="text-xs uppercase text-muted-foreground tracking-wide">
                                      {entry.key}
                                    </dt>
                                    <dd className="text-sm font-mono text-foreground">{entry.value || "—"}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                            {section.body && (
                              <pre className="max-h-[320px] overflow-auto rounded-lg bg-background/70 p-4 text-sm text-foreground whitespace-pre-wrap border border-border">
                                {section.body}
                              </pre>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      )
                    })}
                  </Accordion>
                )}
              </TabsContent>

              <TabsContent value="raw" className="mt-4 space-y-2">
                {noMatches ? (
                  <p className="text-muted-foreground">No matching lines found</p>
                ) : (
                  <LogViewer
                    rawLog={log?.rawLog || ""}
                    platform={log?.platform || "GITHUB_ACTIONS"}
                    fullScreen={fullScreen}
                    onCopy={handleCopy}
                    onDownload={handleDownload}
                    onFullScreen={() => setFullScreen(!fullScreen)}
                  />
                )}
                {searchTerm && (
                  <p className="text-sm text-muted-foreground">
                    Found {logLines.length} matching line{logLines.length !== 1 ? "s" : ""}
                  </p>
                )}
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

