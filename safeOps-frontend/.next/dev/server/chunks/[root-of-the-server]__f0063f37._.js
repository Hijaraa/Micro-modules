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
"[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/client-ip.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/api-helpers.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createApiHeaders",
    ()=>createApiHeaders,
    "createClientApiHeaders",
    ()=>createClientApiHeaders
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$client$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/client-ip.ts [app-route] (ecmascript)");
;
function createApiHeaders(request, additionalHeaders = {}) {
    const clientIp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$client$2d$ip$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["extractClientIp"])(request);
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
    const { getPublicIp } = await __turbopack_context__.A("[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/public-ip.ts [app-route] (ecmascript, async loader)");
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
"[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/app/api/auth/register/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/SafeOps-LogMiner/safeOps-frontend/lib/api-helpers.ts [app-route] (ecmascript)");
;
;
;
async function POST(request) {
    try {
        const { username, email, fullName, password, role } = await request.json();
        // Basic validation (Spring Boot will also validate)
        if (!username || !email || !fullName || !password) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "All fields are required"
            }, {
                status: 400
            });
        }
        // Note: Spring Boot requires password min 6 characters (not 8 like frontend validation)
        // Frontend validation is stricter, which is fine
        // Call Spring Boot backend
        const backendUrl = `${__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}${__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_ENDPOINTS"].REGISTER}`;
        const response = await fetch(backendUrl, {
            method: "POST",
            headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request),
            body: JSON.stringify({
                username,
                email,
                fullName,
                password,
                role: role || "USER" // Default to USER if not provided
            })
        });
        const data = await response.json();
        if (!response.ok) {
            // Handle Spring Boot error response
            const errorMessage = data.error || data.message || "Registration failed";
            return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: errorMessage
            }, {
                status: response.status
            });
        }
        // Spring Boot register returns: { message, username, email, roles, emailVerified }
        // Check if email verification is required
        const emailVerified = data.emailVerified !== false;
        // Only auto-login if email is already verified
        if (emailVerified) {
            try {
                const loginResponse = await fetch(`${__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}${__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_ENDPOINTS"].LOGIN}`, {
                    method: "POST",
                    headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request),
                    body: JSON.stringify({
                        username,
                        password
                    })
                });
                if (loginResponse.ok) {
                    const loginData = await loginResponse.json();
                    // Return token from login
                    return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                        token: loginData.token,
                        user: {
                            id: data.username,
                            username: data.username,
                            email: data.email,
                            fullName: fullName
                        },
                        roles: data.roles,
                        emailVerified: true
                    }, {
                        status: 201
                    });
                }
            } catch (loginError) {
                console.error("Auto-login after registration failed:", loginError);
            // Continue to return registration success without token
            }
        }
        // Return registration success (with emailVerified flag for frontend)
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message: data.message || "Registration successful",
            user: {
                id: data.username,
                username: data.username,
                email: data.email,
                fullName: fullName
            },
            roles: data.roles,
            emailVerified: data.emailVerified !== false
        }, {
            status: 201
        });
    } catch (error) {
        console.error("Registration error:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__f0063f37._.js.map