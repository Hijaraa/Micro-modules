package com.safeops.logcollector.util;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.digest.HmacAlgorithms;
import org.apache.commons.codec.digest.HmacUtils;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Utility class for validating webhook signatures
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WebhookValidator {

    private final ObjectMapper objectMapper;

    /**
     * Validate GitHub webhook signature
     * GitHub uses HMAC-SHA256 on the raw request body
     */
    public boolean validateGitHubSignature(String signature, String rawBody, String secret) {
        // If secret is not configured, allow all webhooks (dev mode)
        if (secret == null || secret.isEmpty()) {
            log.warn("GitHub webhook secret not configured - skipping validation");
            return true;
        }

        // If signature is missing but secret is configured, fail
        if (signature == null || signature.isEmpty()) {
            log.warn("GitHub signature is missing but secret is configured");
            return false;
        }

        if (rawBody == null || rawBody.isEmpty()) {
            log.warn("GitHub webhook raw body is missing");
            return false;
        }

        try {
            // Remove "sha256=" prefix
            String receivedSignature = signature.replace("sha256=", "");

            // Calculate HMAC on raw body (as GitHub does)
            String calculatedSignature = new HmacUtils(HmacAlgorithms.HMAC_SHA_256, secret)
                    .hmacHex(rawBody);

            boolean isValid = calculatedSignature.equalsIgnoreCase(receivedSignature);

            if (!isValid) {
                log.warn("GitHub signature validation failed. Expected: {}, Received: {}",
                        calculatedSignature, receivedSignature);
                log.warn("Raw body length: {}, Secret configured: {}, Secret length: {}", 
                        rawBody.length(), !secret.isEmpty(), secret.length());
                log.debug("Raw body preview (first 100 chars): {}", 
                        rawBody.length() > 100 ? rawBody.substring(0, 100) : rawBody);
                
                // Helpful hint for debugging
                log.warn("⚠️  Make sure the webhook secret in GitHub matches the one in your application configuration!");
            } else {
                log.debug("GitHub signature validation successful");
            }

            return isValid;

        } catch (Exception e) {
            log.error("Error validating GitHub signature", e);
            return false;
        }
    }

    /**
     * Validate GitLab webhook token
     * GitLab uses simple token comparison
     */
    public boolean validateGitLabToken(String token, String secret) {
        if (token == null || token.isEmpty()) {
            log.warn("GitLab token is missing");
            return false;
        }

        if (secret == null || secret.isEmpty()) {
            log.warn("GitLab webhook secret not configured");
            return true; // Allow if secret not configured (dev mode)
        }

        boolean isValid = token.equals(secret);

        if (!isValid) {
            log.warn("GitLab token validation failed");
        }

        return isValid;
    }

    /**
     * Validate Jenkins webhook (Jenkins typically doesn't use signatures)
     */
    public boolean validateJenkinsWebhook(Map<String, Object> payload) {
        // Jenkins webhooks typically don't have signature validation
        // We can do basic payload validation instead

        if (payload == null || payload.isEmpty()) {
            log.warn("Jenkins webhook payload is empty");
            return false;
        }

        // Check for required fields
        boolean hasName = payload.containsKey("name");
        boolean hasBuild = payload.containsKey("build");

        if (!hasName || !hasBuild) {
            log.warn("Jenkins webhook missing required fields");
            return false;
        }

        return true;
    }
}