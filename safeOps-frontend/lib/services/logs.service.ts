/**
 * Logs API Service
 * All API calls go through the API Gateway at http://localhost:9090
 */

import { API_BASE_URL } from '@/lib/api-config'
import type {
  ApiResponse,
  LogResponse,
  LogStats,
  CollectionRequest,
  UploadRequest,
  LogFilters,
  PaginationParams,
  JenkinsJob,
  Platform,
} from '@/types/logs.types'

const LOGS_API_BASE = `${API_BASE_URL}/api/logs`

type LogsSearchResponse = {
  items: LogResponse[]
  total: number
  page: number
  size: number
  hasNext?: boolean
  hasPrevious?: boolean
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

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...options.headers,
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  // Handle 401 Unauthorized
  if (response.status === 401) {
    localStorage.removeItem('token')
    window.location.href = '/auth'
    throw new Error('Session expired. Please login again.')
  }

  return response
}

/**
 * Extract data from API response
 */
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: `HTTP ${response.status}: ${response.statusText}`,
    }))
    throw new Error(error.message || 'Request failed')
  }

  const data: ApiResponse<T> = await response.json()
  return data.data
}

// ============================================
// LOG COLLECTION
// ============================================

/**
 * Collect GitHub Actions log
 * Backend: POST /api/logs/github/{owner}/{repo}/{runId} or POST /api/logs/github/{owner}/{repo}/recent
 */
export async function collectGitHubLogs(
  request: CollectionRequest
): Promise<LogResponse[]> {
  if (!request.owner || !request.repo) {
    throw new Error('Owner and repository are required')
  }

  let url: string
  if (request.collectRecent) {
    // Recent runs: POST /api/logs/github/{owner}/{repo}/recent?limit=10
    url = `${LOGS_API_BASE}/github/${encodeURIComponent(request.owner)}/${encodeURIComponent(request.repo)}/recent?limit=${request.limit || 10}`
  } else {
    // Single run: POST /api/logs/github/{owner}/{repo}/{runId}
    if (!request.runId) {
      throw new Error('Run ID is required for single run collection')
    }
    url = `${LOGS_API_BASE}/github/${encodeURIComponent(request.owner)}/${encodeURIComponent(request.repo)}/${request.runId}`
  }

  const response = await authenticatedFetch(url, {
    method: 'POST',
  })

  const result = await handleResponse<LogResponse | LogResponse[]>(response)
  
  // Backend returns single LogResponse for single run, List<LogResponse> for recent
  return Array.isArray(result) ? result : [result]
}

/**
 * Collect GitLab CI log
 * Backend: POST /api/logs/gitlab/{projectId}/{pipelineId} or POST /api/logs/gitlab/{projectId}/recent
 */
export async function collectGitLabLogs(
  request: CollectionRequest
): Promise<LogResponse[]> {
  if (!request.projectId) {
    throw new Error('Project ID is required')
  }

  let url: string
  if (request.collectRecent) {
    // Recent pipelines: POST /api/logs/gitlab/{projectId}/recent?limit=10
    url = `${LOGS_API_BASE}/gitlab/${request.projectId}/recent?limit=${request.limit || 10}`
  } else {
    // Single pipeline: POST /api/logs/gitlab/{projectId}/{pipelineId}
    if (!request.pipelineId) {
      throw new Error('Pipeline ID is required for single pipeline collection')
    }
    url = `${LOGS_API_BASE}/gitlab/${request.projectId}/${request.pipelineId}`
  }

  const response = await authenticatedFetch(url, {
    method: 'POST',
  })

  const result = await handleResponse<LogResponse | LogResponse[]>(response)
  
  // Backend returns single LogResponse for single pipeline, List<LogResponse> for recent
  return Array.isArray(result) ? result : [result]
}

/**
 * Collect Jenkins log
 * Backend: POST /api/logs/jenkins/{jobName}/{buildNumber} or POST /api/logs/jenkins/{jobName}/recent
 */
