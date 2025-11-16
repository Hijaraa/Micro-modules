package com.safeops.logcollector.controller;

import com.safeops.logcollector.dto.response.ApiResponse;
import com.safeops.logcollector.service.WebhookService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * REST Controller for receiving webhooks from CI/CD platforms
 */
@Slf4j
@RestController
@RequestMapping("/webhooks")
@RequiredArgsConstructor
public class WebhookController {

    private final WebhookService webhookService;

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

    @PostMapping("/github")
    public ResponseEntity<ApiResponse<String>> handleGitHubWebhook(
            @RequestHeader("X-Hub-Signature-256") String signature,
            @RequestHeader("X-GitHub-Event") String eventType,
            @RequestHeader(value = "X-GitHub-Delivery", required = false) String eventId,
            @RequestBody Map<String, Object> payload) {

        log.info("Received GitHub webhook: {} - Event ID: {}", eventType, eventId);

        webhookService.handleGitHubWebhook(signature, eventType, payload);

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

        log.info("Received GitLab webhook: {}", eventType);

        webhookService.handleGitLabWebhook(token, eventType, payload);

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
    public ResponseEntity<ApiResponse<String>> retryFailedWebhooks(
            @RequestParam(defaultValue = "3") int maxRetries) {

        log.info("Retrying failed webhooks with max retries: {}", maxRetries);

        webhookService.retryFailedWebhooks(maxRetries);

        return ResponseEntity.ok(ApiResponse.success(
                "Failed webhooks retry initiated",
                "Retry process started"));
    }
}
