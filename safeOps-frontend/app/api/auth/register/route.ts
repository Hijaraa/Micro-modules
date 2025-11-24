import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api-config"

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
    const { username, email, fullName, password } = await request.json()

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
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        username, 
        email, 
        fullName, 
        password 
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

    // Spring Boot register returns: { message, username, email, roles }
    // But frontend expects: { token, user: { id, username, email, fullName } }
    // Since register doesn't return a token, we need to auto-login after registration
    // or return a response that the frontend can handle
    
    // Option 1: Auto-login after successful registration
    try {
      const loginResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.LOGIN}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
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
        }, { status: 201 })
      }
    } catch (loginError) {
      console.error("Auto-login after registration failed:", loginError)
      // Continue to return registration success without token
    }

    // Option 2: Return registration success (frontend will need to handle login separately)
    // For now, we'll return a success response that frontend can handle
    return NextResponse.json({
      message: data.message || "Registration successful",
      user: {
        id: data.username,
        username: data.username,
        email: data.email,
        fullName: fullName,
      },
      roles: data.roles,
      // Note: No token - frontend should redirect to login or auto-login
    }, { status: 201 })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
