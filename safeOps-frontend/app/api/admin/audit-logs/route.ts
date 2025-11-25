import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Admin Audit Logs API Route
 * Proxies audit log requests to the backend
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
    const userId = searchParams.get("userId")
    const actionType = searchParams.get("actionType")
    const limit = searchParams.get("limit") || "100"

    const params = new URLSearchParams()
    if (userId) params.append("userId", userId)
    if (actionType) params.append("actionType", actionType)
    params.append("limit", limit)

    const url = `${API_BASE_URL}/api/admin/audit-logs?${params.toString()}`
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to fetch audit logs" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Admin audit logs error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

