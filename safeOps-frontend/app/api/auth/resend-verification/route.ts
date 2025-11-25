import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Resend Verification Code API Route
 * 
 * Proxies resend verification code requests to Spring Boot backend
 * 
 * Spring Boot expects: { email, type? }
 * Spring Boot returns: { message, email, codeType }
 */
export async function POST(request: NextRequest) {
  try {
    const { email, type } = await request.json()

    // Basic validation
    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      )
    }

    // Call Spring Boot backend
    const backendUrl = `${API_BASE_URL}/api/auth/resend-verification`
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, type: type || "registration" }),
    })

    const data = await response.json()

    if (!response.ok) {
      const errorMessage = data.error || data.message || "Failed to resend code"
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Resend verification code error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

