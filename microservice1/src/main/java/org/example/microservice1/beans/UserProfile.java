package org.example.microservice1.beans;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "user_profiles", indexes = {
        @Index(name = "idx_keycloak_id", columnList = "keycloak_id", unique = true)
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Référence au user Keycloak (JWT sub claim)
     * C'est la SEULE liaison avec Keycloak
     */
    @Column(nullable = false, unique = true, name = "keycloak_id", length = 100)
    private String keycloakId;

    // ===== PRÉFÉRENCES UTILISATEUR =====

    /**
     * Langue préférée de l'interface
     */
    @Column(name = "preferred_language", length = 10)
    @Builder.Default
    private String preferredLanguage = "en";

    /**
     * Notifications par email activées
     */
    @Column(name = "email_notifications")
    @Builder.Default
    private Boolean emailNotifications = true;

    /**
     * Webhook Slack pour notifications
     */
    @Column(name = "slack_webhook_url", length = 500)
    private String slackWebhookUrl;

    /**
     * Thème de l'interface
     */
    @Column(length = 20)
    @Builder.Default
    private String theme = "light"; // light, dark, auto

    // ===== CONFIGURATION PAR DÉFAUT =====

    /**
     * Configuration de parsing par défaut (JSON)
     * Exemple: {"autoDetectSecrets": true, "maskSecrets": true, "notifyOnHighSeverity": true}
     */
    @Column(name = "default_parser_config", columnDefinition = "TEXT")
    private String defaultParserConfig;

    /**
     * Parser automatiquement lors de l'upload
     */
    @Column(name = "auto_parse_on_upload")
    @Builder.Default
    private Boolean autoParseOnUpload = true;

    /**
     * Activer la détection de secrets par défaut
     */
    @Column(name = "enable_secret_detection")
    @Builder.Default
    private Boolean enableSecretDetection = true;

    /**
     * Notifier lors de détection de secrets critiques
     */
    @Column(name = "notify_on_critical_secrets")
    @Builder.Default
    private Boolean notifyOnCriticalSecrets = true;

    // ===== STATISTIQUES D'UTILISATION =====

    /**
     * Nombre total d'appels API effectués
     */
    @Column(name = "api_calls_count")
    @Builder.Default
    private Integer apiCallsCount = 0;

    /**
     * Nombre total de logs parsés
     */
    @Column(name = "total_logs_parsed")
    @Builder.Default
    private Integer totalLogsParsed = 0;

    /**
     * Nombre total de secrets détectés (tous logs confondus)
     */
    @Column(name = "total_secrets_detected")
    @Builder.Default
    private Integer totalSecretsDetected = 0;

    /**
     * Dernier login
     */
    @Column(name = "last_login")
    private Instant lastLogin;

    /**
     * Dernière activité (API call, parsing, etc.)
     */
    @Column(name = "last_activity")
    private Instant lastActivity;

    // ===== QUOTAS (pour rate limiting) =====

    /**
     * Limite de requêtes par minute (0 = utiliser la limite par défaut)
     */
    @Column(name = "rate_limit_per_minute")
    @Builder.Default
    private Integer rateLimitPerMinute = 0; // 0 = use default

    /**
     * Quota mensuel de parsing (0 = illimité)
     */
    @Column(name = "monthly_parsing_quota")
    @Builder.Default
    private Integer monthlyParsingQuota = 0; // 0 = unlimited

    /**
     * Nombre de parsing effectués ce mois-ci
     */
    @Column(name = "current_month_parsing_count")
    @Builder.Default
    private Integer currentMonthParsingCount = 0;

    /**
     * Date de reset du compteur mensuel
     */
    @Column(name = "quota_reset_date")
    private Instant quotaResetDate;

    // ===== AUDIT =====

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private Instant updatedAt;

    // ===== HELPER METHODS =====

    /**
     * Incrémente le compteur d'appels API
     */
    public void incrementApiCalls() {
        this.apiCallsCount++;
        this.lastActivity = Instant.now();
    }

    /**
     * Incrémente le compteur de logs parsés
     */
    public void incrementLogsParsed() {
        this.totalLogsParsed++;
        this.currentMonthParsingCount++;
        this.lastActivity = Instant.now();
    }

    /**
     * Incrémente le compteur de secrets détectés
     */
    public void addSecretsDetected(int count) {
        this.totalSecretsDetected += count;
    }

    /**
     * Vérifie si le quota mensuel est atteint
     */
    public boolean isQuotaExceeded() {
        if (monthlyParsingQuota == 0) {
            return false; // Unlimited
        }
        return currentMonthParsingCount >= monthlyParsingQuota;
    }

    /**
     * Reset le compteur mensuel si nécessaire
     */
    public void resetMonthlyQuotaIfNeeded() {
        Instant now = Instant.now();
        if (quotaResetDate == null || now.isAfter(quotaResetDate)) {
            this.currentMonthParsingCount = 0;
            // Set reset date to first day of next month
            this.quotaResetDate = now.plusSeconds(30L * 24 * 60 * 60); // ~30 days
        }
    }
}
