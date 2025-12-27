/**
 * VulnDetector API Service
 * Defaults to VULN_DETECTOR_BASE_URL (http://localhost:8001) but can be overridden with NEXT_PUBLIC_VULN_DETECTOR_URL.
 */

import { VULN_DETECTOR_BASE_URL } from "@/lib/api-config"
import type {
  HealthStatus,
  ScanRequest,
  ScanResponse,
  SecurityRule,
  VulnerabilityDTO,
} from "@/types/vulndetector.types"

const DEFAULT_TIMEOUT_MS = 30000

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("token")
}

function buildHeaders(headers?: HeadersInit): HeadersInit {
  const token = getAuthToken()
  const base: HeadersInit = {
    "Content-Type": "application/json",
    ...headers,
  }

  if (token) {
    base["Authorization"] = `Bearer ${token}`
  }

  return base
}

async function fetchJson<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const controller = options.signal ? null : new AbortController()
  const signal = options.signal ?? controller?.signal
  const timeoutId =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : undefined

  try {
    const response = await fetch(`${VULN_DETECTOR_BASE_URL}${path}`, {
      ...options,
      headers: buildHeaders(options.headers),
      signal,
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      const message = text || `HTTP ${response.status} - ${response.statusText}`
      throw new Error(message)
    }

    return (await response.json()) as T
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
  }
}

export async function healthCheck(): Promise<HealthStatus> {
  return fetchJson<HealthStatus>("/health", { method: "GET" }, 5000)
}

export async function getRootStatus(): Promise<{
  service: string
  version: string
  description: string
  endpoints: Record<string, string>
}> {
  return fetchJson<{
    service: string
    version: string
    description: string
    endpoints: Record<string, string>
  }>("/", { method: "GET" }, 5000)
}

export async function scanLog(
  payload: ScanRequest,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<ScanResponse> {
  return fetchJson<ScanResponse>(
    "/scan",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    timeoutMs
  )
}

export async function getRules(): Promise<SecurityRule[]> {
  return fetchJson<SecurityRule[]>("/rules", { method: "GET" }, 10000)
}

export async function getVulnerabilities(
  logId: string
): Promise<VulnerabilityDTO[]> {
  return fetchJson<VulnerabilityDTO[]>(
    `/vulnerabilities/${encodeURIComponent(logId)}`,
    { method: "GET" },
    10000
  )
}


