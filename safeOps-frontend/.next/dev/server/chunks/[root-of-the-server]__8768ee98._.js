module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * API Configuration
 * 
 * API Gateway Configuration
 * Base URL: http://localhost:9090
 */ // API Gateway Base URL
// Gateway runs on port 9090, which forwards to the actual API on port 9091
__turbopack_context__.s([
    "API_BASE_URL",
    ()=>API_BASE_URL,
    "API_ENDPOINTS",
    ()=>API_ENDPOINTS,
    "getApiUrl",
    ()=>getApiUrl
]);
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:9090";
const API_ENDPOINTS = {
    LOGIN: "/api/auth/login",
    REGISTER: "/api/auth/register",
    ME: "/api/auth/me",
    REFRESH: "/api/auth/refresh",
    VERIFY_EMAIL: "/api/auth/verify-email",
    RESEND_VERIFICATION: "/api/auth/resend-verification",
    UPDATE_PROFILE: "/api/auth/me/profile",
    CHANGE_PASSWORD: "/api/auth/me/password",
    TOGGLE_2FA: "/api/auth/me/2fa",
    LOGIN_HISTORY: "/api/auth/me/login-history",
    // Admin endpoints
    ADMIN_USERS: "/api/admin/users",
    ADMIN_USER: "/api/admin/users",
    ADMIN_UPDATE_ROLES: "/api/admin/users",
    ADMIN_TOGGLE_ENABLED: "/api/admin/users",
    ADMIN_RESET_PASSWORD: "/api/admin/users",
    ADMIN_TOGGLE_2FA: "/api/admin/users",
    ADMIN_RESET_2FA: "/api/admin/users",
    ADMIN_AUDIT_LOGS: "/api/admin/audit-logs",
    // LogParser microservice endpoints (routed through API Gateway)
    LOG_PARSER_BASE: "/api/v1",
    PARSED_LOGS: "/api/v1/parsedLog",
    PARSED_LOG_BY_ID: "/api/v1/parsedLog/logId",
    SECRET_DETECTIONS: "/api/v1/secretDetection",
    SECRET_DETECTION_BY_ID: "/api/v1/secretDetection/id",
    LOG_PARSING_PARSE: "/api/v1/logParsing/parse",
    LOG_PARSING_PARSE_WITH_SECRETS: "/api/v1/logParsing/parseWithSecrets",
    LOG_PARSING_PARSE_AND_SAVE: "/api/v1/logParsing/parseAndSave"
};
function getApiUrl(endpoint) {
    return `${API_BASE_URL}${endpoint}`;
}
}),
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/client-ip.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "extractClientIp",
    ()=>extractClientIp
]);
function extractClientIp(request) {
    // Try X-Forwarded-For first (most common in proxied environments)
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
        // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
        // Take the first one (original client IP)
        const ips = forwardedFor.split(",").map((ip)=>ip.trim());
        if (ips.length > 0 && ips[0] && ips[0] !== "unknown") {
            return ips[0];
        }
    }
    // Try X-Real-IP
    const realIp = request.headers.get("x-real-ip");
    if (realIp && realIp !== "unknown") {
        return realIp;
    }
    // Try CF-Connecting-IP (Cloudflare)
    const cfIp = request.headers.get("cf-connecting-ip");
    if (cfIp && cfIp !== "unknown") {
        return cfIp;
    }
    // Try to get IP from Next.js request
    // Note: request.ip might not be available in all environments
    // In production with proper proxy setup, X-Forwarded-For should be set
    let ip = request.ip;
    // If request.ip is not available, try to get from headers
    if (!ip || ip === "unknown" || ip === "::1" || ip === "127.0.0.1") {
        // Check if there's any IP info in headers
        const cfConnectingIp = request.headers.get("cf-connecting-ip");
        if (cfConnectingIp) {
            ip = cfConnectingIp;
        }
    }
    // Normalize and return
    if (ip && ip !== "unknown") {
        return normalizeLocalhost(ip);
    }
    // If still unknown, return the first IP from X-Forwarded-For if available
    // (this handles cases where the header exists but our earlier check didn't catch it)
    if (forwardedFor) {
        const firstIp = forwardedFor.split(",")[0]?.trim();
        if (firstIp && firstIp !== "unknown") {
            return normalizeLocalhost(firstIp);
        }
    }
    return "unknown";
}
/**
 * Normalize localhost addresses for better readability
 */ function normalizeLocalhost(ip) {
    if (!ip) {
        return ip;
    }
    // Normalize IPv6 localhost variants to IPv4
    if (ip === "0:0:0:0:0:0:0:1" || ip === "::1" || ip === "[::1]") {
        return "127.0.0.1";
    }
    // Remove brackets from IPv6 addresses if present
    if (ip.startsWith("[") && ip.endsWith("]")) {
        return ip.substring(1, ip.length - 1);
    }
    return ip;
}
}),
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-helpers.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createApiHeaders",
    ()=>createApiHeaders,
    "createClientApiHeaders",
    ()=>createClientApiHeaders
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$client$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/client-ip.ts [app-route] (ecmascript)");
;
function createApiHeaders(request, additionalHeaders = {}) {
    const clientIp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$client$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["extractClientIp"])(request);
    return {
        "Content-Type": "application/json",
        // Forward client IP to API Gateway
        "X-Forwarded-For": clientIp,
        "X-Real-IP": clientIp,
        ...additionalHeaders
    };
}
async function createClientApiHeaders(additionalHeaders = {}) {
    // Import dynamically to avoid SSR issues
    const { getPublicIp } = await __turbopack_context__.A("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/public-ip.ts [app-route] (ecmascript, async loader)");
    let publicIp;
    try {
        publicIp = await getPublicIp();
    } catch (error) {
        console.warn("Failed to get public IP:", error);
        publicIp = "unknown";
    }
    return {
        "Content-Type": "application/json",
        // Send public IP as X-Client-IP header (backend will prioritize this)
        "X-Client-IP": publicIp,
        "X-Forwarded-For": publicIp,
        "X-Real-IP": publicIp,
        ...additionalHeaders
    };
}
}),
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/public-ip.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Get the client's public IP address using a free service
 * This is used to send the real IP to the backend even when accessing via localhost
 */ __turbopack_context__.s([
    "clearCachedIp",
    ()=>clearCachedIp,
    "getPublicIp",
    ()=>getPublicIp
]);
let cachedIp = null;
let ipPromise = null;
async function getPublicIp() {
    // Return cached IP if available
    if (cachedIp) {
        return cachedIp;
    }
    // Return existing promise if already fetching
    if (ipPromise) {
        return ipPromise;
    }
    // Create a new promise to fetch IP
    ipPromise = (async ()=>{
        const services = [
            'https://api.ipify.org?format=json',
            'https://api64.ipify.org?format=json',
            'https://ipapi.co/json/',
            'https://ip-api.com/json/'
        ];
        for (const service of services){
            try {
                // Create AbortController for timeout
                const controller = new AbortController();
                const timeoutId = setTimeout(()=>controller.abort(), 3000) // 3 second timeout
                ;
                const response = await fetch(service, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json'
                    },
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                if (!response.ok) {
                    continue;
                }
                const data = await response.json();
                // Different services return IP in different formats
                let ip = null;
                if (data.ip) {
                    ip = data.ip;
                } else if (data.query) {
                    ip = data.query;
                } else if (typeof data === 'string') {
                    ip = data.trim();
                }
                if (ip && ip !== 'unknown' && isValidIp(ip)) {
                    cachedIp = ip;
                    return ip;
                }
            } catch (error) {
                // Try next service
                console.debug(`Failed to get IP from ${service}:`, error);
                continue;
            }
        }
        // If all services fail, return unknown
        return 'unknown';
    })();
    return ipPromise;
}
/**
 * Check if a string is a valid IP address
 */ function isValidIp(ip) {
    // IPv4 regex
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    // IPv6 regex (simplified)
    const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
    if (ipv4Regex.test(ip)) {
        // Validate IPv4 ranges
        const parts = ip.split('.');
        return parts.every((part)=>{
            const num = parseInt(part, 10);
            return num >= 0 && num <= 255;
        });
    }
    return ipv6Regex.test(ip) || ip.includes(':');
}
function clearCachedIp() {
    cachedIp = null;
    ipPromise = null;
}
}),
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/app/api/auth/login/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-helpers.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$public$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/public-ip.ts [app-route] (ecmascript)");
;
;
;
;
async function POST(request) {
    try {
        const { username, password, rememberMe, verificationCode } = await request.json();
        // Basic validation
        if (!username || !password) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Username and password are required"
            }, {
                status: 400
            });
        }
        // Get public IP address (this works even when accessing via localhost)
        let publicIp;
        try {
            publicIp = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$public$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPublicIp"])();
        } catch (error) {
            console.warn("Failed to get public IP, using server-extracted IP:", error);
            publicIp = "unknown";
        }
        // Call Spring Boot backend through API Gateway
        const backendUrl = `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_ENDPOINTS"].LOGIN}`;
        // Create headers with public IP as X-Client-IP (backend will prioritize this)
        const headers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request, {
            "X-Client-IP": publicIp
        });
        const response = await fetch(backendUrl, {
            method: "POST",
            headers,
            body: JSON.stringify({
                username,
                password,
                verificationCode: verificationCode || null
            })
        });
        const data = await response.json();
        // Check if 2FA is required (successful response but requires 2FA)
        if (response.ok && data.requiresTwoFactor) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                requiresTwoFactor: true,
                message: data.message,
                email: data.email,
                codeLength: data.codeLength,
                rateLimited: data.rateLimited || false
            }, {
                status: 200
            });
        }
        if (!response.ok) {
            // Handle Spring Boot error response
            // If it's an email verification error, pass through the verification details
            if (data.requiresVerification || data.error === "Email not verified" || data.field === "email") {
                return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: data.error || "Email not verified",
                    message: data.message || "Please verify your email to continue.",
                    requiresVerification: true,
                    isOldAccount: data.isOldAccount || false,
                    email: data.email,
                    codeEndpoint: data.codeEndpoint,
                    verifyEndpoint: data.verifyEndpoint
                }, {
                    status: response.status
                });
            }
            // If it's a verification code error, return it so user can retry
            if (data.field === "verificationCode" || data.error?.toLowerCase().includes("verification")) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: data.error || "Invalid verification code",
                    message: data.message || "The verification code is incorrect or has expired.",
                    requiresTwoFactor: true,
                    email: data.email
                }, {
                    status: response.status
                });
            }
            const errorMessage = data.error || data.message || "Login failed";
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: errorMessage
            }, {
                status: response.status
            });
        }
        // Transform Spring Boot response to match frontend expectations
        // Spring Boot returns: { token, username, authorities }
        // Frontend expects: { token, user: { id, username, email } }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            token: data.token,
            user: {
                id: data.username,
                username: data.username,
                email: ""
            },
            // Include authorities for future use
            authorities: data.authorities
        }, {
            status: 200
        });
    } catch (error) {
        console.error("Login error:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__8768ee98._.js.map