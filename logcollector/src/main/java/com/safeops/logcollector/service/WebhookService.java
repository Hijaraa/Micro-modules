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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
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
    public void handleGitHubWebhook(String signature, String eventType, Map<String, Object> payload) {
        log.info("Received GitHub webhook: {}", eventType);

        // Validate signature
        if (!webhookValidator.validateGitHubSignature(signature, payload, appProperties.getGithub().getWebhookSecret())) {
            throw new WebhookValidationException("GitHub", "Invalid signature");
        }

        // Store webhook event
        WebhookEvent webhookEvent = storeWebhookEvent(
                LogDocument.Platform.GITHUB_ACTIONS,
                extractEventId(payload, "delivery"),
                eventType,
                payload,
                signature
        );

        // Process based on event type
        if ("workflow_run".equals(eventType)) {
            processGitHubWorkflowRun(payload, webhookEvent);
        } else if ("workflow_job".equals(eventType)) {
            processGitHubWorkflowJob(payload, webhookEvent);
        } else {
            log.info("Ignoring GitHub event type: {}", eventType);
        }
    }

    /**
     * Handle GitLab webhook
     */
    @Transactional
    public void handleGitLabWebhook(String token, String eventType, Map<String, Object> payload) {
        log.info("Received GitLab webhook: {}", eventType);

        // Validate token
        if (!webhookValidator.validateGitLabToken(token, appProperties.getGitlab().getWebhookSecret())) {
            throw new WebhookValidationException("GitLab", "Invalid token");
        }

        // Store webhook event
        WebhookEvent webhookEvent = storeWebhookEvent(
                LogDocument.Platform.GITLAB_CI,
                UUID.randomUUID().toString(),
                eventType,
                payload,
                token
        );

        // Process based on event type
        if ("Pipeline Hook".equals(eventType)) {
            processGitLabPipeline(payload, webhookEvent);
        } else if ("Job Hook".equals(eventType)) {
            processGitLabJob(payload, webhookEvent);
        } else {
            log.info("Ignoring GitLab event type: {}", eventType);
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

        WebhookEvent webhookEvent = WebhookEvent.builder()
                .eventId(eventId)
                .platform(platform)
                .eventType(eventType)
                .payload(payload)
                .signature(signature)
                .processed(false)
                .receivedAt(LocalDateTime.now())
                .retryCount(0)
                .build();

        return webhookEventRepository.save(webhookEvent);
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
        Object value = payload.get(key);
        return value != null ? value.toString() : UUID.randomUUID().toString();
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
                        case GITHUB_ACTIONS -> handleGitHubWebhook(
                                event.getSignature(),
                                event.getEventType(),
                                event.getPayload()
                        );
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
        return webhookConfigRepository.findFirstByOrderByUpdatedAtDesc()
                .orElseGet(() -> {
                    // Initialize with defaults from application properties
                    WebhookConfig config = WebhookConfig.builder()
                            .baseUrl("http://localhost:9090")
                            .githubSecret(appProperties.getGithub().getWebhookSecret())
                            .gitlabSecret(appProperties.getGitlab().getWebhookSecret())
                            .jenkinsSecret(UUID.randomUUID().toString())
                            .createdAt(LocalDateTime.now())
                            .updatedAt(LocalDateTime.now())
                            .build();
                    return webhookConfigRepository.save(config);
                });
    }

    /**
     * Update base URL
     */
    @Transactional
    public WebhookConfig updateBaseUrl(String baseUrl) {
        WebhookConfig config = webhookConfigRepository.findFirstByOrderByUpdatedAtDesc()
                .orElseGet(() -> {
                    WebhookConfig newConfig = WebhookConfig.builder()
                            .githubSecret(appProperties.getGithub().getWebhookSecret())
                            .gitlabSecret(appProperties.getGitlab().getWebhookSecret())
                            .jenkinsSecret(UUID.randomUUID().toString())
                            .createdAt(LocalDateTime.now())
                            .build();
                    return webhookConfigRepository.save(newConfig);
                });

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
        String newSecret = UUID.randomUUID().toString().replace("-", "");

        switch (platform.toLowerCase()) {
            case "github" -> {
                config.setGithubSecret(newSecret);
                // Also update in AppProperties for immediate use
                appProperties.getGithub().setWebhookSecret(newSecret);
            }
            case "gitlab" -> {
                config.setGitlabSecret(newSecret);
                appProperties.getGitlab().setWebhookSecret(newSecret);
            }
            case "jenkins" -> {
                config.setJenkinsSecret(newSecret);
            }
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
     */
    public String getSecret(String platform) {
        WebhookConfig config = getWebhookConfig();
        return switch (platform.toLowerCase()) {
            case "github" -> config.getGithubSecret();
            case "gitlab" -> config.getGitlabSecret();
            case "jenkins" -> config.getJenkinsSecret();
            default -> null;
        };
    }
}