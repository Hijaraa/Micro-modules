import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Get Current User API Route
 * 
 * Proxies GET /api/auth/me requests through the API Gateway
 * Requires Bearer token in Authorization header
 * 
 * Spring Boot returns: { username, email, fullName, roles, enabled, createdAt, lastLoginAt }
 */

export async function GET(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get("Authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      )
    }

    const token = authHeader.replace("Bearer ", "")

    // Call Spring Boot backend
    const backendUrl = `${API_BASE_URL}${API_ENDPOINTS.ME}`
    
    const response = await fetch(backendUrl, {
      method: "GET",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to fetch user profile" },
        { status: response.status }
      )
    }

    // Transform Spring Boot response to match frontend expectations
    // Include all important security fields so UI stays in sync (emailVerified, twoFactorEnabled, 2FA limits, etc.)
    return NextResponse.json(
      {
        user: {
          // We don't currently expose the DB ID from backend, so use username as a stable identifier if needed
          id: data.id || data.username,
          username: data.username,
          email: data.email,
          fullName: data.fullName,
          roles: data.roles,
          enabled: data.enabled,
          // Email verification status
          emailVerified: data.emailVerified,
          emailVerifiedAt: data.emailVerifiedAt,
          // 2FA status
          twoFactorEnabled: data.twoFactorEnabled,
          twoFactorToggleCount: data.twoFactorToggleCount,
          twoFactorToggleWindowStart: data.twoFactorToggleWindowStart,
          twoFactorMaxChanges: data.twoFactorMaxChanges,
          twoFactorWindowDays: data.twoFactorWindowDays,
          // Audit timestamps
          createdAt: data.createdAt,
          lastLoginAt: data.lastLoginAt,
          lastLoginIp: data.lastLoginIp,
        },
      },
      { status: 200 }
    )
  } catch (error) {
    console.error("Get current user error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

