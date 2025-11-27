import { type NextRequest } from "next/server"

/**
 * Extract the real client IP address from Next.js request
 * 
 * Priority:
 * 1. X-Forwarded-For header (from proxy/load balancer)
 * 2. X-Real-IP header
 * 3. CF-Connecting-IP header (Cloudflare)
 * 4. Request IP from Next.js
 */
export function extractClientIp(request: NextRequest): string {
  // Try X-Forwarded-For first (most common in proxied environments)
  const forwardedFor = request.headers.get("x-forwarded-for")
  if (forwardedFor) {
    // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
    // Take the first one (original client IP)
    const ips = forwardedFor.split(",").map(ip => ip.trim())
    if (ips.length > 0 && ips[0] && ips[0] !== "unknown") {
      return ips[0]
    }
  }

  // Try X-Real-IP
  const realIp = request.headers.get("x-real-ip")
  if (realIp && realIp !== "unknown") {
    return realIp
  }

  // Try CF-Connecting-IP (Cloudflare)
  const cfIp = request.headers.get("cf-connecting-ip")
  if (cfIp && cfIp !== "unknown") {
    return cfIp
  }

  // Try to get IP from Next.js request
  // Note: request.ip might not be available in all environments
  // In production with proper proxy setup, X-Forwarded-For should be set
  let ip = request.ip
  
  // If request.ip is not available, try to get from headers
  if (!ip || ip === "unknown" || ip === "::1" || ip === "127.0.0.1") {
    // Check if there's any IP info in headers
    const cfConnectingIp = request.headers.get("cf-connecting-ip")
    if (cfConnectingIp) {
      ip = cfConnectingIp
    }
  }
  
  // Normalize and return
  if (ip && ip !== "unknown") {
    return normalizeLocalhost(ip)
  }

  // If still unknown, return the first IP from X-Forwarded-For if available
  // (this handles cases where the header exists but our earlier check didn't catch it)
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim()
    if (firstIp && firstIp !== "unknown") {
      return normalizeLocalhost(firstIp)
    }
  }

  return "unknown"
}

/**
 * Normalize localhost addresses for better readability
 */
function normalizeLocalhost(ip: string): string {
  if (!ip) {
    return ip
  }

  // Normalize IPv6 localhost variants to IPv4
  if (ip === "0:0:0:0:0:0:0:1" || ip === "::1" || ip === "[::1]") {
    return "127.0.0.1"
  }

  // Remove brackets from IPv6 addresses if present
  if (ip.startsWith("[") && ip.endsWith("]")) {
    return ip.substring(1, ip.length - 1)
  }

  return ip
}

