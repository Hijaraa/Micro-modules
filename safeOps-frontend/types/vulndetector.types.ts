/**
 * VulnDetector Service - Types
 * Based on OpenAPI specification from http://localhost:8001/openapi.json
 */

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | string

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | string

export interface ScanRequest {
  logId: string
  projectId: string
  logContent: string
}

export interface VulnerabilityDTO {
  id: number
  ruleName: string
  severity: Severity
  lineNumber: number
  matchedContent: string
  context: string | null
  remediation: string
}

export interface ScanResponse {
  scanId: number
  logId: string
  score: number
  riskLevel: RiskLevel
  totalVulnerabilities: number
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
  vulnerabilities: VulnerabilityDTO[]
  scanDate: string
}

export interface SecurityRule {
  id: number
  name: string
  description: string
  severity: Severity
  category: string
  pattern: string
  owasp_mapping: string
  slsa_level: number
  remediation: string
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface HealthStatus {
  status: string
  service: string
}


