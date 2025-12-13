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
"[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/app/api/admin/users/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/Gitlab/SafeOps-LogMiner/safeOps-frontend/lib/api-helpers.ts [app-route] (ecmascript)");
;
;
;
async function GET(request) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            console.error("Admin users API - Missing or invalid Authorization header");
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Authorization token required"
            }, {
                status: 401
            });
        }
        const token = authHeader.replace("Bearer ", "");
        const searchParams = request.nextUrl.searchParams;
        const query = searchParams.get("query");
        // Try gateway first, fallback to direct backend if gateway returns 404
        const gatewayUrl = query ? `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users/search?query=${encodeURIComponent(query)}` : `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users`;
        // Direct backend URL (fallback)
        const backendUrl = query ? `http://localhost:9091/api/admin/users/search?query=${encodeURIComponent(query)}` : `http://localhost:9091/api/admin/users`;
        console.log("Admin users API - Fetching from gateway:", gatewayUrl);
        console.log("Admin users API - API_BASE_URL:", __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]);
        let response = await fetch(gatewayUrl, {
            method: "GET",
            headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request, {
                "Authorization": `Bearer ${token}`
            })
        });
        // If gateway returns 404, try direct backend connection
        if (response.status === 404) {
            console.warn("Admin users API - Gateway returned 404, trying direct backend connection");
            console.log("Admin users API - Fetching from backend:", backendUrl);
            response = await fetch(backendUrl, {
                method: "GET",
                headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request, {
                    "Authorization": `Bearer ${token}`
                })
            });
        }
        console.log("Admin users API - Response status:", response.status);
        console.log("Admin users API - Response ok:", response.ok);
        console.log("Admin users API - Response headers:", Object.fromEntries(response.headers.entries()));
        if (!response.ok) {
            let errorData = {};
            const contentType = response.headers.get("content-type");
            // Try to get response text first
            let responseText = "";
            try {
                responseText = await response.text();
            } catch (e) {
                console.error("Admin users API - Failed to read response text:", e);
            }
            if (contentType && contentType.includes("application/json") && responseText) {
                try {
                    errorData = JSON.parse(responseText);
                } catch (e) {
                    console.error("Admin users API - Failed to parse error JSON:", e);
                    errorData = {
                        error: responseText || `HTTP ${response.status}: ${response.statusText}`
                    };
                }
            } else {
                console.error("Admin users API - Non-JSON error response:", responseText);
                errorData = {
                    error: responseText || `HTTP ${response.status}: ${response.statusText}`,
                    status: response.status,
                    statusText: response.statusText
                };
            }
            console.error("Admin users API - Error response:", errorData);
            console.error("Admin users API - Response status:", response.status);
            console.error("Admin users API - Response statusText:", response.statusText);
            // Provide more specific error messages
            let errorMessage = "Failed to fetch users";
            if (response.status === 403) {
                errorMessage = "Access denied. You must have ADMIN role to access this page.";
            } else if (response.status === 401) {
                errorMessage = "Authentication required. Please log in again.";
            } else if (errorData.error) {
                errorMessage = errorData.error;
            } else if (errorData.message) {
                errorMessage = errorData.message;
            }
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: errorMessage,
                details: errorData,
                status: response.status
            }, {
                status: response.status
            });
        }
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const text = await response.text();
            console.error("Admin users API - Non-JSON success response:", text);
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Server returned non-JSON response",
                details: text.substring(0, 200)
            }, {
                status: 500
            });
        }
        const data = await response.json();
        console.log("Admin users API - Response data:", data);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: 200
        });
    } catch (error) {
        console.error("Admin users API - Exception:", error);
        console.error("Admin users API - Error message:", error?.message);
        console.error("Admin users API - Error stack:", error?.stack);
        // Check if it's a network error
        if (error?.message?.includes("fetch") || error?.code === "ECONNREFUSED") {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Cannot connect to backend server. Please ensure the API Gateway and backend are running."
            }, {
                status: 503
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: error?.message || "Internal server error",
            details: error?.toString()
        }, {
            status: 500
        });
    }
}
async function POST(request) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Authorization token required"
            }, {
                status: 401
            });
        }
        const token = authHeader.replace("Bearer ", "");
        const body = await request.json();
        const gatewayUrl = `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users`;
        const backendUrl = `http://localhost:9091/api/admin/users`;
        console.log("Admin users API (POST) - Creating user via gateway:", gatewayUrl);
        let response = await fetch(gatewayUrl, {
            method: "POST",
            headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request, {
                "Authorization": `Bearer ${token}`
            }),
            body: JSON.stringify(body)
        });
        // If gateway returns 404, try direct backend connection
        if (response.status === 404) {
            console.warn("Admin users API (POST) - Gateway returned 404, trying direct backend connection");
            console.log("Admin users API (POST) - Creating user via backend:", backendUrl);
            response = await fetch(backendUrl, {
                method: "POST",
                headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApiHeaders"])(request, {
                    "Authorization": `Bearer ${token}`
                }),
                body: JSON.stringify(body)
            });
        }
        const data = await response.json();
        if (!response.ok) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: data.error || "Failed to create user"
            }, {
                status: response.status
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: 200
        });
    } catch (error) {
        console.error("Create user error:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$Gitlab$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__df4be887._.js.map