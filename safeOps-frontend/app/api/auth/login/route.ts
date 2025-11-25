import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"

/**
 * Login API Route
 * 
 * Proxies login requests through the API Gateway at http://localhost:9090/api/auth/login
 * 
 * Spring Boot expects: { username, password }
 * Spring Boot returns: { token, username, authorities }
 * 
 * Frontend expects: { token, user: { id, username, email } }
 */

export async function POST(request: NextRequest) {
  try {
    const { username, password, rememberMe, verificationCode } = await request.json()

    // Basic validation
    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required" }, { status: 400 })
    }

    // Call Spring Boot backend
    const backendUrl = `${API_BASE_URL}${API_ENDPOINTS.LOGIN}`
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        username, 
        password,
        verificationCode: verificationCode || null
        // Note: Spring Boot doesn't use rememberMe, but we keep it for frontend compatibility
      }),
    })

    const data = await response.json()

    // Check if 2FA is required (successful response but requires 2FA)
    if (response.ok && data.requiresTwoFactor) {
      return NextResponse.json({
        requiresTwoFactor: true,
        message: data.message,
        email: data.email,
        codeLength: data.codeLength,
        rateLimited: data.rateLimited || false,
      }, { status: 200 })
    }

    if (!response.ok) {
      // Handle Spring Boot error response
      // If it's an email verification error, pass through the verification details
      if (data.requiresVerification || data.error === "Email not verified") {
        return NextResponse.json({
          error: data.error || "Email not verified",
          message: data.message,
          requiresVerification: true,
          isOldAccount: data.isOldAccount || false,
          email: data.email,
          codeEndpoint: data.codeEndpoint,
          verifyEndpoint: data.verifyEndpoint,
        }, { status: response.status })
      }
      
      const errorMessage = data.error || data.message || "Login failed"
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      )
    }

    // Transform Spring Boot response to match frontend expectations
    // Spring Boot returns: { token, username, authorities }
    // Frontend expects: { token, user: { id, username, email } }
    return NextResponse.json({
      token: data.token,
      user: {
        id: data.username, // Using username as ID temporarily
        username: data.username,
        email: "", // Email not in login response, will be fetched separately if needed
      },
      // Include authorities for future use
      authorities: data.authorities,
    }, { status: 200 })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
