package com.safeops.logcollector.exception;

/**
 * Exception thrown when webhook validation fails
 */
public class WebhookValidationException extends RuntimeException {

    private final String platform;
    private final String reason;

    public WebhookValidationException(String platform, String reason) {
        super(String.format("Webhook validation failed for %s: %s", platform, reason));
        this.platform = platform;
        this.reason = reason;
    }

    public String getPlatform() {
        return platform;
    }

    public String getReason() {
        return reason;
    }
}