/**
 * Parsed Log Module - TypeScript Types
 * Based on OpenAPI specification for LogParser microservice
 */

export type Platform = "GITHUB" | "GITLAB" | "JENKINS"

export type LogStatus = "PENDING" | "INPROGRESS" | "COMPLETED" | "FAILED"

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO"

export interface ParsedLogDto {
  id?: number
  logId: string
  keycloakId?: string
  platform: Platform
  projectName?: string
  pipelineId?: string
  branch?: string
  commitSha?: string
  status: LogStatus
  errorMessage?: string
  parsedData?: string
  rawLog?: string
  totalArtifacts?: number
  totalLines?: number
  parsingDurationMs?: number
  errorCount?: number
  warningCount?: number
  executionDurationSeconds?: number
  secretsFound?: number
  secretDetections?: SecretDetectionDto[]
  isAutomatic?: boolean
  isPublished?: boolean
  createdAt?: string
  updatedAt?: string
  completedAt?: string
}

export interface SecretPatternDto {
  id?: number
  name: string
  regex?: string
  enabled?: boolean
  severity?: Severity
  example?: string
  createdBy?: string
  createdAt?: string
}

export interface SecretDetectionDto {
  id?: number
  parsedLogDto?: ParsedLogDto
  secretPatternDto?: SecretPatternDto
  secretType?: string
  patternName?: string
  severity: Severity
  lineNumber?: number
  columnStart?: number
  columnEnd?: number
  matchedValue?: string
  contextBefore?: string
  contextLine?: string
  contextAfter?: string
  variableName?: string
  stepName?: string
  isFalsePositive?: boolean
  markedBy?: string
  markedAt?: string
  isResolved?: boolean
  falsePositiveReason?: string
  resolvedAt?: string
  resolvedBy?: string
  resolutionNote?: string
  createdAt?: string
}

export interface LogParsingRequestDto {
  rawLog: string
  platform: Platform
  logId?: string
  projectName?: string
  branch?: string
  commitSha?: string
  pipelineId?: string
}

export interface ParsedLogFilters {
  platform?: Platform | "ALL"
  status?: LogStatus | "ALL"
  keycloakId?: string
  dateFrom?: string
  dateTo?: string
}

export interface SecretDetectionFilters {
  severity?: Severity | "ALL"
  secretType?: string
  isResolved?: boolean | "ALL"
  isFalsePositive?: boolean | "ALL"
  parsedLogId?: number
}




