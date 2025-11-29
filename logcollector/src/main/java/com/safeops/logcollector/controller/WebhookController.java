package com.safeops.logcollector.controller;

import com.safeops.logcollector.dto.response.ApiResponse;
import com.safeops.logcollector.dto.response.LogResponse;
import com.safeops.logcollector.dto.response.WebhookEventResponse;
import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.service.GitHubCollectorService;
import com.safeops.logcollector.service.GitLabCollectorService;
import com.safeops.logcollector.service.JenkinsCollectorService;
import com.safeops.logcollector.service.WebhookService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST Controller for receiving webhooks from CI/CD platforms
 */
@Slf4j
@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
@Tag(name = "Webhooks", description = "API for receiving and managing webhook events from CI/CD platforms")
public class WebhookController {

    private final WebhookService webhookService;
    private final GitHubCollectorService gitHubCollectorService;
    private final GitLabCollectorService gitLabCollectorService;
    private final JenkinsCollectorService jenkinsCollectorService;

    /**
     * Receive GitHub webhook
     */
//    @PostMapping("/github")
//    public ResponseEntity<ApiResponse<String>> handleGitHubWebhook(
//            @RequestHeader("X-Hub-Signature-256") String signature,
//            @RequestHeader("X-GitHub-Event") String eventType,
//            @RequestBody Map<String, Object> payload) {
//
//        log.info("Received GitHub webhook: {} - Event ID: {}",
//                eventType,
//                payload.get("delivery"));
//
//        webhookService.handleGitHubWebhook(signature, eventType, payload);
//
//        return ResponseEntity.ok(ApiResponse.success(
//                "GitHub webhook received successfully",
//                "Webhook processing initiated"));
//    }

    /**
     * Receive GitHub webhook
     */
    @PostMapping("/github")
    public ResponseEntity<ApiResponse<String>> handleGitHubWebhook(
            @RequestHeader("X-Hub-Signature-256") String signature,
            @RequestHeader("X-GitHub-Event") String eventType,
            @RequestHeader(value = "X-GitHub-Delivery", required = false) String eventId,
            @RequestBody byte[] rawBodyBytes) {

        log.info("Received GitHub webhook: {} - Event ID: {}", eventType, eventId);

        // Convert bytes to string using UTF-8 (preserves exact body)
        String rawBody = new String(rawBodyBytes, java.nio.charset.StandardCharsets.UTF_8);

        // Parse JSON payload
        Map<String, Object> payload;
        try {
            payload = new com.fasterxml.jackson.databind.ObjectMapper().readValue(rawBody, Map.class);
        } catch (Exception e) {
            log.error("Failed to parse webhook payload", e);
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Invalid JSON payload", "INVALID_PAYLOAD"));
        }

        // Use eventId from header if available, otherwise extract from payload
        String deliveryId = eventId;
        if (deliveryId == null || deliveryId.isEmpty()) {
            @SuppressWarnings("unchecked")
            Map<String, Object> delivery = (Map<String, Object>) payload.get("delivery");
            if (delivery != null) {
                deliveryId = (String) delivery.get("id");
            }
        }

        // Store eventId in payload for service to use
        if (deliveryId != null && !deliveryId.isEmpty()) {
            payload.put("delivery", Map.of("id", deliveryId));
        }

        // Pass raw body for signature validation
        webhookService.handleGitHubWebhook(signature, eventType, payload, rawBody);

        return ResponseEntity.ok(ApiResponse.success(
                "GitHub webhook received successfully",
                "Webhook processing initiated"));
    }


    /**
     * Receive GitLab webhook
     */
    @PostMapping("/gitlab")
    public ResponseEntity<ApiResponse<String>> handleGitLabWebhook(
            @RequestHeader("X-Gitlab-Token") String token,
            @RequestHeader("X-Gitlab-Event") String eventType,
            @RequestBody Map<String, Object> payload) {

        log.info("Received GitLab webhook: {} - Token present: {}", eventType, token != null && !token.isEmpty());
        log.debug("GitLab webhook payload keys: {}", payload != null ? payload.keySet() : "null");

        try {
            webhookService.handleGitLabWebhook(token, eventType, payload);
            log.info("GitLab webhook processed successfully: {}", eventType);
        } catch (Exception e) {
            log.error("Error processing GitLab webhook: {}", e.getMessage(), e);
            // Still return 200 to prevent GitLab from retrying
            // The webhook event should have been stored even if processing failed
            return ResponseEntity.ok(ApiResponse.success(
                    "GitLab webhook received (processing may have failed)",
                    "Webhook stored for review"));
        }

        return ResponseEntity.ok(ApiResponse.success(
                "GitLab webhook received successfully",
                "Webhook processing initiated"));
    }

    /**
     * Receive Jenkins webhook
     */
    @PostMapping("/jenkins")
    public ResponseEntity<ApiResponse<String>> handleJenkinsWebhook(
            @RequestBody Map<String, Object> payload) {

        log.info("Received Jenkins webhook for job: {}", payload.get("name"));

        webhookService.handleJenkinsWebhook(payload);

        return ResponseEntity.ok(ApiResponse.success(
                "Jenkins webhook received successfully",
                "Webhook processing initiated"));
    }

