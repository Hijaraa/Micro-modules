/**
 * Webhook Events API Service
 */

import { API_BASE_URL } from '@/lib/api-config'
import type { WebhookEventResponse, WebhookEventsResponse, WebhookEventMetadata, WebhookEventGroup, PlatformWebhookGroups } from '@/types/webhook-events.types'
import type { Platform } from '@/types/logs.types'

/**
 * Get authentication token from localStorage
 */
function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

/**
 * Make authenticated API request
 */
async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getAuthToken()

  if (!token) {
    throw new Error('Authentication required. Please login.')
  }

  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${token}`)
  headers.set('Content-Type', 'application/json')

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`)
  }

  return response
}

/**
 * Handle API response
 */
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()
  if (data.success === false) {
    throw new Error(data.message || 'Request failed')
  }
  return data.data as T
}

const WEBHOOK_EVENTS_API_BASE = `${API_BASE_URL}/api/webhooks`

/**
 * List webhook events with pagination and filters
 */
export async function getWebhookEvents(params?: {
  platform?: Platform
  processed?: boolean
  page?: number
  size?: number
  sortBy?: string
  direction?: 'ASC' | 'DESC'
}): Promise<WebhookEventsResponse> {
  const queryParams = new URLSearchParams()
  
  if (params?.platform) {
    queryParams.set('platform', params.platform)
  }
  if (params?.processed !== undefined) {
    queryParams.set('processed', String(params.processed))
  }
  if (params?.page !== undefined) {
    queryParams.set('page', String(params.page))
  }
  if (params?.size !== undefined) {
    queryParams.set('size', String(params.size))
  }
  if (params?.sortBy) {
    queryParams.set('sortBy', params.sortBy)
  }
  if (params?.direction) {
    queryParams.set('direction', params.direction)
  }

  const url = `${WEBHOOK_EVENTS_API_BASE}/events${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })
  
  return handleResponse<WebhookEventsResponse>(response)
}

/**
 * Get webhook event by ID
 */
export async function getWebhookEventById(id: string): Promise<WebhookEventResponse> {
  const response = await authenticatedFetch(`${WEBHOOK_EVENTS_API_BASE}/events/${id}`, {
    method: 'GET',
  })
  return handleResponse<WebhookEventResponse>(response)
}

/**
 * Get webhook event metadata
 */
export async function getWebhookEventMetadata(id: string): Promise<WebhookEventMetadata> {
  const response = await authenticatedFetch(`${WEBHOOK_EVENTS_API_BASE}/events/${id}/metadata`, {
    method: 'GET',
  })
  return handleResponse<WebhookEventMetadata>(response)
}

/**
 * Manually trigger log collection from a webhook event
 */
export async function collectLogsFromWebhook(id: string): Promise<any> {
  const response = await authenticatedFetch(`${WEBHOOK_EVENTS_API_BASE}/events/${id}/collect`, {
    method: 'POST',
  })
  return handleResponse<any>(response)
}

/**
 * Retry failed webhooks
 */
export async function retryFailedWebhooks(maxRetries: number = 3): Promise<void> {
  const response = await authenticatedFetch(`${WEBHOOK_EVENTS_API_BASE}/retry?maxRetries=${maxRetries}`, {
    method: 'POST',
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || 'Failed to retry webhooks')
  }
}

/**
 * Get webhook events grouped by platform, then by trigger
 * Structure: Platform -> Trigger Groups -> Events
 */
export async function getWebhookEventsByPlatform(platform?: Platform): Promise<PlatformWebhookGroups[]> {
  const queryParams = new URLSearchParams()
  if (platform) {
    queryParams.set('platform', platform)
  }
  
  const url = `${WEBHOOK_EVENTS_API_BASE}/events/by-platform${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })
  return handleResponse<PlatformWebhookGroups[]>(response)
}

/**
 * Get grouped webhook events (by pipeline/run/build)
 */
export async function getGroupedWebhookEvents(platform?: Platform): Promise<WebhookEventGroup[]> {
  const queryParams = new URLSearchParams()
  if (platform) {
    queryParams.set('platform', platform)
  }
  
  const url = `${WEBHOOK_EVENTS_API_BASE}/events/groups${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })
  return handleResponse<WebhookEventGroup[]>(response)
}

/**
 * Get events for a specific group
 */
export async function getEventsForGroup(groupId: string, platform?: Platform): Promise<WebhookEventResponse[]> {
  const queryParams = new URLSearchParams()
  if (platform) {
    queryParams.set('platform', platform)
  }
  
  const url = `${WEBHOOK_EVENTS_API_BASE}/events/groups/${groupId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })
  return handleResponse<WebhookEventResponse[]>(response)
}

/**
 * Delete all events in a group
 */
export async function deleteWebhookGroup(groupId: string, platform?: Platform): Promise<void> {
  const queryParams = new URLSearchParams()
  if (platform) {
    queryParams.set('platform', platform)
  }
  
  const url = `${WEBHOOK_EVENTS_API_BASE}/events/groups/${groupId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'DELETE',
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || 'Failed to delete group')
  }
}

/**
 * Delete a single webhook event
 */
export async function deleteWebhookEvent(id: string): Promise<void> {
  const response = await authenticatedFetch(`${WEBHOOK_EVENTS_API_BASE}/events/${id}`, {
    method: 'DELETE',
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || 'Failed to delete event')
  }
}

/**
 * Delete all webhook events
 */
export async function deleteAllWebhookEvents(platform?: Platform): Promise<void> {
  const queryParams = new URLSearchParams()
  if (platform) {
    queryParams.set('platform', platform)
  }
  
  const url = `${WEBHOOK_EVENTS_API_BASE}/events/all${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
  const response = await authenticatedFetch(url, {
    method: 'DELETE',
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || 'Failed to delete all events')
  }
}

