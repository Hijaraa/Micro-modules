/**
 * Webhook Events - TypeScript Types
 */

import type { Platform } from './logs.types'

export interface WebhookEventResponse {
  id: string
  eventId: string
  platform: Platform
  eventType: string
  repository?: string
  processed: boolean
  receivedAt: string
  processedAt?: string
  errorMessage?: string
  retryCount: number
  
  // Extracted metadata
  metadata?: Record<string, any>
  
  // Platform-specific extracted fields
  runId?: string          // GitHub run ID
  owner?: string          // GitHub owner
  repo?: string           // GitHub repo name
  pipelineId?: number     // GitLab pipeline ID
  projectId?: number      // GitLab project ID
  jobName?: string        // Jenkins job name
  buildNumber?: number    // Jenkins build number
  status?: string         // Workflow/pipeline/build status
  workflowName?: string   // Workflow/pipeline name
}

export interface WebhookEventsResponse {
  items: WebhookEventResponse[]
  total: number
  page: number
  size: number
  hasNext?: boolean
  hasPrevious?: boolean
}

export interface WebhookEventMetadata {
  id: string
  eventId: string
  platform: Platform
  eventType: string
  repository?: string
  metadata?: Record<string, any>
  runId?: string
  owner?: string
  repo?: string
  pipelineId?: number
  projectId?: number
  jobName?: string
  buildNumber?: number
  status?: string
  workflowName?: string
  processed: boolean
  receivedAt: string
}

export interface WebhookEventGroup {
  groupId: string
  platform: Platform
  repository?: string
  status?: string
  workflowName?: string
  firstReceivedAt: string
  lastReceivedAt: string
  eventCount: number
  pipelineId?: number
  runId?: string
  buildNumber?: number
  jobName?: string
  processedCount: number
  failedCount: number
  pendingCount: number
}

export interface PlatformWebhookGroups {
  platform: Platform
  totalGroups: number
  totalEvents: number
  groups: WebhookEventGroup[]
}