export async function collectJenkinsLogs(
  request: CollectionRequest
): Promise<LogResponse[]> {
  if (!request.jobName) {
    throw new Error('Job name is required')
  }

  let url: string
  if (request.collectRecent) {
    // Recent builds: POST /api/logs/jenkins/{jobName}/recent?limit=10
    url = `${LOGS_API_BASE}/jenkins/${encodeURIComponent(request.jobName)}/recent?limit=${request.limit || 10}`
  } else {
    // Single build: POST /api/logs/jenkins/{jobName}/{buildNumber}
    if (!request.buildNumber) {
      throw new Error('Build number is required for single build collection')
    }
    url = `${LOGS_API_BASE}/jenkins/${encodeURIComponent(request.jobName)}/${request.buildNumber}`
  }

  const response = await authenticatedFetch(url, {
    method: 'POST',
  })

  const result = await handleResponse<LogResponse | LogResponse[]>(response)
  
  // Backend returns single LogResponse for single build, List<LogResponse> for recent
  return Array.isArray(result) ? result : [result]
}

/**
 * Get Jenkins jobs list
 * Backend: GET /api/logs/jenkins/jobs returns List<String>
 */
export async function getJenkinsJobs(): Promise<JenkinsJob[]> {
  try {
    const url = `${LOGS_API_BASE}/jenkins/jobs`
    const response = await authenticatedFetch(url, {
      method: 'GET',
    })

    // Handle 404 or other errors gracefully
    if (!response.ok) {
      console.warn("Jenkins jobs endpoint not available, returning empty array")
      return []
    }

    // Backend returns List<String>, convert to JenkinsJob[]
    const jobNames = await handleResponse<string[]>(response)
    return jobNames.map(name => ({ name, url: '' }))
  } catch (error) {
    console.warn("Failed to fetch Jenkins jobs:", error)
    // Return empty array if endpoint doesn't exist or fails
    return []
  }
}

// ============================================
// LOG RETRIEVAL
// ============================================

/**
 * Get all logs with filters and pagination
 */
export async function getLogs(
  filters?: LogFilters,
  pagination?: PaginationParams
): Promise<{ logs: LogResponse[]; total: number; page: number; size: number }> {
  const params = new URLSearchParams()

  // Pagination & sorting
  params.set('page', String(pagination?.page ?? 0))
  params.set('size', String(pagination?.size ?? 20))
  params.set('sortBy', pagination?.sort ?? 'createdAt')
  params.set('direction', (pagination?.order ?? 'desc').toUpperCase())

  // Filters
  if (filters?.platform && filters.platform !== 'ALL') {
    params.set('platform', filters.platform)
  }
  if (filters?.status && filters.status !== 'ALL') {
    params.set('status', filters.status)
  }
  if (filters?.repository) {
    params.set('repository', filters.repository)
  }
  if (filters?.dateFrom) {
    const fromDate = new Date(filters.dateFrom)
    params.set('from', fromDate.toISOString())
  }
  if (filters?.dateTo) {
    const toDate = new Date(filters.dateTo)
    toDate.setHours(23, 59, 59, 999)
    params.set('to', toDate.toISOString())
  }

  const url = `${LOGS_API_BASE}?${params.toString()}`
  const response = await authenticatedFetch(url, { method: 'GET' })
  const data = await handleResponse<LogsSearchResponse>(response)

  return {
    logs: data.items ?? [],
    total: data.total ?? 0,
    page: data.page ?? 0,
    size: data.size ?? pagination?.size ?? 20,
  }
}

/**
 * Get logs by platform
 * Backend: GET /api/logs/platform/{platform} returns List<LogResponse> (not paginated)
 */
export async function getLogsByPlatform(
  platform: Platform
): Promise<LogResponse[]> {
  const result = await getLogs({ platform }, { page: 0, size: 200 })
  return result.logs
}

/**
 * Get logs by repository
 */
export async function getLogsByRepository(
  repository: string,
  pagination?: PaginationParams
): Promise<LogResponse[]> {
  const result = await getLogs({ repository }, pagination)
  return result.logs
}

