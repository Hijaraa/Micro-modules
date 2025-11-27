import { type NextRequest, NextResponse } from "next/server"
import { API_BASE_URL } from "@/lib/api-config"
import { createApiHeaders } from "@/lib/api-helpers"

/**
 * User Update API Route
 * Handles PUT (update roles, enable/disable, 2FA, password reset) and DELETE (delete user) requests
 */

export async function PUT(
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

    const resolvedParams = await Promise.resolve(params)
    const userId = resolvedParams.id

    if (!userId || userId === "undefined") {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      )
    }

    const token = authHeader.replace("Bearer ", "")
    const body = await request.json()
    const action = body.action

    if (!action) {
      return NextResponse.json(
        { error: "Action is required" },
        { status: 400 }
      )
    }

    let backendUrl: string
    let requestBody: any

    switch (action) {
      case "update-roles":
        if (!body.roles || !Array.isArray(body.roles)) {
          return NextResponse.json(
            { error: "Roles array is required" },
            { status: 400 }
          )
        }
        backendUrl = `${API_BASE_URL}/api/admin/users/${userId}/roles`
        requestBody = { roles: body.roles }
        break

      case "toggle-enabled":
        if (typeof body.enabled !== "boolean") {
          return NextResponse.json(
            { error: "Enabled flag is required" },
            { status: 400 }
          )
        }
        backendUrl = `${API_BASE_URL}/api/admin/users/${userId}/enable`
        requestBody = { enabled: body.enabled }
        break

      case "toggle-2fa":
        if (typeof body.enabled !== "boolean") {
          return NextResponse.json(
            { error: "Enabled flag is required" },
            { status: 400 }
          )
        }
        backendUrl = `${API_BASE_URL}/api/admin/users/${userId}/2fa`
        requestBody = { enabled: body.enabled }
        break

      case "reset-password":
        if (!body.newPassword) {
          return NextResponse.json(
            { error: "New password is required" },
            { status: 400 }
          )
        }
        backendUrl = `${API_BASE_URL}/api/admin/users/${userId}/password`
        requestBody = { newPassword: body.newPassword }
        break

      case "reset-2fa":
        backendUrl = `${API_BASE_URL}/api/admin/users/${userId}/2fa/reset`
        requestBody = {}
        break

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        )
    }

    console.log(`User update API - Action: ${action}, URL: ${backendUrl}`)

    const method = action === "reset-2fa" ? "POST" : "PUT"
    
    const response = await fetch(backendUrl, {
      method: method,
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
      body: method === "POST" && Object.keys(requestBody).length === 0 ? undefined : JSON.stringify(requestBody),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { 
          error: data.error || data.message || `Failed to ${action}`,
          details: data
        },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    console.error("User update API error:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error?.message },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    const resolvedParams = await Promise.resolve(params)
    const userId = resolvedParams.id

    if (!userId || userId === "undefined") {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      )
    }

    const token = authHeader.replace("Bearer ", "")

    const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
      method: "DELETE",
      headers: createApiHeaders(request, {
        "Authorization": `Bearer ${token}`,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to delete user", message: data.message },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Delete user error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
