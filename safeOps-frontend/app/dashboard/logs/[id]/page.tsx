"use client"

import { useState, useEffect } from "react"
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
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { PlatformIcon, getPlatformName } from "@/components/logs/PlatformIcon"
import { StatusBadge } from "@/components/logs/StatusBadge"
import { getLogById, deleteLog } from "@/lib/services/logs.service"
import type { LogResponse } from "@/types/logs.types"

export default function LogDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [log, setLog] = useState<LogResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [fullScreen, setFullScreen] = useState(false)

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

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds} seconds`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (remainingSeconds === 0) return `${minutes} minute${minutes > 1 ? "s" : ""}`
    return `${minutes} minute${minutes > 1 ? "s" : ""} ${remainingSeconds} second${remainingSeconds > 1 ? "s" : ""}`
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString()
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
            className="text-slate-300"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <PlatformIcon platform={log.platform} size={24} />
            <div>
              <h1 className="text-2xl font-bold text-white">{log.repository}</h1>
              <p className="text-sm text-slate-400">
                {getPlatformName(log.platform)} • {log.branch || "N/A"}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleDownload}
            className="bg-slate-800/50 border-blue-900/30"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button
            variant="outline"
            onClick={handleDelete}
            className="bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center gap-4 p-4 border rounded-lg bg-slate-900/50 border-blue-900/30">
        <StatusBadge status={log.status} />
        <span className="text-slate-400">•</span>
        <span className="text-slate-300 text-sm">Author: {log.author || "N/A"}</span>
        <span className="text-slate-400">•</span>
        <span className="text-slate-300 text-sm">
          Duration: {formatDuration(log.duration)}
        </span>
        <span className="text-slate-400">•</span>
        <span className="text-slate-300 text-sm">
          Started: {formatDate(log.startedAt)}
        </span>
      </div>

      {/* Metadata Card */}
      <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-slate-400">Log ID</p>
              <p className="text-white font-mono">{log.id}</p>
            </div>
            <div>
              <p className="text-slate-400">Platform</p>
              <p className="text-white">{getPlatformName(log.platform)}</p>
            </div>
            <div>
              <p className="text-slate-400">Repository</p>
              <p className="text-white font-mono">{log.repository}</p>
            </div>
            <div>
              <p className="text-slate-400">Branch</p>
              <p className="text-white">{log.branch || "N/A"}</p>
            </div>
            <div>
              <p className="text-slate-400">Commit</p>
              <p className="text-white font-mono">{log.commit?.substring(0, 7) || "N/A"}</p>
            </div>
            <div>
              <p className="text-slate-400">Author</p>
              <p className="text-white">{log.author || "N/A"}</p>
            </div>
            <div>
              <p className="text-slate-400">Status</p>
              <StatusBadge status={log.status} className="mt-1" />
            </div>
            {log.workflowName && (
              <div>
                <p className="text-slate-400">Workflow</p>
                <p className="text-white">{log.workflowName}</p>
              </div>
            )}
            {log.jobName && (
              <div>
                <p className="text-slate-400">Job</p>
                <p className="text-white">{log.jobName}</p>
              </div>
            )}
            <div>
              <p className="text-slate-400">Duration</p>
              <p className="text-white">{formatDuration(log.duration)}</p>
            </div>
            <div>
              <p className="text-slate-400">Started At</p>
              <p className="text-white">{formatDate(log.startedAt)}</p>
            </div>
            {log.completedAt && (
              <div>
                <p className="text-slate-400">Completed At</p>
                <p className="text-white">{formatDate(log.completedAt)}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Log Content */}
      <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white">Log Content</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
                <Input
                  placeholder="Search in log..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64 bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>
              <Button
                variant="outline"
                onClick={handleCopy}
                className="bg-slate-800/50 border-blue-900/30"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
              <Button
                variant="outline"
                onClick={() => setFullScreen(!fullScreen)}
                className="bg-slate-800/50 border-blue-900/30"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
          <CardContent>
            {!log.rawLog ? (
              <div className="bg-slate-950 border border-blue-900/30 rounded-lg p-4 text-center">
                <p className="text-slate-400">No log content available</p>
              </div>
            ) : (
              <>
                <div
                  className={`bg-slate-950 border border-blue-900/30 rounded-lg p-4 font-mono text-sm overflow-auto ${
                    fullScreen ? "fixed inset-4 z-50" : "max-h-[600px]"
                  }`}
                >
                  {logLines.length === 0 ? (
                    <p className="text-slate-400">No matching lines found</p>
                  ) : (
                    <pre className="text-slate-300 whitespace-pre-wrap">
                      {logLines.map((line, index) => (
                        <div
                          key={index}
                          className={`hover:bg-slate-800/50 px-2 py-0.5 ${
                            searchTerm && line.toLowerCase().includes(searchTerm.toLowerCase())
                              ? "bg-yellow-500/10"
                              : ""
                          }`}
                        >
                          <span className="text-slate-500 mr-4 select-none">
                            {String(index + 1).padStart(4, " ")}
                          </span>
                          {line || " "}
                        </div>
                      ))}
                    </pre>
                  )}
                </div>
                {searchTerm && (
                  <p className="text-sm text-slate-400 mt-2">
                    Found {logLines.length} matching line{logLines.length !== 1 ? "s" : ""}
                  </p>
                )}
              </>
            )}
          </CardContent>
      </Card>
    </div>
  )
}

