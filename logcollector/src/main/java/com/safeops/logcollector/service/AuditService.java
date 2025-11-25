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
     */
    private String extractIpAddress(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        return ip != null ? ip : "unknown";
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