/**
 * Get log by ID
 */
export async function getLogById(id: string): Promise<LogResponse> {
  const url = `${LOGS_API_BASE}/${id}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })

  return handleResponse<LogResponse>(response)
}

/**
 * Get log by external ID (run_id, pipeline_id, build_number)
 * Backend: GET /api/logs/external/{logId}
 */
export async function getLogByExternalId(
  logId: string
): Promise<LogResponse> {
  const url = `${LOGS_API_BASE}/external/${logId}`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })

  return handleResponse<LogResponse>(response)
}

// ============================================
// LOG MANAGEMENT
// ============================================

/**
 * Delete log by ID
 */
export async function deleteLog(id: string): Promise<void> {
  const url = `${LOGS_API_BASE}/${id}`
  const response = await authenticatedFetch(url, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: `HTTP ${response.status}: ${response.statusText}`,
    }))
    throw new Error(error.message || 'Failed to delete log')
  }
}

/**
 * Delete multiple logs
 */
export async function deleteLogs(ids: string[]): Promise<void> {
  const url = `${LOGS_API_BASE}/bulk`
  const response = await authenticatedFetch(url, {
    method: 'DELETE',
    body: JSON.stringify({ ids }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: `HTTP ${response.status}: ${response.statusText}`,
    }))
    throw new Error(error.message || 'Failed to delete logs')
  }
}

// ============================================
// STATISTICS
// ============================================

/**
 * Get log statistics
 * Backend: GET /api/logs/stats returns Map<String, Object>
 * We need to transform it to LogStats format
 */
export async function getLogStats(): Promise<LogStats> {
  const url = `${LOGS_API_BASE}/stats`
  const response = await authenticatedFetch(url, {
    method: 'GET',
  })

  const statsMap = await handleResponse<Record<string, number>>(response)

  // Transform backend Map to LogStats interface
  const githubTotal = statsMap.github_actions_total || 0
  const githubSuccess = statsMap.github_actions_success || 0
  const githubFailure = statsMap.github_actions_failure || 0

  const gitlabTotal = statsMap.gitlab_ci_total || 0
  const gitlabSuccess = statsMap.gitlab_ci_success || 0
  const gitlabFailure = statsMap.gitlab_ci_failure || 0

  const jenkinsTotal = statsMap.jenkins_total || 0
  const jenkinsSuccess = statsMap.jenkins_success || 0
  const jenkinsFailure = statsMap.jenkins_failure || 0

  const totalLogs = githubTotal + gitlabTotal + jenkinsTotal
  const totalSuccess = githubSuccess + gitlabSuccess + jenkinsSuccess
  const totalFailure = githubFailure + gitlabFailure + jenkinsFailure

  // Calculate rates
  const successRate = totalLogs > 0 ? (totalSuccess / totalLogs) * 100 : 0
  const failureRate = totalLogs > 0 ? (totalFailure / totalLogs) * 100 : 0

  // Calculate average duration (if available in stats, otherwise 0)
  const avgDuration = statsMap.avg_duration || 0

  return {
    github_actions_total: githubTotal,
    github_actions_success: githubSuccess,
    github_actions_failure: githubFailure,
    gitlab_ci_total: gitlabTotal,
    gitlab_ci_success: gitlabSuccess,
    gitlab_ci_failure: gitlabFailure,
    jenkins_total: jenkinsTotal,
    jenkins_success: jenkinsSuccess,
    jenkins_failure: jenkinsFailure,
    total_logs: totalLogs,
    success_rate: successRate,
    failure_rate: failureRate,
    avg_duration: avgDuration,
  }
}

// ============================================
// MANUAL UPLOAD
// ============================================

/**
 * Upload log manually
 */
export async function uploadLog(request: UploadRequest): Promise<LogResponse> {
  const url = `${LOGS_API_BASE}/upload`
  const response = await authenticatedFetch(url, {
    method: 'POST',
    body: JSON.stringify(request),
  })

  return handleResponse<LogResponse>(response)
}

