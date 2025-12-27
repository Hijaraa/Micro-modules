/**
 * FixSuggester API Service
 * Defaults to FIX_SUGGESTER_BASE_URL (http://localhost:8002) but can be overridden with NEXT_PUBLIC_FIX_SUGGESTER_URL.
 */

import { FIX_SUGGESTER_BASE_URL } from "@/lib/api-config"
import type {
  FixResponse,
  HealthStatus,
  RootStatus,
  VulnerabilityData,
} from "@/types/fixsuggester.types"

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
    const response = await fetch(`${FIX_SUGGESTER_BASE_URL}${path}`, {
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

export async function generateFix(
  vulnerabilityData: VulnerabilityData,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<FixResponse> {
  return fetchJson<FixResponse>(
    "/fix",
    {
      method: "POST",
      body: JSON.stringify(vulnerabilityData),
    },
    timeoutMs
  )
}

export async function generateFixById(
  vulnId: number,
  vulnerabilityData?: VulnerabilityData,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<FixResponse> {
  return fetchJson<FixResponse>(
    `/fix/${vulnId}`,
    {
      method: "POST",
      body: vulnerabilityData ? JSON.stringify(vulnerabilityData) : undefined,
    },
    timeoutMs
  )
}


