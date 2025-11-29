"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Github, Gitlab, Server, RefreshCw, Play, Eye, CheckCircle, XCircle, Clock } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { WebhookEventTableSkeleton } from "@/components/ui/skeletons"
import {
  getWebhookEvents,
  collectLogsFromWebhook,
  retryFailedWebhooks,
} from "@/lib/services/webhook-events.service"
import type { WebhookEventResponse } from "@/types/webhook-events.types"
import type { Platform } from "@/types/logs.types"

export default function WebhookEventsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [events, setEvents] = useState<WebhookEventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [collecting, setCollecting] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  
  // Filters
  const [platformFilter, setPlatformFilter] = useState<Platform | "ALL">("ALL")
  const [processedFilter, setProcessedFilter] = useState<string>("ALL")
  
  // Refresh interval options (in milliseconds)
  const refreshIntervalOptions = [
    { value: "5000", label: "5 seconds" },
    { value: "10000", label: "10 seconds" },
    { value: "20000", label: "20 seconds" },
    { value: "86400000", label: "1 day" },
    { value: "259200000", label: "3 days" },
  ]
  
  // Get refresh interval from localStorage or default to 5 seconds
  // Start with default to avoid hydration mismatch
  const [refreshInterval, setRefreshInterval] = useState<string>("5000")
  const [mounted, setMounted] = useState(false)
  
  // Load from localStorage after mount (client-side only)
  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem("webhook-events-refresh-interval")
    if (stored) {
      setRefreshInterval(stored)
    }
  }, [])

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true)
      const result = await getWebhookEvents({
        platform: platformFilter !== "ALL" ? platformFilter : undefined,
        processed: processedFilter !== "ALL" ? processedFilter === "true" : undefined,
        page,
        size,
        sortBy: "receivedAt",
        direction: "DESC",
      })
      setEvents(result.items)
      setTotal(result.total)
      setHasNext(result.hasNext ?? false)
      setHasPrevious(result.hasPrevious ?? false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load webhook events",
      })
    } finally {
      setLoading(false)
    }
  }, [page, size, platformFilter, processedFilter, toast])

  useEffect(() => {
    loadEvents()
    
    // Auto-refresh based on selected interval
    const intervalMs = parseInt(refreshInterval, 10)
    if (intervalMs > 0) {
      const interval = setInterval(() => {
        loadEvents()
      }, intervalMs)
      
      return () => clearInterval(interval)
    }
  }, [loadEvents, refreshInterval])
  
  const handleRefreshIntervalChange = (value: string) => {
    setRefreshInterval(value)
    if (typeof window !== "undefined") {
      localStorage.setItem("webhook-events-refresh-interval", value)
    }
  }
  
  const getRefreshIntervalLabel = () => {
    // During SSR or before mount, return default
    if (!mounted) return "5 seconds"
    const option = refreshIntervalOptions.find(opt => opt.value === refreshInterval)
    return option ? option.label : "5 seconds"
  }

  const handleCollect = async (event: WebhookEventResponse) => {
    if (!event.runId && !event.pipelineId && !event.buildNumber) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "This webhook event doesn't have the required metadata to collect logs",
      })
      return
    }

    try {
      setCollecting(event.id)
      const log = await collectLogsFromWebhook(event.id)
      toast({
        title: "Success",
        description: "Logs collected successfully",
      })
      router.push(`/dashboard/logs/${log.id}`)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to collect logs",
      })
    } finally {
      setCollecting(null)
    }
  }

  const handleRetryFailed = async () => {
    try {
      setLoading(true)
      await retryFailedWebhooks(3)
      toast({
        title: "Success",
        description: "Failed webhooks retry initiated",
      })
      loadEvents()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to retry webhooks",
      })
    } finally {
      setLoading(false)
    }
  }

  const getPlatformIcon = (platform: Platform) => {
    switch (platform) {
      case "GITHUB_ACTIONS":
        return <Github className="h-4 w-4" />
      case "GITLAB_CI":
        return <Gitlab className="h-4 w-4" />
      case "JENKINS":
        return <Server className="h-4 w-4" />
      default:
        return null
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A"
    return new Date(dateString).toLocaleString()
  }

  const canCollect = (event: WebhookEventResponse) => {
    return (
      (event.platform === "GITHUB_ACTIONS" && event.runId) ||
      (event.platform === "GITLAB_CI" && event.pipelineId) ||
      (event.platform === "JENKINS" && event.buildNumber)
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Webhook Events</h1>
          <p className="text-muted-foreground mt-1">
            View and manage webhook events received from CI/CD platforms
            <span className="ml-2 text-xs">(Auto-refreshing every {getRefreshIntervalLabel()})</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={loadEvents}
            disabled={loading}
            variant="outline"
            size="sm"
            className="bg-muted/40 border-border text-foreground"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={handleRetryFailed}
            disabled={loading}
            variant="outline"
            className="bg-muted/40 border-border text-foreground"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Failed
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Platform</label>
              <Select
                value={platformFilter}
                onValueChange={(value) => {
                  setPlatformFilter(value as Platform | "ALL")
                  setPage(0)
                }}
              >
                <SelectTrigger className="bg-muted/40 border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Platforms</SelectItem>
                  <SelectItem value="GITHUB_ACTIONS">GitHub Actions</SelectItem>
                  <SelectItem value="GITLAB_CI">GitLab CI</SelectItem>
                  <SelectItem value="JENKINS">Jenkins</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Status</label>
              <Select
                value={processedFilter}
                onValueChange={(value) => {
                  setProcessedFilter(value)
                  setPage(0)
                }}
              >
                <SelectTrigger className="bg-muted/40 border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  <SelectItem value="true">Processed</SelectItem>
                  <SelectItem value="false">Unprocessed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Page Size</label>
              <Select
                value={String(size)}
                onValueChange={(value) => {
                  setSize(Number(value))
                  setPage(0)
                }}
              >
                <SelectTrigger className="bg-muted/40 border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Auto-Refresh</label>
              <Select
                value={refreshInterval}
                onValueChange={handleRefreshIntervalChange}
              >
                <SelectTrigger className="bg-muted/40 border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {refreshIntervalOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Events Table */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-foreground">Events ({total})</CardTitle>
              <CardDescription className="text-muted-foreground">
                Webhook events received from your CI/CD platforms
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {events.filter(e => e.platform === "GITHUB_ACTIONS").length > 0 && (
                <Badge variant="outline" className="bg-muted/40">
                  <Github className="h-3 w-3 mr-1" />
                  GitHub: {events.filter(e => e.platform === "GITHUB_ACTIONS").length}
                </Badge>
              )}
              {events.filter(e => e.platform === "GITLAB_CI").length > 0 && (
                <Badge variant="outline" className="bg-muted/40">
                  <Gitlab className="h-3 w-3 mr-1" />
                  GitLab: {events.filter(e => e.platform === "GITLAB_CI").length}
                </Badge>
              )}
              {events.filter(e => e.platform === "JENKINS").length > 0 && (
                <Badge variant="outline" className="bg-muted/40">
                  <Server className="h-3 w-3 mr-1" />
                  Jenkins: {events.filter(e => e.platform === "JENKINS").length}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <WebhookEventTableSkeleton rows={5} />
          ) : events.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No webhook events found</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Platform</TableHead>
                    <TableHead>Event Type</TableHead>
                    <TableHead>Repository</TableHead>
                    <TableHead>Metadata</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Received At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getPlatformIcon(event.platform)}
                          <span className="text-sm">{event.platform.replace("_", " ")}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{event.eventType}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {event.repository || event.jobName || "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="text-xs space-y-1">
                          {event.runId && (
                            <div>
                              <span className="text-muted-foreground">Run ID:</span> {event.runId}
                            </div>
                          )}
                          {event.pipelineId && (
                            <div>
                              <span className="text-muted-foreground">Pipeline:</span> {event.pipelineId}
                            </div>
                          )}
                          {event.buildNumber && (
                            <div>
                              <span className="text-muted-foreground">Build:</span> {event.buildNumber}
                            </div>
                          )}
                          {event.status && (
                            <div>
                              <span className="text-muted-foreground">Status:</span> {event.status}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {event.processed ? (
                          <Badge variant="default" className="bg-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Processed
                          </Badge>
                        ) : event.errorMessage ? (
                          <Badge variant="destructive">
                            <XCircle className="h-3 w-3 mr-1" />
                            Failed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                            <Clock className="h-3 w-3 mr-1" />
                            Pending
                          </Badge>
                        )}
                        {event.errorMessage && (
                          <div className="text-xs text-red-400 mt-1" title={event.errorMessage}>
                            {event.errorMessage.length > 50 
                              ? event.errorMessage.substring(0, 50) + '...' 
                              : event.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(event.receivedAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.push(`/dashboard/webhooks/events/${event.id}`)}
                            className="bg-muted/40 border-border text-foreground"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          {canCollect(event) && (
                            <Button
                              size="sm"
                              onClick={() => handleCollect(event)}
                              disabled={collecting === event.id}
                              className="bg-primary text-primary-foreground"
                            >
                              {collecting === event.id ? (
                                <>
                                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                  Collecting...
                                </>
                              ) : (
                                <>
                                  <Play className="h-3 w-3 mr-1" />
                                  Collect
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Showing {page * size + 1} to {Math.min((page + 1) * size, total)} of {total} events
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={!hasPrevious || loading}
                    className="bg-muted/40 border-border text-foreground"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={!hasNext || loading}
                    className="bg-muted/40 border-border text-foreground"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

