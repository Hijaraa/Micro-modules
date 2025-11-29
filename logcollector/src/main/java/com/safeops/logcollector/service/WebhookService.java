package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.WebhookValidationException;
import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.model.WebhookConfig;
import com.safeops.logcollector.model.WebhookEvent;
import com.safeops.logcollector.respository.WebhookConfigRepository;
import com.safeops.logcollector.respository.WebhookEventRepository;
import com.safeops.logcollector.util.WebhookValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Service for handling webhook events from CI/CD platforms
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WebhookService {

    private final WebhookEventRepository webhookEventRepository;
    private final WebhookConfigRepository webhookConfigRepository;
    private final WebhookValidator webhookValidator;
    private final AppProperties appProperties;
    private final RabbitTemplate rabbitTemplate;

    private final GitHubCollectorService gitHubCollectorService;
    private final GitLabCollectorService gitLabCollectorService;
    private final JenkinsCollectorService jenkinsCollectorService;

    /**
     * Handle GitHub webhook
     */
    @Transactional
    public void handleGitHubWebhook(String signature, String eventType, Map<String, Object> payload, String rawBody) {
        log.info("Received GitHub webhook: {}", eventType);

        // Extract event ID from payload (stored by controller from X-GitHub-Delivery header)
        String eventId = extractEventId(payload, "delivery");
        
        // Store webhook event first (even if validation fails, so we can see it in UI)
        WebhookEvent webhookEvent = storeWebhookEvent(
                LogDocument.Platform.GITHUB_ACTIONS,
                eventId,
                eventType,
                payload,
                signature
        );

        // Validate signature (but don't throw - mark as failed instead)
        // Get secret from database (synchronized with UI)
        String secret = getSecret("github");
        boolean isValid = webhookValidator.validateGitHubSignature(signature, rawBody, secret);
        
        if (!isValid) {
            log.warn("GitHub webhook signature validation failed for event: {}", eventId);
            markWebhookAsFailed(webhookEvent, "Invalid signature");
            // Don't throw - allow webhook to be stored for debugging
            return;
        }

        // Mark as processed if validation passed
        markWebhookAsProcessed(webhookEvent);

        // Process based on event type
        if ("workflow_run".equals(eventType)) {
            processGitHubWorkflowRun(payload, webhookEvent);
        } else if ("workflow_job".equals(eventType)) {
            processGitHubWorkflowJob(payload, webhookEvent);
        } else {
            log.info("Ignoring GitHub event type: {}", eventType);
            markWebhookAsProcessed(webhookEvent);
        }
    }

    /**
     * Handle GitLab webhook
     */
    @Transactional
    public void handleGitLabWebhook(String token, String eventType, Map<String, Object> payload) {
        log.info("Received GitLab webhook: {}", eventType);

        // Extract event ID from payload or generate one
        String eventId = extractEventId(payload, "object_attributes");
        if (eventId == null || eventId.isEmpty()) {
            eventId = UUID.randomUUID().toString();
        }
        
        // Store webhook event first (even if validation fails, so we can see it in UI)
        WebhookEvent webhookEvent = storeWebhookEvent(
                LogDocument.Platform.GITLAB_CI,
                eventId,
                eventType,
                payload,
                token
        );

        // Validate token (but don't throw - mark as failed instead)
        // Get secret from database (synchronized with UI)
        String secret = getSecret("gitlab");
        log.debug("Validating GitLab webhook token. Secret configured: {}", secret != null && !secret.isEmpty());
        boolean isValid = webhookValidator.validateGitLabToken(token, secret);
        
        if (!isValid) {
            log.warn("GitLab webhook token validation failed for event: {}. Token received: {}, Secret configured: {}", 
                    eventId, token != null ? "***" : "null", secret != null && !secret.isEmpty());
            markWebhookAsFailed(webhookEvent, "Invalid token - token does not match configured secret");
            // Don't throw - allow webhook to be stored for debugging
            return;
        }
        
        log.debug("GitLab webhook token validation successful for event: {}", eventId);

        // Mark as processed if validation passed
        markWebhookAsProcessed(webhookEvent);

        // Process based on event type
        if ("Pipeline Hook".equals(eventType)) {
            processGitLabPipeline(payload, webhookEvent);
        } else if ("Job Hook".equals(eventType)) {
            processGitLabJob(payload, webhookEvent);
        } else {
            log.info("Ignoring GitLab event type: {}", eventType);
            markWebhookAsProcessed(webhookEvent);
        }
    }

    /**
     * Handle Jenkins webhook
     */
    @Transactional
    public void handleJenkinsWebhook(Map<String, Object> payload) {
        log.info("Received Jenkins webhook");

        // Store webhook event
        WebhookEvent webhookEvent = storeWebhookEvent(
                LogDocument.Platform.JENKINS,
                UUID.randomUUID().toString(),
                "build",
                payload,
                null
        );

        // Process Jenkins build
        processJenkinsBuild(payload, webhookEvent);
    }

    /**
     * Process GitHub workflow_run event
     */
    private void processGitHubWorkflowRun(Map<String, Object> payload, WebhookEvent webhookEvent) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> workflowRun = (Map<String, Object>) payload.get("workflow_run");

            @SuppressWarnings("unchecked")
            Map<String, Object> repository = (Map<String, Object>) payload.get("repository");

            String status = (String) workflowRun.get("status");

            // Only process completed workflow runs
            if ("completed".equals(status)) {
                String fullName = (String) repository.get("full_name");
                String[] parts = fullName.split("/");
                String owner = parts[0];
                String repo = parts[1];
                Long runId = ((Number) workflowRun.get("id")).longValue();

                // Collect logs asynchronously
                sendToWebhookQueue(LogDocument.Platform.GITHUB_ACTIONS, owner, repo, runId.toString());

                markWebhookAsProcessed(webhookEvent);
            }

        } catch (Exception e) {
            log.error("Failed to process GitHub workflow_run webhook", e);
            markWebhookAsFailed(webhookEvent, e.getMessage());
        }
    }

    /**
     * Process GitHub workflow_job event
     */
    private void processGitHubWorkflowJob(Map<String, Object> payload, WebhookEvent webhookEvent) {
        log.info("Processing GitHub workflow_job event (not collecting individual job logs)");
        markWebhookAsProcessed(webhookEvent);
    }

    /**
     * Process GitLab pipeline event
     */
    private void processGitLabPipeline(Map<String, Object> payload, WebhookEvent webhookEvent) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> objectAttributes = (Map<String, Object>) payload.get("object_attributes");

            @SuppressWarnings("unchecked")
            Map<String, Object> project = (Map<String, Object>) payload.get("project");

            String status = (String) objectAttributes.get("status");

            // Only process completed pipelines
            if ("success".equals(status) || "failed".equals(status)) {
                Long projectId = ((Number) project.get("id")).longValue();
                Long pipelineId = ((Number) objectAttributes.get("id")).longValue();

                // Collect logs asynchronously
                sendToWebhookQueue(LogDocument.Platform.GITLAB_CI,
                        projectId.toString(),
                        pipelineId.toString(),
                        null);

                markWebhookAsProcessed(webhookEvent);
            }

        } catch (Exception e) {
            log.error("Failed to process GitLab pipeline webhook", e);
            markWebhookAsFailed(webhookEvent, e.getMessage());
        }
    }

    /**
     * Process GitLab job event
     */
    private void processGitLabJob(Map<String, Object> payload, WebhookEvent webhookEvent) {
        log.info("Processing GitLab job event (not collecting individual job logs)");
        markWebhookAsProcessed(webhookEvent);
    }

    /**
     * Process Jenkins build event
     */
    private void processJenkinsBuild(Map<String, Object> payload, WebhookEvent webhookEvent) {
        try {
            String jobName = (String) payload.get("name");
            Integer buildNumber = ((Number) payload.get("build")).intValue();
            String status = (String) payload.get("status");

            // Only process completed builds
            if ("SUCCESS".equals(status) || "FAILURE".equals(status) || "ABORTED".equals(status)) {
                // Collect logs asynchronously
                sendToWebhookQueue(LogDocument.Platform.JENKINS,
                        jobName,
                        buildNumber.toString(),
                        null);

                markWebhookAsProcessed(webhookEvent);
            }

        } catch (Exception e) {
            log.error("Failed to process Jenkins build webhook", e);
            markWebhookAsFailed(webhookEvent, e.getMessage());
        }
    }

    /**
     * Store webhook event in database
     */
    private WebhookEvent storeWebhookEvent(
            LogDocument.Platform platform,
            String eventId,
            String eventType,
            Map<String, Object> payload,
            String signature) {

        // Extract repository information from payload
        String repository = extractRepository(platform, payload);

        WebhookEvent webhookEvent = WebhookEvent.builder()
                .eventId(eventId)
                .platform(platform)
                .eventType(eventType)
                .repository(repository)
                .payload(payload)
                .signature(signature)
                .processed(false)
                .receivedAt(LocalDateTime.now())
                .retryCount(0)
                .build();

        return webhookEventRepository.save(webhookEvent);
    }

    /**
     * Extract repository information from payload based on platform
     */
    private String extractRepository(LogDocument.Platform platform, Map<String, Object> payload) {
        if (payload == null) {
            return null;
        }

        try {
            switch (platform) {
                case GITHUB_ACTIONS -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> repository = (Map<String, Object>) payload.get("repository");
                    if (repository != null) {
                        return (String) repository.get("full_name");
                    }
                }
                case GITLAB_CI -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> project = (Map<String, Object>) payload.get("project");
                    if (project != null) {
                        return (String) project.get("path_with_namespace");
                    }
                }
                case JENKINS -> {
                    // Jenkins doesn't have repository concept in webhook, use job name
                    return (String) payload.get("name");
                }
            }
        } catch (Exception e) {
            log.warn("Failed to extract repository from payload", e);
        }

        return null;
    }

    /**
     * Mark webhook as processed
     */
    private void markWebhookAsProcessed(WebhookEvent webhookEvent) {
        webhookEvent.setProcessed(true);
        webhookEvent.setProcessedAt(LocalDateTime.now());
        webhookEventRepository.save(webhookEvent);
    }

    /**
     * Mark webhook as failed
     */
    private void markWebhookAsFailed(WebhookEvent webhookEvent, String errorMessage) {
        webhookEvent.setProcessed(false);
        webhookEvent.setErrorMessage(errorMessage);
        webhookEvent.setRetryCount(webhookEvent.getRetryCount() + 1);
        webhookEventRepository.save(webhookEvent);
    }

    /**
     * Send to webhook processing queue
     */
    private void sendToWebhookQueue(LogDocument.Platform platform, String param1, String param2, String param3) {
        Map<String, Object> message = Map.of(
                "platform", platform.name(),
                "param1", param1,
                "param2", param2,
                "param3", param3 != null ? param3 : ""
        );

        rabbitTemplate.convertAndSend(
                "webhooks.exchange",
                "webhook." + platform.name().toLowerCase(),
                message
        );

        log.info("Sent webhook to processing queue: {}", platform);
    }

    /**
     * Extract event ID from payload
     */
    private String extractEventId(Map<String, Object> payload, String key) {
        if (payload == null) {
            return UUID.randomUUID().toString();
        }
        
        // Check if delivery object exists (GitHub)
        @SuppressWarnings("unchecked")
        Map<String, Object> delivery = (Map<String, Object>) payload.get(key);
        if (delivery != null) {
            Object id = delivery.get("id");
            if (id != null) {
                return id.toString();
            }
        }
        
        // For GitLab: check object_attributes.id (pipeline/job ID)
        if ("object_attributes".equals(key)) {
            @SuppressWarnings("unchecked")
            Map<String, Object> objectAttributes = (Map<String, Object>) payload.get("object_attributes");
            if (objectAttributes != null) {
                Object id = objectAttributes.get("id");
                if (id != null) {
                    return id.toString();
                }
            }
        }
        
        // Fallback: try direct key access
        Object value = payload.get(key);
        if (value != null) {
            return value.toString();
        }
        
        return UUID.randomUUID().toString();
    }

    /**
     * Get unprocessed webhooks
     */
    public java.util.List<WebhookEvent> getUnprocessedWebhooks() {
        return webhookEventRepository.findByProcessed(false);
    }

    /**
     * Retry failed webhooks
     */
    @Transactional
    public void retryFailedWebhooks(int maxRetries) {
        java.util.List<WebhookEvent> failed = webhookEventRepository.findByProcessed(false);

        for (WebhookEvent event : failed) {
            if (event.getRetryCount() < maxRetries) {
                try {
                    log.info("Retrying webhook: {} (attempt {})", event.getEventId(), event.getRetryCount() + 1);

                    // Retry based on platform
                    switch (event.getPlatform()) {
                        case GITHUB_ACTIONS -> {
                            // Reconstruct raw body from payload for validation
                            String rawBody = new com.fasterxml.jackson.databind.ObjectMapper()
                                    .writeValueAsString(event.getPayload());
                            handleGitHubWebhook(
                                    event.getSignature(),
                                    event.getEventType(),
                                    event.getPayload(),
                                    rawBody
                            );
                        }
                        case GITLAB_CI -> handleGitLabWebhook(
                                event.getSignature(),
                                event.getEventType(),
                                event.getPayload()
                        );
                        case JENKINS -> handleJenkinsWebhook(event.getPayload());
                    }

                } catch (Exception e) {
                    log.error("Retry failed for webhook: {}", event.getEventId(), e);
                    markWebhookAsFailed(event, e.getMessage());
                }
            } else {
                log.warn("Max retries exceeded for webhook: {}", event.getEventId());
            }
        }
    }

    /**
     * Get webhook configuration
     */
    public WebhookConfig getWebhookConfig() {
        WebhookConfig config = webhookConfigRepository.findFirstByOrderByUpdatedAtDesc()
                .orElseGet(() -> {
                    // Initialize with default secrets
                    WebhookConfig newConfig = WebhookConfig.builder()
                            .baseUrl("http://localhost:9090")
                            .githubSecret(generateDefaultSecret())
                            .gitlabSecret(generateDefaultSecret())
                            .jenkinsSecret(generateDefaultSecret())
                            .createdAt(LocalDateTime.now())
                            .updatedAt(LocalDateTime.now())
                            .build();
                    return webhookConfigRepository.save(newConfig);
                });
        
        // Ensure all secrets are set (migrate from old config if needed)
        boolean needsUpdate = false;
        if (config.getGithubSecret() == null || config.getGithubSecret().isEmpty()) {
            config.setGithubSecret(generateDefaultSecret());
            needsUpdate = true;
        }
        if (config.getGitlabSecret() == null || config.getGitlabSecret().isEmpty()) {
            config.setGitlabSecret(generateDefaultSecret());
            needsUpdate = true;
        }
        if (config.getJenkinsSecret() == null || config.getJenkinsSecret().isEmpty()) {
            config.setJenkinsSecret(generateDefaultSecret());
            needsUpdate = true;
        }
        
        if (needsUpdate) {
            config.setUpdatedAt(LocalDateTime.now());
            config = webhookConfigRepository.save(config);
        }
        
        return config;
    }
    
    /**
     * Generate a secure random secret
     */
    private String generateDefaultSecret() {
        return UUID.randomUUID().toString().replace("-", "") + 
               UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    /**
     * Update base URL
     */
    @Transactional
    public WebhookConfig updateBaseUrl(String baseUrl) {
        WebhookConfig config = getWebhookConfig();
        config.setBaseUrl(baseUrl);
        config.setUpdatedAt(LocalDateTime.now());
        return webhookConfigRepository.save(config);
    }

    /**
     * Regenerate secret for a platform
     */
    @Transactional
    public WebhookConfig regenerateSecret(String platform) {
        WebhookConfig config = getWebhookConfig();
        String newSecret = generateDefaultSecret();

        switch (platform.toLowerCase()) {
            case "github" -> config.setGithubSecret(newSecret);
            case "gitlab" -> config.setGitlabSecret(newSecret);
            case "jenkins" -> config.setJenkinsSecret(newSecret);
        }

        config.setUpdatedAt(LocalDateTime.now());
        return webhookConfigRepository.save(config);
    }
    
    /**
     * Update secret for a platform (set custom value)
     */
    @Transactional
    public WebhookConfig updateSecret(String platform, String secret) {
        if (secret == null || secret.trim().isEmpty()) {
            throw new IllegalArgumentException("Secret cannot be null or empty");
        }
        
        WebhookConfig config = getWebhookConfig();

        switch (platform.toLowerCase()) {
            case "github" -> config.setGithubSecret(secret.trim());
            case "gitlab" -> config.setGitlabSecret(secret.trim());
            case "jenkins" -> config.setJenkinsSecret(secret.trim());
            default -> throw new IllegalArgumentException("Invalid platform: " + platform);
        }

        config.setUpdatedAt(LocalDateTime.now());
        return webhookConfigRepository.save(config);
    }

    /**
     * Get base URL
     */
    public String getBaseUrl() {
        return getWebhookConfig().getBaseUrl();
    }

    /**
     * Get secret for platform
     * Returns secret from database, or generates default if not set
     */
    public String getSecret(String platform) {
        WebhookConfig config = getWebhookConfig();
        String secret = switch (platform.toLowerCase()) {
            case "github" -> config.getGithubSecret();
            case "gitlab" -> config.getGitlabSecret();
            case "jenkins" -> config.getJenkinsSecret();
            default -> null;
        };
        
        // If secret is null or empty, generate a default one
        if (secret == null || secret.isEmpty()) {
            log.warn("Secret for platform {} is not configured. Generating default secret.", platform);
            secret = generateDefaultSecret();
            // Update config with the new secret
            switch (platform.toLowerCase()) {
                case "github" -> config.setGithubSecret(secret);
                case "gitlab" -> config.setGitlabSecret(secret);
                case "jenkins" -> config.setJenkinsSecret(secret);
            }
            config.setUpdatedAt(LocalDateTime.now());
            webhookConfigRepository.save(config);
            log.info("Generated and saved default secret for platform: {}", platform);
        } else {
            log.debug("Retrieved secret for platform {} from database (length: {})", platform, secret.length());
        }
        
        return secret;
    }

    /**
     * List webhook events with pagination and filters
     */
    public Page<WebhookEvent> listWebhookEvents(
            LogDocument.Platform platform,
            Boolean processed,
            Pageable pageable) {

        if (platform != null && processed != null) {
            return webhookEventRepository.findByPlatformAndProcessed(platform, processed, pageable);
        } else if (platform != null) {
            return webhookEventRepository.findByPlatform(platform, pageable);
        } else if (processed != null) {
            return webhookEventRepository.findByProcessed(processed, pageable);
        } else {
            return webhookEventRepository.findAll(pageable);
        }
    }

    /**
     * Get webhook event by ID
     */
    public WebhookEvent getWebhookEventById(String id) {
        return webhookEventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Webhook event not found: " + id));
    }
}