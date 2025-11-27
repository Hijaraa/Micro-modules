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
"[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
    ADMIN_AUDIT_LOGS: "/api/admin/audit-logs"
};
function getApiUrl(endpoint) {
    return `${API_BASE_URL}${endpoint}`;
}
}),
"[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/app/api/admin/users/[id]/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST,
    "PUT",
    ()=>PUT
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)");
;
;
async function GET(request, { params }) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Authorization token required"
            }, {
                status: 401
            });
        }
        const token = authHeader.replace("Bearer ", "");
        const response = await fetch(`${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users/${params.id}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });
        const data = await response.json();
        if (!response.ok) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: data.error || "Failed to fetch user"
            }, {
                status: response.status
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: 200
        });
    } catch (error) {
        console.error("Admin user error:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
async function PUT(request, { params }) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Authorization token required"
            }, {
                status: 401
            });
        }
        // Handle Next.js App Router params (can be Promise)
        const resolvedParams = await Promise.resolve(params);
        const userId = resolvedParams.id;
        if (!userId || userId === "undefined") {
            console.error("Admin user update - Missing or invalid ID:", userId);
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "User ID is required"
            }, {
                status: 400
            });
        }
        const token = authHeader.replace("Bearer ", "");
        const body = await request.json();
        const { action, ...payload } = body;
        console.log("Admin user update - User ID:", userId);
        console.log("Admin user update - Action:", action);
        console.log("Admin user update - Payload:", payload);
        // Determine endpoint based on action
        let gatewayEndpoint = `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users/${userId}`;
        let backendEndpoint = `http://localhost:9091/api/admin/users/${userId}`;
        let method = "PUT";
        if (action === "update-roles") {
            gatewayEndpoint += "/roles";
            backendEndpoint += "/roles";
        } else if (action === "toggle-enabled") {
            gatewayEndpoint += "/enable";
            backendEndpoint += "/enable";
        } else if (action === "reset-password") {
            gatewayEndpoint += "/password";
            backendEndpoint += "/password";
        } else if (action === "toggle-2fa") {
            gatewayEndpoint += "/2fa";
            backendEndpoint += "/2fa";
        } else if (action === "reset-2fa") {
            gatewayEndpoint += "/2fa/reset";
            backendEndpoint += "/2fa/reset";
            method = "POST";
        }
        console.log("Admin user update - Calling gateway:", gatewayEndpoint);
        let response = await fetch(gatewayEndpoint, {
            method: method,
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });
        // If gateway returns 404, try direct backend connection
        if (response.status === 404) {
            console.warn("Admin user update - Gateway returned 404, trying direct backend connection");
            console.log("Admin user update - Calling backend:", backendEndpoint);
            response = await fetch(backendEndpoint, {
                method: method,
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });
        }
        const data = await response.json();
        if (!response.ok) {
            console.error("Admin user update - Error response:", data);
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: data.error || data.message || "Failed to update user"
            }, {
                status: response.status
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: 200
        });
    } catch (error) {
        console.error("Admin user update - Exception:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: error?.message || "Internal server error"
        }, {
            status: 500
        });
    }
}
async function POST(request, { params }) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Authorization token required"
            }, {
                status: 401
            });
        }
        const token = authHeader.replace("Bearer ", "");
        const body = await request.json();
        const { action } = body;
        // Only reset-2fa uses POST
        if (action !== "reset-2fa") {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Invalid action for POST method"
            }, {
                status: 400
            });
        }
        const endpoint = `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}/api/admin/users/${params.id}/2fa/reset`;
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });
        const data = await response.json();
        if (!response.ok) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: data.error || "Failed to reset 2FA"
            }, {
                status: response.status
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: 200
        });
    } catch (error) {
        console.error("Admin user reset 2FA error:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__dc132576._.js.map