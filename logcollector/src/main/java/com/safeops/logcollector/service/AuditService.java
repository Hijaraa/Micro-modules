package com.safeops.logcollector.service;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.respository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Service pour l'audit et le logging des actions de sécurité
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    /**
     * Enregistre une action d'audit
     */
    public void logAction(
            String performedBy,
            AuditLog.ActionType actionType,
            String description,
            String targetUserId,
            String targetUsername,
            Map<String, Object> details,
            HttpServletRequest request
    ) {
        try {
            AuditLog auditLog = AuditLog.builder()
                    .performedBy(performedBy)
                    .actionType(actionType)
                    .description(description)
                    .targetUserId(targetUserId)
                    .targetUsername(targetUsername)
                    .details(details)
                    .timestamp(LocalDateTime.now())
                    .ipAddress(extractIpAddress(request))
                    .userAgent(extractUserAgent(request))
                    .build();

            auditLogRepository.save(auditLog);
            log.debug("Audit log created: {} by {}", actionType, performedBy);
        } catch (Exception e) {
            log.error("Failed to create audit log: {}", e.getMessage(), e);
            // Ne pas bloquer l'opération si l'audit échoue
        }
    }

    /**
     * Enregistre une action d'audit (sans request)
     */
    public void logAction(
            String performedBy,
            AuditLog.ActionType actionType,
            String description,
            String targetUserId,
            String targetUsername,
            Map<String, Object> details
    ) {
        logAction(performedBy, actionType, description, targetUserId, targetUsername, details, null);
    }

    /**
     * Extrait l'adresse IP de la requête
     * Priority: X-Client-IP > X-Forwarded-For > X-Real-IP > Remote Address
     * Normalizes IPv6 localhost to IPv4 for better readability
     */
    private String extractIpAddress(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = null;

        // Priority 1: X-Client-IP (highest priority - sent by client/frontend with public IP)
        String clientIp = request.getHeader("X-Client-IP");
        if (clientIp != null && !clientIp.isEmpty() && !"unknown".equalsIgnoreCase(clientIp)) {
            ip = clientIp.trim();
            log.debug("AuditService: Extracted IP from X-Client-IP header: {}", ip);
        }

        // Priority 2: X-Forwarded-For (most common in proxied environments)
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isEmpty() && !"unknown".equalsIgnoreCase(forwardedFor)) {
                // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
                // Take the first one (original client IP)
                if (forwardedFor.contains(",")) {
                    ip = forwardedFor.split(",")[0].trim();
                } else {
                    ip = forwardedFor.trim();
                }
                log.debug("AuditService: Extracted IP from X-Forwarded-For header: {}", ip);
            }
        }

        // Priority 3: X-Real-IP
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isEmpty() && !"unknown".equalsIgnoreCase(realIp)) {
                ip = realIp.trim();
                log.debug("AuditService: Extracted IP from X-Real-IP header: {}", ip);
            }
        }

        // Priority 4: Fall back to remote address
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
            log.debug("AuditService: Extracted IP from remote address: {}", ip);
        }

        // Normalize IPv6 localhost to IPv4 for better readability
        if (ip != null) {
            ip = normalizeLocalhost(ip);
        }

        log.info("AuditService: Final extracted IP address: {}", ip);
        return ip != null && !ip.isEmpty() ? ip : "unknown";
    }

    /**
     * Normalize localhost addresses for better readability
     * Converts IPv6 localhost (0:0:0:0:0:0:0:1 or ::1) to IPv4 (127.0.0.1)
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
     * Extrait le user agent de la requête
     */
    private String extractUserAgent(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String userAgent = request.getHeader("User-Agent");
        return userAgent != null ? userAgent : "unknown";
    }
}

