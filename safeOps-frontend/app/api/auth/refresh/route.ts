import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"

/**
 * Refresh Token API Route
 * 
 * Proxies POST /api/auth/refresh requests through the API Gateway
 * Requires Bearer token in Authorization header
 * 
 * Spring Boot returns: { token, username }
 */

export async function POST(request: NextRequest) {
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
    const backendUrl = `${API_BASE_URL}${API_ENDPOINTS.REFRESH}`
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to refresh token" },
        { status: response.status }
      )
    }

    // Spring Boot returns: { token, username }
    return NextResponse.json({
      token: data.token,
      username: data.username,
    }, { status: 200 })
  } catch (error) {
    console.error("Refresh token error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

