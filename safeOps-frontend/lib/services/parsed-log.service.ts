/**
 * Parsed Log API Service
 * All API calls go through the API Gateway at http://localhost:9090
 * The API Gateway routes to LogParser microservice on port 8081
 */

import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"
import type {
  ParsedLogDto,
  SecretDetectionDto,
  SecretPatternDto,
  LogParsingRequestDto,
  ParsedLogFilters,
  SecretDetectionFilters,
  Platform,
  LogStatus,
  Severity,
} from "@/types/parsed-log.types"

const LOG_PARSER_BASE = `${API_BASE_URL}${API_ENDPOINTS.LOG_PARSER_BASE}`

/**
 * Get authentication token and username from localStorage
 */
function getAuthData(): { token: string | null; username: string | null } {
  if (typeof window === "undefined") return { token: null, username: null }
  return {
    token: localStorage.getItem("token"),
    username: localStorage.getItem("username"),
  }
}

/**
 * Make authenticated API request with X-Username header
 */
async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const { token, username } = getAuthData()

  if (!token) {
    throw new Error("Authentication required. Please login.")
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...(username && { "X-Username": username }),
    ...options.headers,
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  // Handle 401 Unauthorized
  if (response.status === 401) {
    localStorage.removeItem("token")
    localStorage.removeItem("username")
    window.location.href = "/auth"
    throw new Error("Session expired. Please login again.")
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
    throw new Error(error.message || "Request failed")
  }

  return response.json()
}

// ============================================
// PARSED LOG OPERATIONS
// ============================================

/**
 * Get all parsed logs
 */
export async function getAllParsedLogs(): Promise<ParsedLogDto[]> {
  const url = `${LOG_PARSER_BASE}/parsedLog`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto[]>(response)
}

/**
 * Get parsed log by logId
 */
export async function getParsedLogByLogId(logId: string): Promise<ParsedLogDto> {
  const url = `${LOG_PARSER_BASE}/parsedLog/logId/${encodeURIComponent(logId)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto>(response)
}

/**
 * Create a new parsed log
 */
export async function createParsedLog(
  parsedLog: ParsedLogDto
): Promise<number> {
  const url = `${LOG_PARSER_BASE}/parsedLog`
  const response = await authenticatedFetch(url, {
    method: "POST",
    body: JSON.stringify(parsedLog),
  })
  return handleResponse<number>(response)
}

/**
 * Update parsed log by logId
 */
export async function updateParsedLog(
  logId: string,
  parsedLog: ParsedLogDto
): Promise<ParsedLogDto> {
  const url = `${LOG_PARSER_BASE}/parsedLog/logId/${encodeURIComponent(logId)}`
  const response = await authenticatedFetch(url, {
    method: "PUT",
    body: JSON.stringify(parsedLog),
  })
  return handleResponse<ParsedLogDto>(response)
}

/**
 * Delete parsed log by logId
 */
export async function deleteParsedLog(logId: string): Promise<number> {
  const url = `${LOG_PARSER_BASE}/parsedLog/logId/${encodeURIComponent(logId)}`
  const response = await authenticatedFetch(url, { method: "DELETE" })
  return handleResponse<number>(response)
}

/**
 * Get parsed logs by status
 */
export async function getParsedLogsByStatus(
  status: LogStatus
): Promise<ParsedLogDto[]> {
  const url = `${LOG_PARSER_BASE}/parsedLog/status/${status}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto[]>(response)
}

/**
 * Get parsed logs by date range
 */
