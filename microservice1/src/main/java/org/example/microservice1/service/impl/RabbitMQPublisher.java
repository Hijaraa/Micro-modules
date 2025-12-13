package org.example.microservice1.service.impl;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.ParsedLogMessage;
import org.example.microservice1.beans.SecretDetectionMessage;
import org.example.microservice1.service.facade.ParsedLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class RabbitMQPublisher {

    private static final Logger log = LoggerFactory.getLogger(RabbitMQPublisher.class);

    @Autowired
    private RabbitTemplate rabbitTemplate;

    @Autowired
    private ParsedLogService parsedLogService;

    @Value("${rabbitmq.exchange.parsed}")
    private String exchange;

    @Value("${rabbitmq.routing-key.parsed}")
    private String routingKey;

    /**
     * Publish a ParsedLog to RabbitMQ.
     * If the provided parsedLog looks incomplete (no id), we try to fetch the persisted entity by logId.
     */
    public void publishParsedLog(ParsedLog parsedLog) {
        if (parsedLog == null) {
            log.warn("publishParsedLog called with null parsedLog -> skipping publish");
            return;
        }

        // If parsedLog seems incomplete but we have a logId, try to fetch the persisted entity
        if (parsedLog.getId() == null && parsedLog.getLogId() != null) {
            try {
                ParsedLog persisted = parsedLogService.findByLogId(parsedLog.getLogId());
                if (persisted != null) {
                    parsedLog = persisted;
                } else {
                    log.debug("No persisted ParsedLog found for logId={}, will publish provided object", parsedLog.getLogId());
                }
            } catch (Exception e) {
                log.warn("Erreur en récupérant ParsedLog depuis le service pour logId={}: {}", parsedLog.getLogId(), e.getMessage());
                // continue with provided parsedLog
            }
        }

        // Build the message DTO
        ParsedLogMessage message = new ParsedLogMessage();
        message.setId(parsedLog.getId());
        message.setLogId(parsedLog.getLogId());
        message.setPlatform(parsedLog.getPlatform() != null ? parsedLog.getPlatform().name() : null);
        message.setStatus(parsedLog.getStatus() != null ? parsedLog.getStatus().name() : null);
        message.setErrorCount(parsedLog.getErrorCount());
        message.setWarningCount(parsedLog.getWarningCount());
        message.setSecretsFound(parsedLog.getSecretsFound());
        message.setParsedData(parsedLog.getParsedData());
        message.setPipelineId(parsedLog.getPipelineId());
        message.setProjectName(parsedLog.getProjectName());
        message.setBranch(parsedLog.getBranch());
        message.setCommitSha(parsedLog.getCommitSha());
        List<SecretDetectionMessage> secrets;
        if (parsedLog.getSecretDetections() == null || parsedLog.getSecretDetections().isEmpty()) {
            secrets = Collections.emptyList();
        } else {
            secrets = parsedLog.getSecretDetections().stream()
                    .filter(Objects::nonNull)
                    .map(sd -> new SecretDetectionMessage(
                            sd.getSecretType(),
                            sd.getSeverity() != null ? sd.getSeverity().name() : null,
                            sd.getLineNumber(),
                            sd.getMatchedValue()
                    ))
                    .collect(Collectors.toList());
        }
        message.setSecrets(secrets);

        // Validate exchange/routingKey
        if (exchange == null || exchange.trim().isEmpty() || routingKey == null || routingKey.trim().isEmpty()) {
            log.error("RabbitMQ exchange or routingKey not configured. exchange='{}' routingKey='{}'", exchange, routingKey);
            return;
        }

        try {
            rabbitTemplate.convertAndSend(exchange, routingKey, message);
            log.info("Published parsed log to RabbitMQ exchange='{}' routingKey='{}' logId={}",
                    exchange, routingKey, parsedLog.getLogId());
        } catch (Exception e) {
            log.error("Failed to publish parsed log to RabbitMQ for logId={} : {}", parsedLog.getLogId(), e.getMessage(), e);
            // Optionally : marquer parsedLog comme 'is_published=false' ou autre action de reprise
        }
    }

    /**
     * Convenience: publish by logId (fetches persisted entity first).
     */
    public void publishParsedLogByLogId(String logId) {
        if (logId == null) {
            log.warn("publishParsedLogByLogId called with null logId");
            return;
        }
        try {
            ParsedLog persisted = parsedLogService.findByLogId(logId);
            if (persisted == null) {
                log.warn("No ParsedLog found for logId={}, skipping publish", logId);
                return;
            }
            publishParsedLog(persisted);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération du ParsedLog pour publication logId={}: {}", logId, e.getMessage(), e);
        }
    }
}
