package org.example.microservice1.beans;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/**
 * Entité représentant un secret détecté dans un log
 * VOTRE RESPONSABILITÉ PRINCIPALE
 */
@Entity
@Table(name = "secret_detections", indexes = {
        @Index(name = "idx_parsed_log_id", columnList = "parsed_log_id"),
        @Index(name = "idx_severity", columnList = "severity"),
        @Index(name = "idx_secret_type", columnList = "secret_type"),
        @Index(name = "idx_is_false_positive", columnList = "is_false_positive")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class SecretDetection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Référence au log parsé
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parsed_log_id", nullable = false)
    private ParsedLog parsedLog;

    // ===== TYPE DE SECRET =====

    /**
     * Type de secret détecté
     * Exemples: AWS_ACCESS_KEY, GITHUB_TOKEN, GOOGLE_API_KEY, SLACK_WEBHOOK, etc.
     */
    @Column(nullable = false, name = "secret_type", length = 100)
    private String secretType;

    /**
     * Nom du pattern regex qui a matché
     * Référence au fichier secret-patterns.yml
     */
    @Column(name = "pattern_name", length = 100)
    private String patternName;

    /**
     * Sévérité du secret
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity severity;

    // ===== LOCALISATION =====

    /**
     * Numéro de ligne où le secret a été trouvé
     */
    @Column(name = "line_number")
    private Integer lineNumber;

    /**
     * Position de début dans la ligne (colonne)
     */
    @Column(name = "column_start")
    private Integer columnStart;

    /**
     * Position de fin dans la ligne (colonne)
     */
    @Column(name = "column_end")
    private Integer columnEnd;

    // ===== CONTENU =====

    /**
     * Valeur matchée (PARTIELLEMENT MASQUÉE)
     * Exemple: "AKIA****************WXYZ" au lieu de la clé complète
     */
    @Column(name = "matched_value", columnDefinition = "TEXT")
    private String matchedValue;

    /**
     * Contexte: 2 lignes avant le secret
     */
    @Column(name = "context_before", columnDefinition = "TEXT")
    private String contextBefore;

    /**
     * Ligne contenant le secret (masqué)
     */
    @Column(name = "context_line", columnDefinition = "TEXT")
    private String contextLine;

    /**
     * Contexte: 2 lignes après le secret
     */
    @Column(name = "context_after", columnDefinition = "TEXT")
    private String contextAfter;

    // ===== MÉTADONNÉES =====

    /**
     * Variable ou clé dans laquelle le secret a été trouvé
     * Exemple: "AWS_SECRET_ACCESS_KEY", "token", "api_key"
     */
    @Column(name = "variable_name", length = 255)
    private String variableName;

    /**
     * Step/Job où le secret a été détecté
     * Exemple: "Build", "Deploy", "Test"
     */
    @Column(name = "step_name", length = 255)
    private String stepName;

    // ===== GESTION DES FAUX POSITIFS =====

    /**
     * Marqué comme faux positif par un utilisateur
     */
    @Column(name = "is_false_positive")
    @Builder.Default
    private Boolean isFalsePositive = false;

    /**
     * ID Keycloak de l'utilisateur qui a marqué comme faux positif
     */
    @Column(name = "marked_by", length = 100)
    private String markedBy;

    /**
     * Date de marquage comme faux positif
     */
    @Column(name = "marked_at")
    private Instant markedAt;

    /**
     * Raison du marquage comme faux positif
     */
    @Column(name = "false_positive_reason", columnDefinition = "TEXT")
    private String falsePositiveReason;

    // ===== RÉSOLUTION =====

    /**
     * Le secret a été résolu (révoqué, rotation effectuée)
     */
    @Column(name = "is_resolved")
    @Builder.Default
    private Boolean isResolved = false;

    /**
     * Date de résolution
     */
    @Column(name = "resolved_at")
    private Instant resolvedAt;

    /**
     * ID Keycloak de l'utilisateur qui a résolu
     */
    @Column(name = "resolved_by", length = 100)
    private String resolvedBy;

    /**
     * Note de résolution
     */
    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;

    // ===== AUDIT =====

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // ===== HELPER METHODS =====

    /**
     * Masque une valeur (garde début et fin, masque le milieu)
     */
    public static String maskSecret(String value) {
        if (value == null || value.length() < 8) {
            return "***";
        }
        int visibleChars = Math.min(4, value.length() / 4);
        String start = value.substring(0, visibleChars);
        String end = value.substring(value.length() - visibleChars);
        int maskedLength = value.length() - (2 * visibleChars);
        return start + "*".repeat(Math.max(maskedLength, 4)) + end;
    }

    /**
     * Marque comme faux positif
     */
    public void markAsFalsePositive(String keycloakId, String reason) {
        this.isFalsePositive = true;
        this.markedBy = keycloakId;
        this.markedAt = Instant.now();
        this.falsePositiveReason = reason;
    }

    /**
     * Marque comme résolu
     */
    public void markAsResolved(String keycloakId, String note) {
        this.isResolved = true;
        this.resolvedBy = keycloakId;
        this.resolvedAt = Instant.now();
        this.resolutionNote = note;
    }
}