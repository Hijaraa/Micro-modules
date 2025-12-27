/**
 * API Configuration
 * 
 * API Gateway Configuration
 * Base URL: http://localhost:9090
 */

// API Gateway Base URL
// Gateway runs on port 9090, which forwards to the actual API on port 9091
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:9090"

// Log Analysis microservice (FastAPI) base URL
export const LOG_ANALYSIS_BASE_URL = process.env.NEXT_PUBLIC_LOG_ANALYSIS_URL || "http://localhost:8000"

// VulnDetector microservice (FastAPI) base URL
export const VULN_DETECTOR_BASE_URL = process.env.NEXT_PUBLIC_VULN_DETECTOR_URL || "http://localhost:8001"

// FixSuggester microservice (FastAPI) base URL
export const FIX_SUGGESTER_BASE_URL = process.env.NEXT_PUBLIC_FIX_SUGGESTER_URL || "http://localhost:8002"

// API Endpoints (Spring Boot backend)
export const API_ENDPOINTS = {
  LOGIN: "/api/auth/login",
  REGISTER: "/api/auth/register",
  ME: "/api/auth/me",
  REFRESH: "/api/auth/refresh",
  VERIFY_EMAIL: "/api/auth/verify-email",
  RESEND_VERIFICATION: "/api/auth/resend-verification",
  UPDATE_PROFILE: "/api/auth/me/profile",
  CHANGE_PASSWORD: "/api/auth/me/password",
  TOGGLE_2FA: "/api/auth/me/2fa",
  LOGIN_HISTORY: "/api/auth/me/login-history",
  // Admin endpoints
  ADMIN_USERS: "/api/admin/users",
  ADMIN_USER: "/api/admin/users",
  ADMIN_UPDATE_ROLES: "/api/admin/users",
  ADMIN_TOGGLE_ENABLED: "/api/admin/users",
  ADMIN_RESET_PASSWORD: "/api/admin/users",
  ADMIN_TOGGLE_2FA: "/api/admin/users",
  ADMIN_RESET_2FA: "/api/admin/users",
  ADMIN_AUDIT_LOGS: "/api/admin/audit-logs",
  // LogParser microservice endpoints (routed through API Gateway)
  LOG_PARSER_BASE: "/api/v1",
  PARSED_LOGS: "/api/v1/parsedLog",
  PARSED_LOG_BY_ID: "/api/v1/parsedLog/logId",
  SECRET_DETECTIONS: "/api/v1/secretDetection",
  SECRET_DETECTION_BY_ID: "/api/v1/secretDetection/id",
  LOG_PARSING_PARSE: "/api/v1/logParsing/parse",
  LOG_PARSING_PARSE_WITH_SECRETS: "/api/v1/logParsing/parseWithSecrets",
  LOG_PARSING_PARSE_AND_SAVE: "/api/v1/logParsing/parseAndSave",
}

// Helper function to get full API URL
export function getApiUrl(endpoint: string): string {
  return `${API_BASE_URL}${endpoint}`
}

