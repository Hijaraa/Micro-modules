import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Admin Users API Route
 * Handles GET (list users) and POST (create user) requests
 */

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.error("Admin users API - Missing or invalid Authorization header")
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get("query")

    // Try gateway first, fallback to direct backend if gateway returns 404
    const gatewayUrl = query 
      ? `${API_BASE_URL}/api/admin/users/search?query=${encodeURIComponent(query)}`
      : `${API_BASE_URL}/api/admin/users`
    
    // Direct backend URL (fallback)
    const backendUrl = query
      ? `http://localhost:9091/api/admin/users/search?query=${encodeURIComponent(query)}`
      : `http://localhost:9091/api/admin/users`
    
    console.log("Admin users API - Fetching from gateway:", gatewayUrl)
    console.log("Admin users API - API_BASE_URL:", API_BASE_URL)
    
    let response = await fetch(gatewayUrl, {
      method: "GET",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
    })
    
    // If gateway returns 404, try direct backend connection
    if (response.status === 404) {
      console.warn("Admin users API - Gateway returned 404, trying direct backend connection")
      console.log("Admin users API - Fetching from backend:", backendUrl)
      response = await fetch(backendUrl, {
        method: "GET",
        headers: createApiHeaders(request, {
          "Authorization": `Bearer ${token}`,
        }),
      })
    }

    console.log("Admin users API - Response status:", response.status)
    console.log("Admin users API - Response ok:", response.ok)
    console.log("Admin users API - Response headers:", Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      let errorData: any = {}
      const contentType = response.headers.get("content-type")
      
      // Try to get response text first
      let responseText = ""
      try {
        responseText = await response.text()
      } catch (e) {
        console.error("Admin users API - Failed to read response text:", e)
      }
      
      if (contentType && contentType.includes("application/json") && responseText) {
        try {
          errorData = JSON.parse(responseText)
        } catch (e) {
          console.error("Admin users API - Failed to parse error JSON:", e)
          errorData = { error: responseText || `HTTP ${response.status}: ${response.statusText}` }
        }
      } else {
        console.error("Admin users API - Non-JSON error response:", responseText)
        errorData = { 
          error: responseText || `HTTP ${response.status}: ${response.statusText}`,
          status: response.status,
          statusText: response.statusText
        }
      }
      
      console.error("Admin users API - Error response:", errorData)
      console.error("Admin users API - Response status:", response.status)
      console.error("Admin users API - Response statusText:", response.statusText)
      
      // Provide more specific error messages
      let errorMessage = "Failed to fetch users"
      if (response.status === 403) {
        errorMessage = "Access denied. You must have ADMIN role to access this page."
      } else if (response.status === 401) {
        errorMessage = "Authentication required. Please log in again."
      } else if (errorData.error) {
        errorMessage = errorData.error
      } else if (errorData.message) {
        errorMessage = errorData.message
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: errorData,
          status: response.status
        },
        { status: response.status }
      )
    }

    const contentType = response.headers.get("content-type")
    if (!contentType || !contentType.includes("application/json")) {
      const text = await response.text()
      console.error("Admin users API - Non-JSON success response:", text)
      return NextResponse.json(
        { error: "Server returned non-JSON response", details: text.substring(0, 200) },
        { status: 500 }
      )
    }

    const data = await response.json()
    console.log("Admin users API - Response data:", data)
    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    console.error("Admin users API - Exception:", error)
    console.error("Admin users API - Error message:", error?.message)
    console.error("Admin users API - Error stack:", error?.stack)
    
    // Check if it's a network error
    if (error?.message?.includes("fetch") || error?.code === "ECONNREFUSED") {
      return NextResponse.json(
        { error: "Cannot connect to backend server. Please ensure the API Gateway and backend are running." },
        { status: 503 }
      )
    }
    
    return NextResponse.json(
      { error: error?.message || "Internal server error", details: error?.toString() },
      { status: 500 }
    )
  }
}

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
    
    const gatewayUrl = `${API_BASE_URL}/api/admin/users`
    const backendUrl = `http://localhost:9091/api/admin/users`
    
    console.log("Admin users API (POST) - Creating user via gateway:", gatewayUrl)
    
    let response = await fetch(gatewayUrl, {
      method: "POST",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
      body: JSON.stringify(body),
    })
    
    // If gateway returns 404, try direct backend connection
    if (response.status === 404) {
      console.warn("Admin users API (POST) - Gateway returned 404, trying direct backend connection")
      console.log("Admin users API (POST) - Creating user via backend:", backendUrl)
      response = await fetch(backendUrl, {
        method: "POST",
        headers: createApiHeaders(request, {
          "Authorization": `Bearer ${token}`,
        }),
        body: JSON.stringify(body),
      })
    }

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to create user" },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
