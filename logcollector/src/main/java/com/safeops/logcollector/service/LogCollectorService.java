package com.safeops.logcollector.service;

import com.safeops.logcollector.dto.message.LogMessage;
import com.safeops.logcollector.dto.request.LogUploadRequest;
import com.safeops.logcollector.dto.response.LogResponse;
import com.safeops.logcollector.exception.LogNotFoundException;
import com.safeops.logcollector.exception.LogStorageException;
import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.respository.LogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Main service for log collection and storage
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LogCollectorService {

    private final LogRepository logRepository;
    private final RabbitTemplate rabbitTemplate;
    private final MongoTemplate mongoTemplate;

    /**
     * Store a log document manually uploaded
     */
    @Transactional
    public LogResponse storeLog(LogUploadRequest request) {
        try {
            log.info("Storing log for repository: {}", request.getRepository());

            LogDocument logDocument = LogDocument.builder()
                    .logId(UUID.randomUUID().toString())
                    .platform(request.getPlatform())
                    .repository(request.getRepository())
                    .branch(request.getBranch())
                    .commit(request.getCommit())
                    .author(request.getAuthor())
                    .status(request.getStatus() != null ? request.getStatus() : LogDocument.LogStatus.UNKNOWN)
                    .workflowName(request.getWorkflowName())
                    .jobName(request.getJobName())
                    .rawLog(request.getRawLog())
                    .startedAt(request.getStartedAt())
                    .completedAt(request.getCompletedAt())
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .metadata(request.getMetadata())
                    .processed(false)
                    .retryCount(0)
                    .build();

            // Calculate duration if start and end times are provided
            if (request.getStartedAt() != null && request.getCompletedAt() != null) {
                logDocument.setDuration(
                        java.time.Duration.between(request.getStartedAt(), request.getCompletedAt()).getSeconds()
                );
            }

            LogDocument saved = logRepository.save(logDocument);
            log.info("Log stored successfully with ID: {}", saved.getId());

            // Send to parser queue
            sendToParserQueue(saved);

            return LogResponse.fromEntity(saved);

        } catch (Exception e) {
            log.error("Failed to store log for repository: {}", request.getRepository(), e);
            throw new LogStorageException(request.getRepository(), e.getMessage(), e);
        }
    }

    /**
     * Store a log from external API collection
     */
    @Transactional
    public LogDocument storeLogFromApi(LogDocument logDocument) {
        try {
            logDocument.setCreatedAt(LocalDateTime.now());
            logDocument.setUpdatedAt(LocalDateTime.now());
            logDocument.setProcessed(false);

            LogDocument saved = logRepository.save(logDocument);
            log.info("Log from API stored with ID: {}", saved.getLogId());

            // Send to parser queue
            sendToParserQueue(saved);

            return saved;

        } catch (Exception e) {
            log.error("Failed to store log from API: {}", logDocument.getLogId(), e);
            throw new LogStorageException(logDocument.getLogId(), e.getMessage(), e);
        }
    }

    /**
     * Get log by ID
     */
    public LogResponse getLogById(String id) {
        LogDocument log = logRepository.findById(id)
                .orElseThrow(() -> new LogNotFoundException(id));

        return LogResponse.fromEntity(log);
    }

    /**
     * Get log by external log ID (e.g., GitHub run ID)
     */
    public LogResponse getLogByLogId(String logId) {
        LogDocument log = logRepository.findByLogId(logId)
                .orElseThrow(() -> new LogNotFoundException(logId));

        return LogResponse.fromEntity(log);
    }

    /**
     * Get logs by repository
     */
    public List<LogResponse> getLogsByRepository(String repository) {
        return logRepository.findByRepository(repository).stream()
                .map(LogResponse::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Get logs by repository with pagination
     */
    public Page<LogResponse> getLogsByRepository(String repository, Pageable pageable) {
        return logRepository.findByRepositoryAndStatus(repository, null, pageable)
                .map(LogResponse::fromEntity);
    }

    /**
     * Advanced search across logs with optional filters
     */
    public Page<LogResponse> searchLogs(
            LogDocument.Platform platform,
            LogDocument.LogStatus status,
            String repository,
            LocalDateTime dateFrom,
            LocalDateTime dateTo,
            Pageable pageable
    ) {
        Query query = new Query();
        List<Criteria> criteriaList = new ArrayList<>();

        if (platform != null) {
            criteriaList.add(Criteria.where("platform").is(platform));
        }

        if (status != null) {
            criteriaList.add(Criteria.where("status").is(status));
        }

        if (repository != null && !repository.isBlank()) {
            criteriaList.add(Criteria.where("repository").regex(".*" + repository + ".*", "i"));
        }

        if (dateFrom != null || dateTo != null) {
            LocalDateTime from = dateFrom != null ? dateFrom : LocalDateTime.MIN;
            LocalDateTime to = dateTo != null ? dateTo : LocalDateTime.now();
            criteriaList.add(Criteria.where("createdAt").gte(from).lte(to));
        }

        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }

        long total = mongoTemplate.count(query, LogDocument.class);
        query.with(pageable);

        List<LogResponse> logs = mongoTemplate.find(query, LogDocument.class)
                .stream()
                .map(LogResponse::fromEntity)
                .collect(Collectors.toList());

        return new PageImpl<>(logs, pageable, total);
    }

    /**
     * Get logs by platform
     */
    public List<LogResponse> getLogsByPlatform(LogDocument.Platform platform) {
        return logRepository.findByPlatform(platform).stream()
                .map(LogResponse::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Get unprocessed logs
     */
    public List<LogDocument> getUnprocessedLogs() {
        return logRepository.findByProcessed(false);
    }

    /**
     * Mark log as processed
     */
    @Transactional
    public void markAsProcessed(String logId) {
        LogDocument log = logRepository.findByLogId(logId)
                .orElseThrow(() -> new LogNotFoundException(logId));

        log.setProcessed(true);
        log.setUpdatedAt(LocalDateTime.now());
        logRepository.save(log);

        System.out.println("Log marked as processed: {}" + logId);
//        log.info("Log marked as processed: {}", logId);
    }

    /**
     * Delete log by ID
     */
    @Transactional
    public void deleteLog(String id) {
        if (!logRepository.existsById(id)) {
            throw new LogNotFoundException(id);
        }

        logRepository.deleteById(id);
        log.info("Log deleted: {}", id);
    }

    /**
     * Get logs within date range
     */
    public List<LogResponse> getLogsInDateRange(LocalDateTime start, LocalDateTime end) {
        return logRepository.findByCreatedAtBetween(start, end).stream()
                .map(LogResponse::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Get recent logs for a repository
     */
    public List<LogResponse> getRecentLogs(String repository, LogDocument.Platform platform, int days) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        return logRepository.findRecentLogs(repository, platform, since).stream()
                .map(LogResponse::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Get statistics by platform and status
     */
    public Long getCount(LogDocument.Platform platform, LogDocument.LogStatus status) {
        return logRepository.countByPlatformAndStatus(platform, status);
    }

    /**
     * Send log to parser queue via RabbitMQ
     * Sends a properly formatted LogMessage with all required fields including rawLog
     */
    private void sendToParserQueue(LogDocument logDoc) {
        try {
            // Extract pipelineId from metadata or use logId
            String pipelineId = logDoc.getLogId();
            if (logDoc.getMetadata() != null) {
                Object runId = logDoc.getMetadata().get("runId");
                Object pipelineIdObj = logDoc.getMetadata().get("pipelineId");
                if (runId != null) {
                    pipelineId = runId.toString();
                } else if (pipelineIdObj != null) {
                    pipelineId = pipelineIdObj.toString();
                }
            }

            // Build LogMessage matching microservice1's expected format
            LogMessage message = LogMessage.builder()
                    .rawLog(logDoc.getRawLog())  // CRITICAL: rawLog is required for parsing
                    .platform(logDoc.getPlatform().name())  // "GITHUB_ACTIONS", "GITLAB_CI", "JENKINS"
                    .logId(logDoc.getLogId())
                    .projectName(logDoc.getRepository())
                    .branch(logDoc.getBranch())
                    .commitSha(logDoc.getCommit())
                    .pipelineId(pipelineId)
                    .keycloakId(null)  // Can be set if available from context
                    .build();

            // Send to exchange with routing key matching the binding pattern
            rabbitTemplate.convertAndSend(
                    "logs.exchange",
                    "logs.collected." + logDoc.getPlatform().name().toLowerCase(),
                    message
            );

            log.info("✅ Log sent to parser queue: logId={}, platform={}, routingKey=logs.collected.{}",
                    logDoc.getLogId(), logDoc.getPlatform().name(), logDoc.getPlatform().name().toLowerCase());
        } catch (Exception e) {
            log.error("❌ Failed to send log to parser queue: logId={}, error={}",
                    logDoc.getLogId(), e.getMessage(), e);

            // Don't throw exception - log is already saved
            // Consider implementing retry mechanism or dead letter queue
        }
    }


//    private void sendToParserQueue(LogDocument log) {
//        try {
//            rabbitTemplate.convertAndSend(
//                    "logs.exchange",
//                    "logs.collected." + log.getPlatform().name().toLowerCase(),
//                    log
//            );
//            System.out.println("Log sent to parser queue: {}" + log.getLogId());
////            log.info("Log sent to parser queue: {}", log.getLogId());
//        } catch (Exception e) {
//            System.out.println("Failed to send log to parser queue: {}" + log.getLogId() + ", " + e);
////            log.error("Failed to send log to parser queue: {}", log.getLogId(), e);
//            // Don't throw exception - log is already saved
//        }
//    }
}