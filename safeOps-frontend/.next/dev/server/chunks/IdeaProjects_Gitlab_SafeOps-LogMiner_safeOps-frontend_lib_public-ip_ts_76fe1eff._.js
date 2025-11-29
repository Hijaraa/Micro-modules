module.exports = [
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
];

//# sourceMappingURL=IdeaProjects_Gitlab_SafeOps-LogMiner_safeOps-frontend_lib_public-ip_ts_76fe1eff._.js.map