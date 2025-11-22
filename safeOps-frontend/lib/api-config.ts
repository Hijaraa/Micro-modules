/**
 * API Configuration
 * 
 * Spring Boot Backend API Configuration
 * Base URL: http://localhost:8080
 */

// Spring Boot Backend API Base URL
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"

// API Endpoints (Spring Boot backend)
export const API_ENDPOINTS = {
  LOGIN: "/api/auth/login",
  REGISTER: "/api/auth/register",
  ME: "/api/auth/me",
  REFRESH: "/api/auth/refresh",
}

// Helper function to get full API URL
export function getApiUrl(endpoint: string): string {
  return `${API_BASE_URL}${endpoint}`
}

