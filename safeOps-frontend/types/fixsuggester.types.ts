/**
 * FixSuggester Service - Types
 * Based on OpenAPI specification from http://localhost:8002/openapi.json
 */

export interface FixResponse {
  originalCode: string
  fixedCode: string
  diff: string
  explanation: string
  remediation: string
  ruleName: string | null
}

export interface VulnerabilityData {
  id?: number
  ruleName?: string
  matchedContent?: string
  context?: string
  remediation?: string
  lineNumber?: number
  severity?: string
  [key: string]: any
}

export interface HealthStatus {
  status: string
  service: string
}

export interface RootStatus {
  service: string
  version: string
  description: string
  endpoints: {
    [key: string]: string
  }
}


