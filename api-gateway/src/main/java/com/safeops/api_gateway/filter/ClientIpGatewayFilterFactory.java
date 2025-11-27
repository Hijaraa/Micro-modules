package com.safeops.api_gateway.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.net.InetSocketAddress;

/**
 * Gateway Filter to extract and forward real client IP address
 * 
 * This filter:
 * 1. Extracts the real client IP from the incoming request
 * 2. Adds it to X-Forwarded-For or X-Real-IP header
 * 3. Forwards it to downstream services
 */
@Slf4j
@Component
public class ClientIpGatewayFilterFactory
        extends AbstractGatewayFilterFactory<ClientIpGatewayFilterFactory.Config> {

    public ClientIpGatewayFilterFactory() {
        super(Config.class);
    }

    @Override
    public GatewayFilter apply(Config config) {
        return (exchange, chain) -> {
            ServerHttpRequest request = exchange.getRequest();
            
            // Extract real client IP
            String clientIp = extractClientIp(request);
            
            log.info("🌐 Client IP extracted: {} for {} (Remote: {})", 
                    clientIp, 
                    request.getURI(),
                    request.getRemoteAddress() != null ? request.getRemoteAddress().getAddress().getHostAddress() : "null");
            
            // Add client IP to headers for downstream services
            ServerHttpRequest.Builder requestBuilder = request.mutate();
            
            // Preserve X-Client-IP if it exists (highest priority)
            String existingClientIp = request.getHeaders().getFirst("X-Client-IP");
            if (existingClientIp != null && !existingClientIp.isEmpty()) {
                requestBuilder.header("X-Client-IP", existingClientIp);
                log.debug("Gateway: Preserving X-Client-IP: {}", existingClientIp);
            } else {
                // Set X-Client-IP with extracted IP
                requestBuilder.header("X-Client-IP", clientIp);
            }
            
            // Handle X-Forwarded-For
            String existingForwardedFor = request.getHeaders().getFirst("X-Forwarded-For");
            if (existingForwardedFor != null && !existingForwardedFor.isEmpty()) {
                // Append to existing X-Forwarded-For
                requestBuilder.header("X-Forwarded-For", existingForwardedFor + ", " + clientIp);
            } else {
                // Set new X-Forwarded-For
                requestBuilder.header("X-Forwarded-For", clientIp);
            }
            
            // Always set X-Real-IP with the extracted client IP
            requestBuilder.header("X-Real-IP", clientIp);
            
            ServerHttpRequest modifiedRequest = requestBuilder.build();
            
            return chain.filter(exchange.mutate().request(modifiedRequest).build());
        };
    }

    /**
     * Extract the real client IP address from the request
     * Priority: X-Client-IP -> X-Forwarded-For -> X-Real-IP -> Remote Address
     */
    private String extractClientIp(ServerHttpRequest request) {
        // Priority 1: X-Client-IP (highest priority - sent by client/frontend with public IP)
        String clientIp = request.getHeaders().getFirst("X-Client-IP");
        if (clientIp != null && !clientIp.isEmpty() && !"unknown".equalsIgnoreCase(clientIp)) {
            log.debug("Gateway: Using X-Client-IP: {}", clientIp);
            return clientIp.trim();
        }
        
        // Priority 2: Try X-Forwarded-For (if request comes through another proxy)
        String forwardedFor = request.getHeaders().getFirst("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isEmpty() && !"unknown".equalsIgnoreCase(forwardedFor)) {
            // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
            // Take the first one (original client IP)
            String ip = forwardedFor.contains(",") 
                ? forwardedFor.split(",")[0].trim() 
                : forwardedFor.trim();
            log.debug("Gateway: Using X-Forwarded-For: {}", ip);
            return ip;
        }
        
        // Priority 3: Try X-Real-IP
        String realIp = request.getHeaders().getFirst("X-Real-IP");
        if (realIp != null && !realIp.isEmpty() && !"unknown".equalsIgnoreCase(realIp)) {
            log.debug("Gateway: Using X-Real-IP: {}", realIp);
            return realIp.trim();
        }
        
        // Priority 4: Fall back to remote address
        InetSocketAddress remoteAddress = request.getRemoteAddress();
        if (remoteAddress != null && remoteAddress.getAddress() != null) {
            String ip = remoteAddress.getAddress().getHostAddress();
            // Normalize IPv6 localhost to IPv4
            ip = normalizeLocalhost(ip);
            log.debug("Gateway: Using remote address: {}", ip);
            return ip;
        }
        
        return "unknown";
    }

    /**
     * Normalize localhost addresses for better readability
     */
    private String normalizeLocalhost(String ip) {
        if (ip == null) {
            return ip;
        }
        
        // Normalize IPv6 localhost variants to IPv4
        if (ip.equals("0:0:0:0:0:0:0:1") || ip.equals("::1") || ip.equals("[::1]")) {
            return "127.0.0.1";
        }
        
        // Remove brackets from IPv6 addresses if present
        if (ip.startsWith("[") && ip.endsWith("]")) {
            return ip.substring(1, ip.length() - 1);
        }
        
        return ip;
    }

    /**
     * Configuration class
     */
    public static class Config {
        // Can be extended with configuration properties if needed
    }
}

