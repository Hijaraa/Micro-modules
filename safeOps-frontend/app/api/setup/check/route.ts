import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"

/**
 * Check Setup Status API Route
 * Public endpoint to check if system needs initial setup
 */

export async function GET(request: NextRequest) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/setup/check`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    // If backend is not available, assume setup is needed (safer default)
    if (!response.ok) {
      console.error("Setup check failed with status:", response.status)
      // If 429 or 403, return the error
      if (response.status === 429 || response.status === 403) {
        const data = await response.json().catch(() => ({}))
        return NextResponse.json({
          needsSetup: false,
          error: data.error || "Access denied",
          rateLimited: response.status === 429,
        }, { status: response.status })
      }
      // For other errors, assume setup is needed (safer for first-time setup)
      return NextResponse.json({
        needsSetup: true,
        error: "Could not verify setup status",
      }, { status: 200 })
    }

    const data = await response.json()
    
    // Ensure needsSetup is a boolean
    const needsSetup = data.needsSetup === true

    return NextResponse.json({
      needsSetup,
      adminCount: data.adminCount || 0,
      message: data.message,
      ...(data.error && { error: data.error }),
      ...(data.rateLimited && { rateLimited: data.rateLimited }),
    }, { status: 200 })
  } catch (error) {
    console.error("Setup check error:", error)
    // On error, assume setup is needed (safer default for first-time setup)
    return NextResponse.json(
      { 
        needsSetup: true, 
        error: "Could not connect to backend. Assuming setup is needed.",
        message: "Please ensure the backend is running."
      },
      { status: 200 } // Return 200 so frontend can handle it
    )
  }
}

