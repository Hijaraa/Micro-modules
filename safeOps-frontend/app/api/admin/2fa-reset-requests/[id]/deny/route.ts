import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Deny 2FA Reset Request API Route
 * Denies a 2FA reset request (first admin only)
 */

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const authHeader = request.headers.get("Authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      )
    }

    const resolvedParams = await Promise.resolve(params)
    const requestId = resolvedParams.id

    if (!requestId || requestId === "undefined") {
      return NextResponse.json(
        { error: "Request ID is required" },
        { status: 400 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const body = await request.json()

    const backendUrl = `${API_BASE_URL}/api/admin/2fa-reset-requests/${requestId}/deny`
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
        { error: data.error || data.message || "Failed to deny 2FA reset request" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Deny 2FA reset request error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

