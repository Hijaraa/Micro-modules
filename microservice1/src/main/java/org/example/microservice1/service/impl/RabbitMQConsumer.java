package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogMessage;
import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.LogParsingService;
import org.example.microservice1.service.facade.ParsedLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class RabbitMQConsumer {

    private static final Logger log = LoggerFactory.getLogger(RabbitMQConsumer.class);

    @Autowired
    private LogParsingService logParsingService;

    @Autowired
    private ParsedLogService parsedLogService;

    @Autowired
    private RabbitMQPublisher publisher;

    /**
     * Consomme les logs depuis la queue logs.to.parse,
     * parse avec détection de secrets, sauvegarde en BD,
     * et publie le résultat vers logs.parsed
     */
    @RabbitListener(queues = "${rabbitmq.queue.logs}")
    @Transactional
    public void consumeLog(LogMessage message) {
        ParsedLog parsedLog = null;
        String logId = null;

        try {
            log.info("📥 Message reçu de RabbitMQ: pipelineId={}, platform={}",
                    message.getPipelineId(), message.getPlatform());

            // Validation platform
            LogPlatform platform;
            try {
                platform = LogPlatform.valueOf(message.getPlatform().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Platform invalide: " + message.getPlatform());
            }

            // Générer logId si non fourni
            logId = message.getLogId();
            if (logId == null || logId.isBlank()) {
                logId = platform.name().toLowerCase() + "-" +
                        UUID.randomUUID().toString().substring(0, 8);
            }

            log.info("🔄 Parsing du log logId={}", logId);

            // Parser avec détection de secrets
            parsedLog = logParsingService.parseLogWithSecrets(
                    message.getRawLog(),
                    platform,
                    message.getPipelineId(),
                    message.getProjectName(),
                    message.getBranch(),
                    message.getCommitSha()
            );

            // Compléter les métadonnées
            parsedLog.setLogId(logId);
            parsedLog.setKeycloakId(message.getKeycloakId());
            parsedLog.setPlatform(platform);
            parsedLog.setStatus(ParseStatus.COMPLETED);
            parsedLog.setCompletedAt(Instant.now());
            parsedLog.setCreatedAt(Instant.now());
            parsedLog.setUpdatedAt(Instant.now());

            // Sauvegarder en BD
            int saveResult = parsedLogService.save(parsedLog);

            if (saveResult <= 0) {
                log.warn("⚠️ Le log existe déjà en BD: logId={}", logId);
                // Récupérer l'existant pour publication
                ParsedLog existing = parsedLogService.findByLogId(logId);
                if (existing != null) {
                    parsedLog = existing;
                }
            }

            log.info("💾 Log sauvegardé en BD: logId={}, secrets={}, errors={}, warnings={}",
                    parsedLog.getLogId(),
                    parsedLog.getSecretsFound(),
                    parsedLog.getErrorCount(),
                    parsedLog.getWarningCount());

            // Publier le résultat vers logs.parsed
            publisher.publishParsedLog(parsedLog);

            log.info("✅ Log traité et publié avec succès: logId={} | Secrets trouvés: {} | Status: {}",
                    parsedLog.getLogId(),
                    parsedLog.getSecretsFound(),
                    parsedLog.getStatus());

        } catch (Exception e) {
            log.error("❌ Erreur lors du parsing du log: {}", e.getMessage(), e);

            // Tenter de sauvegarder l'échec
            try {
                if (logId == null && message != null) {
                    logId = message.getLogId();
                }

                if (logId == null) {
                    logId = "error-" + UUID.randomUUID().toString().substring(0, 8);
                }

                // Créer ou mettre à jour avec statut FAILED
                ParsedLog failedLog = parsedLog != null ? parsedLog : ParsedLog.builder()
                        .logId(logId)
                        .pipelineId(message != null ? message.getPipelineId() : null)
                        .keycloakId(message != null ? message.getKeycloakId() : null)
                        .projectName(message != null ? message.getProjectName() : null)
                        .branch(message != null ? message.getBranch() : null)
                        .commitSha(message != null ? message.getCommitSha() : null)
                        .rawLog(message != null ? message.getRawLog() : null)
                        .platform(message != null && message.getPlatform() != null ?
                                LogPlatform.valueOf(message.getPlatform().toUpperCase()) : null)
                        .createdAt(Instant.now())
                        .build();

                failedLog.setStatus(ParseStatus.FAILED);
                failedLog.setErrorMessage(e.getMessage() != null ?
                        e.getMessage().substring(0, Math.min(500, e.getMessage().length())) :
                        e.getClass().getSimpleName());
                failedLog.setCompletedAt(Instant.now());
                failedLog.setUpdatedAt(Instant.now());

                // Sauvegarder l'échec
                parsedLogService.save(failedLog);

                // Publier l'échec aussi (pour notification/monitoring)
                publisher.publishParsedLog(failedLog);

                log.info("📤 Échec publié vers RabbitMQ: logId={}", failedLog.getLogId());

            } catch (Exception ex) {
                log.error("❌ Impossible de persister ou publier l'échec: {}", ex.getMessage(), ex);
            }
        }
    }
}