export async function getParsedLogsByDateRange(
  start: string,
  end: string
): Promise<ParsedLogDto[]> {
  const url = `${LOG_PARSER_BASE}/parsedLog/start/${encodeURIComponent(start)}/end/${encodeURIComponent(end)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto[]>(response)
}

/**
 * Get parsed logs by keycloakId
 */
export async function getParsedLogsByKeycloakId(
  keycloakId: string
): Promise<ParsedLogDto[]> {
  const url = `${LOG_PARSER_BASE}/parsedLog/keycloakId/${encodeURIComponent(keycloakId)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto[]>(response)
}

/**
 * Get parsed logs by keycloakId, status, and platform
 */
export async function getParsedLogsByKeycloakIdStatusAndPlatform(
  keycloakId: string,
  status: LogStatus,
  platform: Platform
): Promise<ParsedLogDto[]> {
  const url = `${LOG_PARSER_BASE}/parsedLog/keycloakId/${encodeURIComponent(keycloakId)}/status/${status}/platform/${platform}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<ParsedLogDto[]>(response)
}

// ============================================
// LOG PARSING OPERATIONS
// ============================================

/**
 * Parse a log without saving
 */
export async function parseLog(
  request: LogParsingRequestDto
): Promise<ParsedLogDto> {
  const url = `${LOG_PARSER_BASE}/logParsing/parse`
  const response = await authenticatedFetch(url, {
    method: "POST",
    body: JSON.stringify(request),
  })
  return handleResponse<ParsedLogDto>(response)
}

/**
 * Parse a log with secret detection (without saving)
 */
export async function parseLogWithSecrets(
  request: LogParsingRequestDto
): Promise<ParsedLogDto> {
  const url = `${LOG_PARSER_BASE}/logParsing/parseWithSecrets`
  const response = await authenticatedFetch(url, {
    method: "POST",
    body: JSON.stringify(request),
  })
  return handleResponse<ParsedLogDto>(response)
}

/**
 * Parse a log and save it
 */
export async function parseAndSaveLog(
  request: LogParsingRequestDto
): Promise<ParsedLogDto> {
  const url = `${LOG_PARSER_BASE}/logParsing/parseAndSave`
  const response = await authenticatedFetch(url, {
    method: "POST",
    body: JSON.stringify(request),
  })
  return handleResponse<ParsedLogDto>(response)
}

// ============================================
// SECRET DETECTION OPERATIONS
// ============================================

/**
 * Get all secret detections
 */
export async function getAllSecretDetections(): Promise<SecretDetectionDto[]> {
  const url = `${LOG_PARSER_BASE}/secretDetection`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Create a new secret detection
 */
export async function createSecretDetection(
  secretDetection: SecretDetectionDto
): Promise<number> {
  const url = `${LOG_PARSER_BASE}/secretDetection`
  const response = await authenticatedFetch(url, {
    method: "POST",
    body: JSON.stringify(secretDetection),
  })
  return handleResponse<number>(response)
}

/**
 * Update secret detection by id
 */
export async function updateSecretDetection(
  id: number,
  secretDetection: SecretDetectionDto
): Promise<SecretDetectionDto> {
  const url = `${LOG_PARSER_BASE}/secretDetection/id/${id}`
  const response = await authenticatedFetch(url, {
    method: "PUT",
    body: JSON.stringify(secretDetection),
  })
  return handleResponse<SecretDetectionDto>(response)
}

/**
 * Delete secret detection by id
 */
export async function deleteSecretDetection(id: number): Promise<number> {
  const url = `${LOG_PARSER_BASE}/secretDetection/id/${id}`
  const response = await authenticatedFetch(url, { method: "DELETE" })
  return handleResponse<number>(response)
}

/**
 * Get secret detections by severity
 */
export async function getSecretDetectionsBySeverity(
  severity: Severity
): Promise<SecretDetectionDto[]> {
  const url = `${LOG_PARSER_BASE}/secretDetection/severity/${severity}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Get secret detections by secret type
 */
export async function getSecretDetectionsBySecretType(
  secretType: string
): Promise<SecretDetectionDto[]> {
  const url = `${LOG_PARSER_BASE}/secretDetection/secretType/${encodeURIComponent(secretType)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Get secret detections by parsed log id
 */
export async function getSecretDetectionsByParsedLogId(
  parsedLogId: number
): Promise<SecretDetectionDto[]> {
  const url = `${LOG_PARSER_BASE}/secretDetection/parsedLog/logId/${parsedLogId}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Get unresolved secret detections
 */
export async function getUnresolvedSecretDetections(): Promise<
  SecretDetectionDto[]
> {
  const url = `${LOG_PARSER_BASE}/secretDetection/isResolved`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Get false positive secret detections
 */
export async function getFalsePositiveSecretDetections(): Promise<
  SecretDetectionDto[]
> {
  const url = `${LOG_PARSER_BASE}/secretDetection/isFalsePositive`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Get secret detections by pattern name
 */
export async function getSecretDetectionsByPatternName(
  patternName: string
): Promise<SecretDetectionDto[]> {
  const url = `${LOG_PARSER_BASE}/secretDetection/patternName?name=${encodeURIComponent(patternName)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<SecretDetectionDto[]>(response)
}

/**
 * Debug pattern by name
 */
export async function debugPattern(name: string): Promise<any> {
  const url = `${LOG_PARSER_BASE}/secretDetection/debug/pattern/${encodeURIComponent(name)}`
  const response = await authenticatedFetch(url, { method: "GET" })
  return handleResponse<any>(response)
}




