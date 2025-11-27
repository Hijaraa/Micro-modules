import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Approve Role Request API Route
 * Approves a role change request (admin only)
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

    // Handle Next.js App Router params (can be Promise)
    const resolvedParams = await Promise.resolve(params)
    const requestId = resolvedParams.id

    if (!requestId || requestId === "undefined") {
      console.error("Approve role request - Missing or invalid ID:", requestId)
      return NextResponse.json(
        { error: "Role request ID is required" },
        { status: 400 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const body = await request.json()
    
    const gatewayUrl = `${API_BASE_URL}/api/admin/role-requests/${requestId}/approve`
    const backendUrl = `http://localhost:9091/api/admin/role-requests/${requestId}/approve`
    
    console.log("Approve role request - Request ID:", requestId)
    console.log("Approve role request - Calling gateway:", gatewayUrl)
    
    let response = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    // If gateway returns 404, try direct backend connection
    if (response.status === 404) {
      console.warn("Approve role request - Gateway returned 404, trying direct backend connection")
      console.log("Approve role request - Calling backend:", backendUrl)
      response = await fetch(backendUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      })
    }

    const data = await response.json()

    if (!response.ok) {
      console.error("Approve role request - Error response:", data)
      return NextResponse.json(
        { error: data.error || data.message || "Failed to approve role request" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    console.error("Approve role request - Exception:", error)
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    )
  }
}

