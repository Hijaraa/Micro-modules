import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Get Login History API Route
 */

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const searchParams = request.nextUrl.searchParams
    const limit = searchParams.get("limit") || "50"

    const url = `${API_BASE_URL}/api/auth/me/login-history?limit=${limit}`
    
    const response = await fetch(url, {
      method: "GET",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to fetch login history" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Login history error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

