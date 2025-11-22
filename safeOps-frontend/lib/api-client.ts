/**
 * API Client Utility
 * 
 * Helper functions for making authenticated API calls to the backend
 */

import { API_BASE_URL, API_ENDPOINTS } from "./api-config"

/**
 * Get the stored authentication token
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("token")
}

/**
 * Make an authenticated API request
 */
export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getAuthToken()
  
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  return fetch(endpoint, {
    ...options,
    headers,
  })
}

/**
 * Get current user profile
 */
export async function getCurrentUser() {
  const response = await authenticatedFetch("/api/auth/me")
  
  if (!response.ok) {
    throw new Error("Failed to fetch user profile")
  }
  
  return response.json()
}

/**
 * Refresh authentication token
 */
export async function refreshToken(): Promise<string> {
  const token = getAuthToken()
  
  if (!token) {
    throw new Error("No token available to refresh")
  }

  const response = await authenticatedFetch("/api/auth/refresh", {
    method: "POST",
  })

  if (!response.ok) {
    throw new Error("Failed to refresh token")
  }

  const data = await response.json()
  
  // Update stored token
  if (typeof window !== "undefined") {
    localStorage.setItem("token", data.token)
  }

  return data.token
}

