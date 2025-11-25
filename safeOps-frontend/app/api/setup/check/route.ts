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
    })

    const data = await response.json()

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Setup check error:", error)
    return NextResponse.json(
      { error: "Internal server error", needsSetup: false },
      { status: 500 }
    )
  }
}

