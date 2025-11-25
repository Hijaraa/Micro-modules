import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"

/**
 * Verify Email API Route
 * 
 * Proxies email verification requests to Spring Boot backend
 * 
 * Spring Boot expects: { email, code }
 * Spring Boot returns: { message, email }
 */
export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json()

    // Basic validation
    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and code are required" },
        { status: 400 }
      )
    }

    if (code.length !== 6) {
      return NextResponse.json(
        { error: "Code must be 6 digits" },
        { status: 400 }
      )
    }

    // Call Spring Boot backend
    const backendUrl = `${API_BASE_URL}/api/auth/verify-email`
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, code }),
    })

    const data = await response.json()

    if (!response.ok) {
      const errorMessage = data.error || data.message || "Verification failed"
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Email verification error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

