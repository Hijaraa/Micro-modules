import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Create Initial Admin API Route
 * Public endpoint for creating the first admin account
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const backendUrl = `${API_BASE_URL}/api/setup/create-admin`
    console.log("Proxying to backend:", backendUrl)
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    // Handle non-JSON responses
    let data
    const contentType = response.headers.get("content-type")
    if (contentType && contentType.includes("application/json")) {
      data = await response.json()
    } else {
      const text = await response.text()
      console.error("Non-JSON response from backend:", text)
      return NextResponse.json(
        { error: `Backend returned non-JSON response: ${text.substring(0, 100)}` },
        { status: response.status || 500 }
      )
    }

    if (!response.ok) {
      console.error("Backend error:", data)
      return NextResponse.json(
        { error: data.error || data.message || "Failed to create admin" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    console.error("Create admin error:", error)
    // Check if it's a connection error
    if (error.code === "ECONNREFUSED" || error.message?.includes("fetch failed")) {
      return NextResponse.json(
        { 
          error: "Cannot connect to backend server",
          message: `Please ensure the backend is running on ${API_BASE_URL}`
        },
        { status: 503 }
      )
    }
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}

