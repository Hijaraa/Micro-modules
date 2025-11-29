package com.safeops.logcollector.controller;

import com.safeops.logcollector.dto.response.ApiResponse;
import com.safeops.logcollector.model.WebhookConfig;
import com.safeops.logcollector.service.WebhookService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for webhook configuration management
 */
@Slf4j
@RestController
@RequestMapping("/api/webhooks/config")
@RequiredArgsConstructor
@SecurityRequirement(name = "Bearer Authentication")
public class WebhookConfigController {

    private final WebhookService webhookService;

    /**
     * Get webhook configuration - DEVELOPER and ADMIN can view
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WebhookConfig>> getWebhookConfig() {
        WebhookConfig config = webhookService.getWebhookConfig();
        return ResponseEntity.ok(ApiResponse.success("Webhook configuration retrieved", config));
    }

    /**
     * Update base URL (ngrok URL) - ADMIN only
     */
    @PutMapping("/base-url")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> updateBaseUrl(@RequestBody Map<String, String> request) {
        String baseUrl = request.get("baseUrl");
        if (baseUrl == null || baseUrl.trim().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Base URL is required", "INVALID_INPUT"));
        }

        WebhookConfig config = webhookService.updateBaseUrl(baseUrl.trim());
        log.info("Base URL updated to: {}", config.getBaseUrl());
        
        return ResponseEntity.ok(ApiResponse.success("Base URL updated successfully", config.getBaseUrl()));
    }

    /**
     * Regenerate webhook secret - ADMIN only
     */
    @PostMapping("/regenerate-secret/{platform}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> regenerateSecret(@PathVariable String platform) {
        if (!isValidPlatform(platform)) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Invalid platform. Must be: github, gitlab, or jenkins", "INVALID_PLATFORM"));
        }

        WebhookConfig config = webhookService.regenerateSecret(platform);
        String secret = webhookService.getSecret(platform);
        
        log.info("Secret regenerated for platform: {}", platform);
        
        return ResponseEntity.ok(ApiResponse.success(
                "Secret regenerated for " + platform,
                secret
        ));
    }

    /**
     * Update webhook secret (set custom value) - ADMIN only
     */
    @PutMapping("/secret/{platform}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> updateSecret(
            @PathVariable String platform,
            @RequestBody Map<String, String> request) {
        if (!isValidPlatform(platform)) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Invalid platform. Must be: github, gitlab, or jenkins", "INVALID_PLATFORM"));
        }

        String secret = request.get("secret");
        if (secret == null || secret.trim().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Secret is required", "INVALID_INPUT"));
        }

        WebhookConfig config = webhookService.updateSecret(platform, secret);
        String updatedSecret = webhookService.getSecret(platform);
        
        log.info("Secret updated for platform: {}", platform);
        
        return ResponseEntity.ok(ApiResponse.success(
                "Secret updated for " + platform,
                updatedSecret
        ));
    }

    /**
     * Get full webhook URLs - DEVELOPER and ADMIN can view
     */
    @GetMapping("/urls")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> getWebhookUrls() {
        String baseUrl = webhookService.getBaseUrl();
        
        Map<String, String> urls = new HashMap<>();
        urls.put("github", baseUrl + "/api/webhooks/github");
        urls.put("gitlab", baseUrl + "/api/webhooks/gitlab");
        urls.put("jenkins", baseUrl + "/api/webhooks/jenkins");
        
        return ResponseEntity.ok(ApiResponse.success("Webhook URLs retrieved", urls));
    }

    private boolean isValidPlatform(String platform) {
        return platform != null && 
               (platform.equalsIgnoreCase("github") || 
                platform.equalsIgnoreCase("gitlab") || 
                platform.equalsIgnoreCase("jenkins"));
    }
}

