import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * Register API Route
 * 
 * Proxies registration requests through the API Gateway at http://localhost:9090/api/auth/register
 * 
 * Spring Boot expects: { username, email, password, fullName }
 * Spring Boot returns: { message, username, email, roles }
 * 
 * Frontend expects: { token, user: { id, username, email, fullName } }
 * 
 * Note: Spring Boot register doesn't return a token, so we'll need to login after registration
 * or update the frontend to handle this differently.
 */

export async function POST(request: NextRequest) {
  try {
    const { username, email, fullName, password, role } = await request.json()

    // Basic validation (Spring Boot will also validate)
    if (!username || !email || !fullName || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    // Note: Spring Boot requires password min 6 characters (not 8 like frontend validation)
    // Frontend validation is stricter, which is fine

    // Call Spring Boot backend
    const backendUrl = `${API_BASE_URL}${API_ENDPOINTS.REGISTER}`
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: createApiHeaders(request),
      body: JSON.stringify({ 
        username, 
        email, 
        fullName, 
        password,
        role: role || "USER" // Default to USER if not provided
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      // Handle Spring Boot error response
      const errorMessage = data.error || data.message || "Registration failed"
      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      )
    }

    // Spring Boot register returns: { message, username, email, roles, emailVerified }
    // Check if email verification is required
    const emailVerified = data.emailVerified !== false
    
    // Only auto-login if email is already verified
    if (emailVerified) {
      try {
        const loginResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.LOGIN}`, {
          method: "POST",
          headers: createApiHeaders(request),
          body: JSON.stringify({ username, password }),
        })

        if (loginResponse.ok) {
          const loginData = await loginResponse.json()
          // Return token from login
          return NextResponse.json({
            token: loginData.token,
            user: {
              id: data.username,
              username: data.username,
              email: data.email,
              fullName: fullName,
            },
            roles: data.roles,
            emailVerified: true,
          }, { status: 201 })
        }
      } catch (loginError) {
        console.error("Auto-login after registration failed:", loginError)
        // Continue to return registration success without token
      }
    }

    // Return registration success (with emailVerified flag for frontend)
    return NextResponse.json({
      message: data.message || "Registration successful",
      user: {
        id: data.username,
        username: data.username,
        email: data.email,
        fullName: fullName,
      },
      roles: data.roles,
      emailVerified: data.emailVerified !== false, // Pass emailVerified flag
    }, { status: 201 })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
