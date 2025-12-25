/**
 * Log Analysis Service - Types
 * Mirrors the FastAPI Swagger/OpenAPI contract.
 */

export type SeverityLevel = "low" | "medium" | "high" | "critical" | string

export type ErrorClassification =
  | "CONFIG_ERROR"
  | "DEPENDENCY_ERROR"
  | "NETWORK_ERROR"
  | "CREDENTIALS_ERROR"
  | "TEST_FAILURE"
  | "LINT_ERROR"
  | "INFRASTRUCTURE_ERROR"
  | "TIMEOUT"
  | "LOG_SURGEON_DETECTED_ERROR"
  | "UNKNOWN"
  | "NONE"
  | string

export interface DiagnosticModel {
  classification: ErrorClassification
  root_cause: string
  severity: SeverityLevel
  fix_suggestions: string[]
}

export interface BehavioralChange {
  metric?: string
  current?: number
  expected?: number
  deviation?: number
  type?: string
  [key: string]: any
}

export interface BehavioralAnalysisModel {
  is_anomaly: boolean
  anomaly_score: number
  detected_issues: string[]
  behavioral_changes: BehavioralChange[]
}

export interface MetricsModel {
  duration_seconds: number
  error_count: number
  warning_count: number
  step_count: number
  network_calls: number
  download_size_mb: number
  cpu_usage: number
  memory_usage_mb: number
  error_classification: ErrorClassification
  severity: SeverityLevel
  has_failure: boolean
  [key: string]: any
}

export interface JobInfoModel {
  job_id: string
  timestamp: string
}

export interface LogAnalysisRequest {
  log_content: string
  job_id: string
  platform?: string | null
  timestamp?: string | null
  pipeline_name?: string | null
}

export interface LogAnalysisResponse {
  is_anomaly: boolean
  anomaly_score: number
  diagnostic: DiagnosticModel
  behavioral_analysis: BehavioralAnalysisModel
  metrics: MetricsModel
  job_info: JobInfoModel
}

export interface HealthStatus {
  status?: string
  service?: string
  version?: string
  model_loaded?: boolean
  analyzer_loaded?: boolean
  docs?: string
  redoc?: string
  detail?: string
}
export interface RootStatus {
  service: string
  status: string
  model_loaded: boolean
  analyzer_loaded: boolean
  version?: string
  docs?: string
  redoc?: string
}

