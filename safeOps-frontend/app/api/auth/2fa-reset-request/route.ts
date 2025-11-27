import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Request 2FA Reset API Route
 * Allows users to request 2FA reset after reaching 3 attempts
 */

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const body = await request.json()

    const backendUrl = `${API_BASE_URL}/api/auth/2fa-reset-request`
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
      body: JSON.stringify(body),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || data.message || "Failed to submit 2FA reset request" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("2FA reset request error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

