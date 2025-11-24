import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"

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
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to fetch user profile" },
        { status: response.status }
      )
    }

    // Transform Spring Boot response to match frontend expectations
    return NextResponse.json({
      user: {
        id: data.username,
        username: data.username,
        email: data.email,
        fullName: data.fullName,
        roles: data.roles,
        enabled: data.enabled,
        createdAt: data.createdAt,
        lastLoginAt: data.lastLoginAt,
      },
    }, { status: 200 })
  } catch (error) {
    console.error("Get current user error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

