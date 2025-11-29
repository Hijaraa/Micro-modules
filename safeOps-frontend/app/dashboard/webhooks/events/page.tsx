"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Github, Gitlab, Server, RefreshCw, Play, Eye, CheckCircle, XCircle, Clock, Trash2, ArrowLeft, List, Grid, ChevronDown, ChevronRight } from "lucide-react"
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
  getGroupedWebhookEvents,
  getWebhookEventsByPlatform,
  getEventsForGroup,
  deleteWebhookGroup,
  deleteWebhookEvent,
  deleteAllWebhookEvents,
} from "@/lib/services/webhook-events.service"
import type { WebhookEventResponse, WebhookEventGroup, PlatformWebhookGroups } from "@/types/webhook-events.types"
import type { Platform } from "@/types/logs.types"

export default function WebhookEventsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [events, setEvents] = useState<WebhookEventResponse[]>([])
  const [groups, setGroups] = useState<WebhookEventGroup[]>([])
  const [platformGroups, setPlatformGroups] = useState<PlatformWebhookGroups[]>([])
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [groupEvents, setGroupEvents] = useState<WebhookEventResponse[]>([])
  const [groupEventsMap, setGroupEventsMap] = useState<Map<string, WebhookEventResponse[]>>(new Map())
  const [expandedPlatforms, setExpandedPlatforms] = useState<Set<Platform>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [collecting, setCollecting] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  const [viewMode, setViewMode] = useState<"groups" | "list">("groups")
  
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

  const loadPlatformGroups = useCallback(async () => {
    try {
      setLoading(true)
      const platform = platformFilter !== "ALL" ? platformFilter : undefined
      const result = await getWebhookEventsByPlatform(platform)
      setPlatformGroups(result)
      // Auto-expand all platforms initially
      const allPlatforms = new Set(result.map(p => p.platform))
      setExpandedPlatforms(allPlatforms)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load webhook events by platform",
      })
    } finally {
      setLoading(false)
    }
  }, [platformFilter, toast])

  const loadGroups = useCallback(async () => {
    try {
      setLoading(true)
      const platform = platformFilter !== "ALL" ? platformFilter : undefined
      const result = await getGroupedWebhookEvents(platform)
      setGroups(result)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load webhook groups",
      })
    } finally {
      setLoading(false)
    }
  }, [platformFilter, toast])

  const loadGroupEvents = useCallback(async (groupId: string, platform?: Platform, groupKey?: string) => {
    try {
      setLoading(true)
      const platformParam = platform || (platformFilter !== "ALL" ? platformFilter : undefined)
      const result = await getEventsForGroup(groupId, platformParam)
      const key = groupKey || groupId
      setGroupEventsMap(prev => {
        const newMap = new Map(prev)
        newMap.set(key, result)
        return newMap
      })
      setGroupEvents(result)
      setSelectedGroup(groupId)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load group events",
      })
    } finally {
      setLoading(false)
    }
  }, [platformFilter, toast])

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
    if (viewMode === "groups") {
      loadGroups()
    } else {
      loadEvents()
    }
    
    // Auto-refresh based on selected interval
    const intervalMs = parseInt(refreshInterval, 10)
    if (intervalMs > 0) {
      const interval = setInterval(() => {
        if (viewMode === "groups") {
          loadGroups()
        } else {
          loadEvents()
        }
      }, intervalMs)
      
      return () => clearInterval(interval)
    }
  }, [viewMode, loadGroups, loadEvents, refreshInterval, platformFilter])
  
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

  // Check if there are any failed events
  const hasFailedEvents = () => {
    if (viewMode === "groups") {
      if (selectedGroup) {
        // In group detail view, check groupEvents
        return groupEvents.some(event => event.errorMessage && event.errorMessage.length > 0)
      } else {
        // In groups view, check if any group has failed events
        return groups.some(group => group.failedCount > 0)
      }
    } else {
      // In list view, check events
      return events.some(event => event.errorMessage && event.errorMessage.length > 0)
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
      if (viewMode === "groups") {
        loadGroups()
      } else {
        loadEvents()
      }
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

  const handleDeleteGroup = async (groupId: string) => {
    if (!confirm("Are you sure you want to delete this entire group? This will delete all events in this group.")) {
      return
    }

    try {
      setLoading(true)
      const platform = platformFilter !== "ALL" ? platformFilter : undefined
      await deleteWebhookGroup(groupId, platform)
      toast({
        title: "Success",
        description: "Group deleted successfully",
      })
      loadGroups()
      if (selectedGroup === groupId) {
        setSelectedGroup(null)
        setGroupEvents([])
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete group",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event?")) {
      return
    }

    try {
      setLoading(true)
      await deleteWebhookEvent(eventId)
      toast({
        title: "Success",
        description: "Event deleted successfully",
      })
      if (selectedGroup) {
        loadGroupEvents(selectedGroup)
      } else if (viewMode === "groups") {
        loadGroups()
      } else {
        loadEvents()
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete event",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAll = async () => {
    const platformText = platformFilter !== "ALL" ? ` for ${platformFilter}` : ""
    if (!confirm(`Are you sure you want to delete ALL webhook events${platformText}? This action cannot be undone.`)) {
      return
    }

    try {
      setLoading(true)
      const platform = platformFilter !== "ALL" ? platformFilter : undefined
      await deleteAllWebhookEvents(platform)
      toast({
        title: "Success",
        description: `All webhook events${platformText} deleted successfully`,
      })
      if (viewMode === "groups") {
        loadGroups()
      } else {
        loadEvents()
      }
      if (selectedGroup) {
        setSelectedGroup(null)
        setGroupEvents([])
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete all events",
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
    // For GitHub Actions: Only show Collect for completed workflow_run events
    if (event.platform === "GITHUB_ACTIONS") {
      return (
        event.eventType === "workflow_run" &&
        event.runId &&
        event.status === "completed"
      )
    }
    
    // For GitLab: Only show Collect for completed Pipeline Hook events (not Job Hook or Push Hook)
    if (event.platform === "GITLAB_CI") {
      const isPipelineHook = event.eventType === "Pipeline Hook"
      const isCompleted = event.status && (
        event.status.toLowerCase() === "success" ||
        event.status.toLowerCase() === "failed" ||
        event.status.toLowerCase() === "canceled"
      )
      return isPipelineHook && event.pipelineId && isCompleted
    }
    
    // For Jenkins: Show Collect if build number exists (assuming it's completed when received)
    if (event.platform === "JENKINS") {
      return !!event.buildNumber
    }
    
    return false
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
            onClick={() => {
              if (viewMode === "groups") {
                loadGroups()
              } else {
                loadEvents()
              }
            }}
            disabled={loading}
            variant="outline"
            size="sm"
            className="bg-muted/40 border-border text-foreground"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setViewMode(viewMode === "groups" ? "list" : "groups")}
            variant="outline"
            size="sm"
            className="bg-muted/40 border-border text-foreground"
          >
            {viewMode === "groups" ? <List className="h-4 w-4 mr-2" /> : <Grid className="h-4 w-4 mr-2" />}
            {viewMode === "groups" ? "List View" : "Group View"}
          </Button>
          <Button
            onClick={handleRetryFailed}
            disabled={loading || !hasFailedEvents()}
            variant="outline"
            className="bg-muted/40 border-border text-foreground"
            title={!hasFailedEvents() ? "No failed webhooks found" : "Retry failed webhooks"}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Failed
          </Button>
          <Button
            onClick={handleDeleteAll}
            disabled={loading}
            variant="destructive"
            size="sm"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete All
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

      {/* Removed Platform View - Using simplified groups view instead */}
      {false && viewMode === "platforms" && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-foreground">Webhook Events by Platform</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Events organized by platform. Click to expand and see trigger groups, then events.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <WebhookEventTableSkeleton rows={5} />
            ) : platformGroups.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No webhook events found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {platformGroups.map((platformGroup) => {
                  const isPlatformExpanded = expandedPlatforms.has(platformGroup.platform)
                  
                  return (
                    <div key={platformGroup.platform} className="border border-border rounded-lg bg-muted/20">
                      {/* Platform Header */}
                      <div
                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                        onClick={() => {
                          const newExpanded = new Set(expandedPlatforms)
                          if (isPlatformExpanded) {
                            newExpanded.delete(platformGroup.platform)
                          } else {
                            newExpanded.add(platformGroup.platform)
                          }
                          setExpandedPlatforms(newExpanded)
                        }}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          {isPlatformExpanded ? (
                            <ChevronDown className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          )}
                          {getPlatformIcon(platformGroup.platform)}
                          <div>
                            <div className="font-semibold text-lg text-foreground">
                              {platformGroup.platform.replace("_", " ")}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {platformGroup.totalGroups} trigger groups • {platformGroup.totalEvents} total events
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Platform Groups (Nested) */}
                      {isPlatformExpanded && (
                        <div className="border-t border-border bg-card/50">
                          {platformGroup.groups.length === 0 ? (
                            <div className="p-4 text-center text-muted-foreground">
                              No trigger groups found
                            </div>
                          ) : (
                            <div className="space-y-2 p-2">
                              {platformGroup.groups.map((group) => {
                                const groupKey = `${platformGroup.platform}_${group.groupId}`
                                const isGroupExpanded = expandedGroups.has(groupKey)
                                
                                return (
                                  <div key={group.groupId} className="border border-border rounded bg-muted/10">
                                    {/* Group Header */}
                                    <div
                                      className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/20 transition-colors"
                                      onClick={async (e) => {
                                        e.stopPropagation()
                                        const newExpanded = new Set(expandedGroups)
                                        if (isGroupExpanded) {
                                          newExpanded.delete(groupKey)
                                        } else {
                                          newExpanded.add(groupKey)
                                          // Load events if not already loaded
                                          if (!groupEventsMap.has(groupKey)) {
                                            await loadGroupEvents(group.groupId, platformGroup.platform, groupKey)
                                          }
                                        }
                                        setExpandedGroups(newExpanded)
                                      }}
                                    >
                                      <div className="flex items-center gap-3 flex-1">
                                        {isGroupExpanded ? (
                                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                        ) : (
                                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                        )}
                                        <div className="flex-1">
                                          <div className="font-medium text-foreground">
                                            {group.repository || "Unknown Repository"}
                                          </div>
                                          <div className="text-xs text-muted-foreground flex items-center gap-4 mt-1">
                                            {group.pipelineId && <span>Pipeline: {group.pipelineId}</span>}
                                            {group.runId && <span>Run: {group.runId}</span>}
                                            {group.buildNumber && <span>Build: {group.buildNumber}</span>}
                                            <span>{group.eventCount} events</span>
                                            {group.status && (
                                              <Badge variant="outline" className="text-xs">
                                                {group.status}
                                              </Badge>
                                            )}
                                          </div>
                                        </div>
                                        <div className="flex gap-2">
                                          <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              handleDeleteGroup(group.groupId)
                                            }}
                                            className="bg-red-600 hover:bg-red-700"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Group Events (Nested) */}
                                    {isGroupExpanded && (() => {
                                      const events = groupEventsMap.get(groupKey) || []
                                      return events.length > 0 && (
                                        <div className="border-t border-border bg-card/30">
                                          <div className="p-3">
                                            <Table>
                                              <TableHeader>
                                                <TableRow>
                                                  <TableHead>Event Type</TableHead>
                                                  <TableHead>Status</TableHead>
                                                  <TableHead>Received At</TableHead>
                                                  <TableHead>Actions</TableHead>
                                                </TableRow>
                                              </TableHeader>
                                              <TableBody>
                                                {events.map((event) => (
                                                <TableRow key={event.id}>
                                                  <TableCell>
                                                    <Badge variant="outline">{event.eventType}</Badge>
                                                  </TableCell>
                                                  <TableCell>
                                                    <Badge variant={event.processed ? "default" : "destructive"}>
                                                      {event.processed ? "Processed" : "Pending"}
                                                    </Badge>
                                                  </TableCell>
                                                  <TableCell className="text-sm">
                                                    {formatDate(event.receivedAt)}
                                                  </TableCell>
                                                  <TableCell>
                                                    <div className="flex gap-2">
                                                      {canCollect(event) && (
                                                        <Button
                                                          size="sm"
                                                          variant="outline"
                                                          onClick={() => handleCollect(event)}
                                                          disabled={collecting === event.id}
                                                          className="bg-muted/40 border-border text-foreground"
                                                        >
                                                          {collecting === event.id ? (
                                                            <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                                          ) : (
                                                            <Play className="h-3 w-3 mr-1" />
                                                          )}
                                                          Collect
                                                        </Button>
                                                      )}
                                                      <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => router.push(`/dashboard/webhooks/events/${event.id}`)}
                                                        className="text-muted-foreground hover:text-foreground"
                                                      >
                                                        <Eye className="h-3 w-3" />
                                                      </Button>
                                                      <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleDeleteEvent(event.id)}
                                                        className="text-red-600 hover:text-red-700"
                                                      >
                                                        <Trash2 className="h-3 w-3" />
                                                      </Button>
                                                    </div>
                                                  </TableCell>
                                                </TableRow>
                                                ))}
                                              </TableBody>
                                            </Table>
                                          </div>
                                        </div>
                                      )
                                    })()}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Groups View - Nested List Structure */}
      {viewMode === "groups" && !selectedGroup && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-foreground">Webhook Events ({groups.length})</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Click on a group to see all events inside. Each group represents one webhook trigger (pipeline/run/build).
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <WebhookEventTableSkeleton rows={5} />
            ) : groups.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No webhook triggers found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => {
                  const groupKey = group.groupId
                  const isGroupExpanded = expandedGroups.has(groupKey)
                  
                  return (
                  <Card 
                    key={group.groupId} 
                    className="border border-border bg-card shadow-sm hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-4">
                      {/* Header Row: Platform, Repository, Date, Status, Actions */}
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {/* Expand/Collapse Button */}
                          <button
                            className="flex-shrink-0 p-1 hover:bg-muted rounded transition-colors"
                            onClick={async () => {
                              const newExpanded = new Set(expandedGroups)
                              if (isGroupExpanded) {
                                newExpanded.delete(groupKey)
                                setGroupEvents([])
                              } else {
                                newExpanded.add(groupKey)
                                if (!groupEventsMap.has(groupKey)) {
                                  await loadGroupEvents(group.groupId, group.platform, groupKey)
                                }
                              }
                              setExpandedGroups(newExpanded)
                            }}
                          >
                            {isGroupExpanded ? (
                              <ChevronDown className="h-5 w-5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            )}
                          </button>
                          
                          {/* Platform Icon */}
                          <div className="flex-shrink-0">
                            {getPlatformIcon(group.platform)}
                          </div>
                          
                          {/* Repository (Who) */}
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-foreground truncate">
                              {group.repository || "Unknown Repository"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {formatDate(group.firstReceivedAt)}
                            </div>
                          </div>
                          
                          {/* Status Badge */}
                          {group.status && (
                            <Badge 
                              variant="outline" 
                              className={`flex-shrink-0 ${
                                group.status.toLowerCase() === "success" || group.status.toLowerCase() === "completed" 
                                  ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800" 
                                  : group.status.toLowerCase() === "failed" 
                                  ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800"
                                  : group.status.toLowerCase() === "running"
                                  ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800"
                                  : "bg-muted/40"
                              }`}
                            >
                              {group.status}
                            </Badge>
                          )}
                          
                          {/* Event Count */}
                          <div className="text-sm font-medium text-muted-foreground flex-shrink-0">
                            {group.eventCount} {group.eventCount === 1 ? 'event' : 'events'}
                          </div>
                        </div>
                        
                        {/* Delete Group Button */}
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteGroup(group.groupId)
                          }}
                          className="flex-shrink-0 bg-red-600 hover:bg-red-700"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </Button>
                      </div>
                          
                      
                      {/* Events inside this group (shown when expanded) */}
                      {isGroupExpanded && (() => {
                        const events = groupEventsMap.get(groupKey) || []
                        return (
                          <div className="border-t border-border mt-4 pt-4">
                            {events.length === 0 ? (
                              <div className="text-center py-4 text-muted-foreground">
                                <RefreshCw className="h-4 w-4 animate-spin inline-block mr-2" />
                                Loading events...
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="w-[200px]">Event Type</TableHead>
                                      <TableHead className="w-[120px]">Status</TableHead>
                                      <TableHead className="w-[180px]">Received At</TableHead>
                                      <TableHead className="w-[200px]">Actions</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {events.map((event) => (
                                      <TableRow key={event.id} className="hover:bg-muted/50">
                                        <TableCell>
                                          <Badge variant="outline" className="font-mono text-xs">
                                            {event.eventType}
                                          </Badge>
                                        </TableCell>
                                        <TableCell>
                                          <Badge 
                                            variant={event.processed ? "default" : "destructive"}
                                            className={event.processed ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" : ""}
                                          >
                                            {event.processed ? "Processed" : "Pending"}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                          {formatDate(event.receivedAt)}
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex gap-2">
                                            {canCollect(event) && (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleCollect(event)}
                                                disabled={collecting === event.id}
                                                className="h-8 text-xs"
                                              >
                                                {collecting === event.id ? (
                                                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                                ) : (
                                                  <Play className="h-3 w-3 mr-1" />
                                                )}
                                                Collect
                                              </Button>
                                            )}
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() => router.push(`/dashboard/webhooks/events/${event.id}`)}
                                              className="h-8 w-8 p-0"
                                              title="View Details"
                                            >
                                              <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() => handleDeleteEvent(event.id)}
                                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                                              title="Delete Event"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </Button>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            )}
                          </div>
                        )
                      })()}
                    </CardContent>
                  </Card>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Group Events Detail View */}
      {viewMode === "groups" && selectedGroup && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSelectedGroup(null)
                    setGroupEvents([])
                  }}
                  className="bg-muted/40 border-border text-foreground"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Groups
                </Button>
                <div>
                  <CardTitle className="text-foreground">All Events in This Webhook Trigger ({groupEvents.length})</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Complete list of all webhook events received for this trigger (pipeline/run/build)
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <WebhookEventTableSkeleton rows={5} />
            ) : groupEvents.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No events found in this group</p>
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
                    {groupEvents.map((event) => (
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
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteEvent(event.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Events Table (List View) */}
      {viewMode === "list" && (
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
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteEvent(event.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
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
      )}
    </div>
  )
}

