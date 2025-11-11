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
import java.util.ArrayList;
import java.util.List;

/**
 * Entité représentant un log parsé
 * C'est votre OUTPUT principal vers les autres microservices
 */
@Entity
@Table(name = "parsed_logs", indexes = {
        @Index(name = "idx_log_id", columnList = "log_id"),
        @Index(name = "idx_keycloak_id", columnList = "keycloak_id"),
        @Index(name = "idx_platform", columnList = "platform"),
        @Index(name = "idx_status", columnList = "status"),
        @Index(name = "idx_created_at", columnList = "created_at")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class ParsedLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * ID du log original (venant de LogCollector)
     * Format: github-{owner}-{repo}-{runId} ou gitlab-{projectId}-{pipelineId}
     */
    @Column(nullable = false, name = "log_id", length = 255, unique = true)
    private String logId;

    /**
     * ID de l'utilisateur Keycloak qui a demandé le parsing
     */
    @Column(nullable = false, name = "keycloak_id", length = 100)
    private String keycloakId;

    // ===== INFORMATIONS SOURCE =====

    /**
     * Plateforme d'origine du log
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LogPlatform platform;

    /**
     * Nom du projet/repo
     */
    @Column(name = "project_name", length = 255)
    private String projectName;

    /**
     * ID du pipeline/workflow/build
     */
    @Column(name = "pipeline_id", length = 100)
    private String pipelineId;

    /**
     * Branche Git
     */
    @Column(length = 100)
    private String branch;

    /**
     * Commit SHA
     */
    @Column(name = "commit_sha", length = 40)
    private String commitSha;

    // ===== STATUT DU PARSING =====

    /**
     * Statut du parsing
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ParseStatus status = ParseStatus.PENDING;

    /**
     * Message d'erreur si le parsing a échoué
     */
    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    // ===== DONNÉES PARSÉES =====

    /**
     * Log structuré en JSON
     * Exemple: {"steps": [...], "environment": {...}, "outputs": [...]}
     */
    @Column(name = "parsed_data", columnDefinition = "TEXT")
    private String parsedData;

    /**
     * Log brut (optionnel, pour référence)
     */
    @Column(name = "raw_log", columnDefinition = "TEXT")
    private String rawLog;

    // ===== MÉTRIQUES BASIQUES =====

    /**
     * Nombre total de lignes du log
     */
    @Column(name = "total_lines")
    private Integer totalLines;

    /**
     * Durée du parsing en millisecondes
     */
    @Column(name = "parsing_duration_ms")
    private Long parsingDurationMs;

    /**
     * Nombre d'erreurs détectées dans le log
     */
    @Column(name = "error_count")
    @Builder.Default
    private Integer errorCount = 0;

    /**
     * Nombre de warnings détectés dans le log
     */
    @Column(name = "warning_count")
    @Builder.Default
    private Integer warningCount = 0;

    /**
     * Durée d'exécution du pipeline (en secondes)
     * Extrait du log lui-même
     */
    @Column(name = "execution_duration_seconds")
    private Integer executionDurationSeconds;

    // ===== DÉTECTION DE SECRETS =====

    /**
     * Nombre de secrets détectés
     */
    @Column(name = "secrets_found")
    @Builder.Default
    private Integer secretsFound = 0;

    /**
     * Relation OneToMany avec SecretDetection
     */
    @OneToMany(mappedBy = "parsedLog", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<SecretDetection> secretDetections = new ArrayList<>();

    // ===== FLAGS =====

    /**
     * Indique si le parsing a été fait automatiquement (webhook) ou manuellement (API)
     */
    @Column(name = "is_automatic")
    @Builder.Default
    private Boolean isAutomatic = true;

    /**
     * Indique si le log a été envoyé aux autres microservices via Kafka
     */
    @Column(name = "is_published")
    @Builder.Default
    private Boolean isPublished = false;

    // ===== AUDIT =====

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    // ===== HELPER METHODS =====

    /**
     * Ajoute une détection de secret à ce log
     */
    public void addSecretDetection(SecretDetection secret) {
        secretDetections.add(secret);
        secret.setParsedLog(this);
        this.secretsFound = secretDetections.size();
    }

    /**
     * Marque le parsing comme terminé avec succès
     */
    public void markAsCompleted() {
        this.status = ParseStatus.COMPLETED;
        this.completedAt = Instant.now();
    }

    /**
     * Marque le parsing comme échoué
     */
    public void markAsFailed(String errorMessage) {
        this.status = ParseStatus.FAILED;
        this.errorMessage = errorMessage;
        this.completedAt = Instant.now();
    }
}
