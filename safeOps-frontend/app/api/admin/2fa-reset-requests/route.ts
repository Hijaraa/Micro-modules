import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Get 2FA Reset Requests API Route
 * Returns all pending 2FA reset requests (first admin only)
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

    const backendUrl = `${API_BASE_URL}/api/admin/2fa-reset-requests`
    const response = await fetch(backendUrl, {
      method: "GET",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || data.message || "Failed to fetch 2FA reset requests" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Get 2FA reset requests error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

