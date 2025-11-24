/**
 * Log Collection Module - TypeScript Types
 */

export type Platform = 'GITHUB_ACTIONS' | 'GITLAB_CI' | 'JENKINS'

export type LogStatus = 'SUCCESS' | 'FAILURE' | 'RUNNING' | 'CANCELLED' | 'PENDING' | 'SKIPPED' | 'UNKNOWN'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  timestamp?: string
}

export interface LogResponse {
  id: string
  logId: string
  platform: Platform
  repository: string
  branch: string
  commit: string
  author: string
  status: LogStatus
  workflowName?: string
  jobName?: string
  rawLog?: string
  duration?: number // seconds
  startedAt?: string // ISO datetime
  completedAt?: string
  createdAt?: string
  metadata?: Record<string, any>
  processed?: boolean
  triggeredBy?: string
}

export interface LogStats {
  github_actions_total: number
  github_actions_success: number
  github_actions_failure: number
  gitlab_ci_total: number
  gitlab_ci_success: number
  gitlab_ci_failure: number
  jenkins_total: number
  jenkins_success: number
  jenkins_failure: number
  total_logs: number
  success_rate: number
  failure_rate: number
  avg_duration: number
}

export interface CollectionRequest {
  // GitHub
  owner?: string
  repo?: string
  runId?: number
  collectRecent?: boolean
  limit?: number

  // GitLab
  projectId?: number
  pipelineId?: number

  // Jenkins
  jobName?: string
  buildNumber?: number
}

export interface UploadRequest {
  logId: string
  platform: Platform
  repository: string
  branch?: string
  commit?: string
  author?: string
  status: LogStatus
  workflowName?: string
  jobName?: string
  rawLog: string
  duration?: number
  startedAt: string
  completedAt?: string
}

export interface LogFilters {
  platform?: Platform | 'ALL'
  status?: LogStatus | 'ALL'
  repository?: string
  dateFrom?: string
  dateTo?: string
}

export interface PaginationParams {
  page: number
  size: number
  sort?: string
  order?: 'asc' | 'desc'
}

export interface JenkinsJob {
  name: string
  url: string
}

