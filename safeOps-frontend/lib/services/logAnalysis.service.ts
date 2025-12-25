/**
 * Log Analysis API Service (FastAPI, Log Surgeon SLM)
 * Defaults to LOG_ANALYSIS_BASE_URL (http://localhost:8000) but can be overridden with NEXT_PUBLIC_LOG_ANALYSIS_URL.
 */

import { LOG_ANALYSIS_BASE_URL } from "@/lib/api-config"
import type {
  HealthStatus,
  LogAnalysisRequest,
  LogAnalysisResponse,
  RootStatus,
} from "@/types/log-analysis.types"

const DEFAULT_TIMEOUT_MS = 70000 // analysis can take ~60s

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
    const response = await fetch(`${LOG_ANALYSIS_BASE_URL}${path}`, {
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

export async function getRootStatus(): Promise<RootStatus> {
  return fetchJson<RootStatus>("/", { method: "GET" }, 5000)
}

export async function analyzeLog(
  payload: LogAnalysisRequest,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<LogAnalysisResponse> {
  return fetchJson<LogAnalysisResponse>(
    "/analyze",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    timeoutMs
  )
}

