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
    REFRESH: "/api/auth/refresh"
};
function getApiUrl(endpoint) {
    return `${API_BASE_URL}${endpoint}`;
}
}),
"[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/app/api/auth/login/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/IdeaProjects/SafeOps-LogMiner/safeOps-frontend/lib/api-config.ts [app-route] (ecmascript)");
;
;
async function POST(request) {
    try {
        const { username, password, rememberMe } = await request.json();
        // Basic validation
        if (!username || !password) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Username and password are required"
            }, {
                status: 400
            });
        }
        // Call Spring Boot backend
        const backendUrl = `${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_BASE_URL"]}${__TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$lib$2f$api$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["API_ENDPOINTS"].LOGIN}`;
        const response = await fetch(backendUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });
        const data = await response.json();
        if (!response.ok) {
            // Handle Spring Boot error response
            const errorMessage = data.error || data.message || "Login failed";
            return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: errorMessage
            }, {
                status: response.status
            });
        }
        // Transform Spring Boot response to match frontend expectations
        // Spring Boot returns: { token, username, authorities }
        // Frontend expects: { token, user: { id, username, email } }
        // Note: We don't have email in the login response, so we'll need to fetch it or adjust frontend
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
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
        return __TURBOPACK__imported__module__$5b$project$5d2f$IdeaProjects$2f$SafeOps$2d$LogMiner$2f$safeOps$2d$frontend$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Internal server error"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__13415a6a._.js.map