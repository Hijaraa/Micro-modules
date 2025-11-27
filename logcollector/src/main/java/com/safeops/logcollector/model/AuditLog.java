package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Audit Log entity for tracking security and administrative actions
 *
 * EXPLICATION:
 * - Stocké dans MongoDB collection "audit_logs"
 * - Enregistre toutes les actions importantes de sécurité
 * - Permet la traçabilité et la conformité
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "audit_logs")
public class AuditLog {

    @Id
    private String id;

    @Indexed
    private String performedBy;  // Username de l'utilisateur qui a effectué l'action

    @Indexed
    private String targetUserId;  // ID de l'utilisateur cible (si applicable)

    @Indexed
    private String targetUsername;  // Username de l'utilisateur cible (si applicable)

    @Indexed
    private ActionType actionType;  // Type d'action

    @Indexed
    private LocalDateTime timestamp;  // Date et heure de l'action

    private String description;  // Description de l'action

    private Map<String, Object> details;  // Détails supplémentaires (avant/après, etc.)

    private String ipAddress;  // Adresse IP de l'utilisateur

    private String userAgent;  // User agent du navigateur

    /**
     * Types d'actions auditées
     */
    public enum ActionType {
        // Role management
        ROLE_ASSIGNED,
        ROLE_REMOVED,
        ROLE_UPDATED,

        // Account management
        ACCOUNT_ENABLED,
        ACCOUNT_DISABLED,
        ACCOUNT_LOCKED,
        ACCOUNT_UNLOCKED,

        // Password management
        PASSWORD_CHANGED,
        PASSWORD_RESET_REQUESTED,
        PASSWORD_RESET_COMPLETED,

        // 2FA management
        TWO_FACTOR_ENABLED,
        TWO_FACTOR_DISABLED,
        TWO_FACTOR_RESET,
        TWO_FACTOR_RESET_REQUESTED,

        // Email verification
        EMAIL_VERIFIED,
        EMAIL_VERIFICATION_SENT,

        // Login events
        LOGIN_SUCCESS,
        LOGIN_FAILED,
        LOGOUT,

        // User management
        USER_CREATED,
        USER_UPDATED,
        USER_DELETED,
        USERNAME_CHANGED,

        // Security events
        PERMISSION_DENIED,
        UNAUTHORIZED_ACCESS_ATTEMPT
    }
}

