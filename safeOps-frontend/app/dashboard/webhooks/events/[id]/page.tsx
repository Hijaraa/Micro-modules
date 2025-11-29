"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Github, Gitlab, Server, ArrowLeft, Play, RefreshCw } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  getWebhookEventById,
  getWebhookEventMetadata,
  collectLogsFromWebhook,
} from "@/lib/services/webhook-events.service"
import type { WebhookEventResponse, WebhookEventMetadata } from "@/types/webhook-events.types"

export default function WebhookEventDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [event, setEvent] = useState<WebhookEventResponse | null>(null)
  const [metadata, setMetadata] = useState<WebhookEventMetadata | null>(null)
  const [loading, setLoading] = useState(true)
  const [collecting, setCollecting] = useState(false)

  const eventId = params.id as string

  useEffect(() => {
    loadEvent()
  }, [eventId])

  const loadEvent = async () => {
    try {
      setLoading(true)
      const [eventData, metadataData] = await Promise.all([
        getWebhookEventById(eventId),
        getWebhookEventMetadata(eventId),
      ])
      setEvent(eventData)
      setMetadata(metadataData)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load webhook event",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCollect = async () => {
    if (!event) return

    if (!event.runId && !event.pipelineId && !event.buildNumber) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "This webhook event doesn't have the required metadata to collect logs",
      })
      return
    }

    try {
      setCollecting(true)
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
      setCollecting(false)
    }
  }

  const getPlatformIcon = (platform?: string) => {
    switch (platform) {
      case "GITHUB_ACTIONS":
        return <Github className="h-5 w-5" />
      case "GITLAB_CI":
        return <Gitlab className="h-5 w-5" />
      case "JENKINS":
        return <Server className="h-5 w-5" />
      default:
        return null
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A"
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading webhook event...</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Webhook event not found</p>
          <Button
            onClick={() => router.push("/dashboard/webhooks/events")}
            className="mt-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Events
          </Button>
        </div>
      </div>
    )
  }

  const canCollect = () => {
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
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/webhooks/events")}
            className="bg-muted/40 border-border text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Webhook Event Details</h1>
            <p className="text-muted-foreground mt-1">Event ID: {event.eventId}</p>
          </div>
        </div>
        {canCollect() && (
          <Button
            onClick={handleCollect}
            disabled={collecting}
            className="bg-primary text-primary-foreground"
          >
            {collecting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Collecting...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Collect Logs
              </>
            )}
          </Button>
        )}
      </div>

      {/* Event Information */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            {getPlatformIcon(event.platform)}
            Event Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Platform</label>
              <div className="mt-1">
                <Badge variant="outline">{event.platform}</Badge>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Event Type</label>
              <div className="mt-1">
                <Badge variant="outline">{event.eventType}</Badge>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Repository</label>
              <div className="mt-1 font-mono text-sm">{event.repository || event.jobName || "N/A"}</div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Status</label>
              <div className="mt-1">
                <Badge variant={event.processed ? "default" : "destructive"}>
                  {event.processed ? "Processed" : "Pending"}
                </Badge>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Received At</label>
              <div className="mt-1 text-sm">{formatDate(event.receivedAt)}</div>
            </div>
            {event.processedAt && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Processed At</label>
                <div className="mt-1 text-sm">{formatDate(event.processedAt)}</div>
              </div>
            )}
            {event.retryCount > 0 && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Retry Count</label>
                <div className="mt-1 text-sm">{event.retryCount}</div>
              </div>
            )}
            {event.errorMessage && (
              <div className="col-span-2">
                <label className="text-sm font-medium text-red-400">Error Message</label>
                <div className="mt-1 text-sm text-red-400">{event.errorMessage}</div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Extracted Metadata */}
      {metadata && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">Extracted Metadata</CardTitle>
            <CardDescription className="text-muted-foreground">
              Information extracted from the webhook payload
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {event.runId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Run ID (GitHub)</label>
                  <div className="mt-1 font-mono text-sm">{event.runId}</div>
                </div>
              )}
              {event.owner && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Owner</label>
                  <div className="mt-1 text-sm">{event.owner}</div>
                </div>
              )}
              {event.repo && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Repository</label>
                  <div className="mt-1 text-sm">{event.repo}</div>
                </div>
              )}
              {event.pipelineId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Pipeline ID (GitLab)</label>
                  <div className="mt-1 font-mono text-sm">{event.pipelineId}</div>
                </div>
              )}
              {event.projectId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Project ID (GitLab)</label>
                  <div className="mt-1 font-mono text-sm">{event.projectId}</div>
                </div>
              )}
              {event.jobName && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Job Name (Jenkins)</label>
                  <div className="mt-1 text-sm">{event.jobName}</div>
                </div>
              )}
              {event.buildNumber && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Build Number (Jenkins)</label>
                  <div className="mt-1 font-mono text-sm">{event.buildNumber}</div>
                </div>
              )}
              {event.status && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <div className="mt-1">
                    <Badge variant="outline">{event.status}</Badge>
                  </div>
                </div>
              )}
              {event.workflowName && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Workflow Name</label>
                  <div className="mt-1 text-sm">{event.workflowName}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Full Metadata */}
      {metadata?.metadata && (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">Full Metadata</CardTitle>
            <CardDescription className="text-muted-foreground">
              Complete metadata extracted from webhook payload
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted/40 p-4 rounded-lg overflow-auto text-xs font-mono">
              {JSON.stringify(metadata.metadata, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

