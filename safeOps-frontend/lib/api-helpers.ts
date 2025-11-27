import { type NextRequest } from "next/server"
import { extractClientIp } from "./client-ip"

/**
 * Create headers for API Gateway requests with client IP forwarding
 * 
 * Note: For client-side requests, use createClientApiHeaders() instead
 */
export function createApiHeaders(request: NextRequest, additionalHeaders: Record<string, string> = {}): HeadersInit {
  const clientIp = extractClientIp(request)
  
  return {
    "Content-Type": "application/json",
    // Forward client IP to API Gateway
    "X-Forwarded-For": clientIp,
    "X-Real-IP": clientIp,
    ...additionalHeaders,
  }
}

/**
 * Create headers for client-side API requests with public IP detection
 * This should be used in browser-side code (not in Next.js API routes)
 */
export async function createClientApiHeaders(additionalHeaders: Record<string, string> = {}): Promise<HeadersInit> {
  // Import dynamically to avoid SSR issues
  const { getPublicIp } = await import("./public-ip")
  
  let publicIp: string
  try {
    publicIp = await getPublicIp()
  } catch (error) {
    console.warn("Failed to get public IP:", error)
    publicIp = "unknown"
  }
  
  return {
    "Content-Type": "application/json",
    // Send public IP as X-Client-IP header (backend will prioritize this)
    "X-Client-IP": publicIp,
    "X-Forwarded-For": publicIp,
    "X-Real-IP": publicIp,
    ...additionalHeaders,
  }
}


