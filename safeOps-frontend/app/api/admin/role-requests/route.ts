import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Admin Role Requests API Route
 * List all role requests (admin only)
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
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    
    const gatewayUrl = status 
      ? `${API_BASE_URL}/api/admin/role-requests?status=${status}`
      : `${API_BASE_URL}/api/admin/role-requests`
    
    const backendUrl = status
      ? `http://localhost:9091/api/admin/role-requests?status=${status}`
      : `http://localhost:9091/api/admin/role-requests`
    
    console.log("Role requests API - Fetching from gateway:", gatewayUrl)
    
    let response = await fetch(gatewayUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    // If gateway returns 404, try direct backend connection
    if (response.status === 404) {
      console.warn("Role requests API - Gateway returned 404, trying direct backend connection")
      console.log("Role requests API - Fetching from backend:", backendUrl)
      response = await fetch(backendUrl, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })
    }

    const data = await response.json()
    console.log("Role requests API - Response data:", data)
    console.log("Role requests API - First request ID:", data[0]?.id)

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to fetch role requests" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Get role requests error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