    /**
     * Health check endpoint for webhooks
     */
    @GetMapping("/health")
    public ResponseEntity<ApiResponse<String>> healthCheck() {
        return ResponseEntity.ok(ApiResponse.success(
                "Webhook endpoint is healthy",
                "OK"));
    }

    /**
     * Retry failed webhooks
     */
    @PostMapping("/retry")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<String>> retryFailedWebhooks(
            @RequestParam(defaultValue = "3") int maxRetries) {

        log.info("Retrying failed webhooks with max retries: {}", maxRetries);

        webhookService.retryFailedWebhooks(maxRetries);

        return ResponseEntity.ok(ApiResponse.success(
                "Failed webhooks retry initiated",
                "Retry process started"));
    }

    // ========== WEBHOOK EVENT MANAGEMENT ENDPOINTS ==========

    /**
     * List all webhook events with pagination
     */
    @GetMapping("/events")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<Map<String, Object>>> listWebhookEvents(
            @RequestParam(required = false) LogDocument.Platform platform,
            @RequestParam(required = false) Boolean processed,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "receivedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") Sort.Direction direction) {

        log.info("Listing webhook events - platform: {}, processed: {}", platform, processed);

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));
        Page<com.safeops.logcollector.model.WebhookEvent> events = webhookService.listWebhookEvents(
                platform, processed, pageable);

        List<WebhookEventResponse> responses = events.getContent().stream()
                .map(WebhookEventResponse::fromEntity)
                .toList();

        Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("items", responses);
        payload.put("total", events.getTotalElements());
        payload.put("page", events.getNumber());
        payload.put("size", events.getSize());
        payload.put("hasNext", events.hasNext());
        payload.put("hasPrevious", events.hasPrevious());

        return ResponseEntity.ok(ApiResponse.success("Webhook events retrieved successfully", payload));
    }

    /**
     * Get webhook event by ID
     */
    @GetMapping("/events/{id}")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<WebhookEventResponse>> getWebhookEventById(@PathVariable String id) {
        log.info("Fetching webhook event by ID: {}", id);

        com.safeops.logcollector.model.WebhookEvent event = webhookService.getWebhookEventById(id);
        WebhookEventResponse response = WebhookEventResponse.fromEntity(event);

        return ResponseEntity.ok(ApiResponse.success("Webhook event retrieved successfully", response));
    }

    /**
     * Get webhook event metadata (extracted information)
     */
    @GetMapping("/events/{id}/metadata")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getWebhookEventMetadata(@PathVariable String id) {
        log.info("Fetching webhook event metadata for ID: {}", id);

        com.safeops.logcollector.model.WebhookEvent event = webhookService.getWebhookEventById(id);
        WebhookEventResponse response = WebhookEventResponse.fromEntity(event);

        Map<String, Object> metadata = new java.util.HashMap<>();
        metadata.put("id", response.getId());
        metadata.put("eventId", response.getEventId());
        metadata.put("platform", response.getPlatform());
        metadata.put("eventType", response.getEventType());
        metadata.put("repository", response.getRepository());
        metadata.put("metadata", response.getMetadata());
        metadata.put("runId", response.getRunId());
        metadata.put("owner", response.getOwner());
        metadata.put("repo", response.getRepo());
        metadata.put("pipelineId", response.getPipelineId());
        metadata.put("projectId", response.getProjectId());
        metadata.put("jobName", response.getJobName());
        metadata.put("buildNumber", response.getBuildNumber());
        metadata.put("status", response.getStatus());
        metadata.put("workflowName", response.getWorkflowName());
        metadata.put("processed", response.getProcessed());
        metadata.put("receivedAt", response.getReceivedAt());

        return ResponseEntity.ok(ApiResponse.success("Webhook event metadata retrieved successfully", metadata));
    }

    /**
     * Manually trigger log collection from a webhook event
     */
    @PostMapping("/events/{id}/collect")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<LogResponse>> collectLogsFromWebhook(@PathVariable String id) {
        log.info("Manually triggering log collection for webhook event: {}", id);

        com.safeops.logcollector.model.WebhookEvent event = webhookService.getWebhookEventById(id);
        WebhookEventResponse webhookResponse = WebhookEventResponse.fromEntity(event);

        LogResponse logResponse;

        try {
            switch (webhookResponse.getPlatform()) {
                case GITHUB_ACTIONS -> {
                    if (webhookResponse.getOwner() == null || webhookResponse.getRepo() == null 
                            || webhookResponse.getRunId() == null) {
                        return ResponseEntity.badRequest()
                                .body(ApiResponse.error(
                                        "Missing required GitHub metadata (owner, repo, runId)",
                                        "INVALID_METADATA"));
                    }
                    Long runId = Long.parseLong(webhookResponse.getRunId());
                    com.safeops.logcollector.model.LogDocument log = gitHubCollectorService
                            .collectWorkflowRunLogs(webhookResponse.getOwner(), webhookResponse.getRepo(), runId);
                    logResponse = LogResponse.fromEntity(log);
                }
                case GITLAB_CI -> {
                    if (webhookResponse.getProjectId() == null || webhookResponse.getPipelineId() == null) {
                        return ResponseEntity.badRequest()
                                .body(ApiResponse.error(
                                        "Missing required GitLab metadata (projectId, pipelineId)",
                                        "INVALID_METADATA"));
                    }
                    com.safeops.logcollector.model.LogDocument log = gitLabCollectorService
                            .collectPipelineLogs(webhookResponse.getProjectId(), webhookResponse.getPipelineId());
                    logResponse = LogResponse.fromEntity(log);
                }
                case JENKINS -> {
                    if (webhookResponse.getJobName() == null || webhookResponse.getBuildNumber() == null) {
                        return ResponseEntity.badRequest()
                                .body(ApiResponse.error(
                                        "Missing required Jenkins metadata (jobName, buildNumber)",
                                        "INVALID_METADATA"));
                    }
                    com.safeops.logcollector.model.LogDocument log = jenkinsCollectorService
                            .collectBuildLogs(webhookResponse.getJobName(), webhookResponse.getBuildNumber());
                    logResponse = LogResponse.fromEntity(log);
                }
                default -> {
                    return ResponseEntity.badRequest()
                            .body(ApiResponse.error("Unsupported platform", "UNSUPPORTED_PLATFORM"));
                }
            }

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(ApiResponse.success("Logs collected successfully from webhook event", logResponse));

        } catch (Exception e) {
            log.error("Failed to collect logs from webhook event: {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to collect logs: " + e.getMessage(), "COLLECTION_FAILED"));
        }
    }

    /**
     * Get webhook events grouped by platform, then by trigger
     * Structure: Platform -> Trigger Groups -> Events
     */
    @GetMapping("/events/by-platform")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<List<com.safeops.logcollector.dto.response.PlatformWebhookGroupsResponse>>> getWebhookEventsByPlatform(
            @RequestParam(required = false) LogDocument.Platform platform) {
        
        log.info("Fetching webhook events grouped by platform - platform: {}", platform);
        
        List<com.safeops.logcollector.dto.response.PlatformWebhookGroupsResponse> result = 
                webhookService.getWebhookEventsByPlatform(platform);
        
        return ResponseEntity.ok(ApiResponse.success("Webhook events grouped by platform retrieved successfully", result));
    }

    /**
     * Get grouped webhook events (by pipeline/run/build)
     */
    @GetMapping("/events/groups")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<List<com.safeops.logcollector.dto.response.WebhookEventGroupResponse>>> getGroupedWebhookEvents(
            @RequestParam(required = false) LogDocument.Platform platform) {
        
        log.info("Fetching grouped webhook events - platform: {}", platform);
        
        List<com.safeops.logcollector.dto.response.WebhookEventGroupResponse> groups = 
                webhookService.getGroupedWebhookEvents(platform);
        
        return ResponseEntity.ok(ApiResponse.success("Grouped webhook events retrieved successfully", groups));
    }

    /**
     * Get events for a specific group
     */
    @GetMapping("/events/groups/{groupId}")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<List<WebhookEventResponse>>> getEventsForGroup(
            @PathVariable String groupId,
            @RequestParam(required = false) LogDocument.Platform platform) {
        
        log.info("Fetching events for group: {} - platform: {}", groupId, platform);
        
        List<WebhookEventResponse> events = webhookService.getEventsForGroup(platform, groupId);
        
        return ResponseEntity.ok(ApiResponse.success("Group events retrieved successfully", events));
    }

    /**
     * Delete all events in a group
     */
    @DeleteMapping("/events/groups/{groupId}")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<Void>> deleteGroup(
            @PathVariable String groupId,
            @RequestParam(required = false) LogDocument.Platform platform) {
        
        log.info("Deleting group: {} - platform: {}", groupId, platform);
        
        webhookService.deleteGroup(platform, groupId);
        
        return ResponseEntity.ok(ApiResponse.success("Group deleted successfully", null));
    }

    /**
     * Delete a single webhook event
     */
    @DeleteMapping("/events/{id}")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<Void>> deleteWebhookEvent(@PathVariable String id) {
        
        log.info("Deleting webhook event: {}", id);
        
        webhookService.deleteWebhookEvent(id);
        
        return ResponseEntity.ok(ApiResponse.success("Webhook event deleted successfully", null));
    }

    /**
     * Delete all webhook events
     */
    @DeleteMapping("/events/all")
    @SecurityRequirement(name = "Bearer Authentication")
    public ResponseEntity<ApiResponse<Void>> deleteAllWebhookEvents(
            @RequestParam(required = false) LogDocument.Platform platform) {
        
        log.info("Deleting all webhook events - platform: {}", platform);
        
        webhookService.deleteAllWebhookEvents(platform);
        
        return ResponseEntity.ok(ApiResponse.success("All webhook events deleted successfully", null));
    }
}
