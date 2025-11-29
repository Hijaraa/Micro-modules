/**
 * Webhook Configuration API Service
 */

import { API_BASE_URL } from '@/lib/api-config'

export interface WebhookConfig {
  id?: string
  baseUrl: string
  githubSecret: string
  gitlabSecret: string
  jenkinsSecret: string
  createdAt?: string
  updatedAt?: string
}

export interface WebhookUrls {
  github: string
  gitlab: string
  jenkins: string
}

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

const WEBHOOK_CONFIG_API_BASE = `${API_BASE_URL}/api/webhooks/config`

/**
 * Get webhook configuration
 */
export async function getWebhookConfig(): Promise<WebhookConfig> {
  const response = await authenticatedFetch(`${WEBHOOK_CONFIG_API_BASE}`, {
    method: 'GET',
  })
  return handleResponse<WebhookConfig>(response)
}

/**
 * Update base URL
 */
export async function updateBaseUrl(baseUrl: string): Promise<string> {
  const response = await authenticatedFetch(`${WEBHOOK_CONFIG_API_BASE}/base-url`, {
    method: 'PUT',
    body: JSON.stringify({ baseUrl }),
  })
  return handleResponse<string>(response)
}

/**
 * Regenerate secret for a platform
 */
export async function regenerateSecret(platform: 'github' | 'gitlab' | 'jenkins'): Promise<string> {
  const response = await authenticatedFetch(`${WEBHOOK_CONFIG_API_BASE}/regenerate-secret/${platform}`, {
    method: 'POST',
  })
  return handleResponse<string>(response)
}

/**
 * Update secret for a platform (set custom value)
 */
export async function updateSecret(platform: 'github' | 'gitlab' | 'jenkins', secret: string): Promise<string> {
  const response = await authenticatedFetch(`${WEBHOOK_CONFIG_API_BASE}/secret/${platform}`, {
    method: 'PUT',
    body: JSON.stringify({ secret }),
  })
  return handleResponse<string>(response)
}

/**
 * Get webhook URLs
 */
export async function getWebhookUrls(): Promise<WebhookUrls> {
  const response = await authenticatedFetch(`${WEBHOOK_CONFIG_API_BASE}/urls`, {
    method: 'GET',
  })
  return handleResponse<WebhookUrls>(response)
}

