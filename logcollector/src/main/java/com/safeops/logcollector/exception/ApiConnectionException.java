package com.safeops.logcollector.exception;

/**
 * Exception thrown when API connection fails
 */
public class ApiConnectionException extends RuntimeException {

    private final String platform;
    private final String endpoint;

    public ApiConnectionException(String platform, String endpoint, String message) {
        super(String.format("Failed to connect to %s API [%s]: %s", platform, endpoint, message));
        this.platform = platform;
        this.endpoint = endpoint;
    }

    public ApiConnectionException(String platform, String endpoint, String message, Throwable cause) {
        super(String.format("Failed to connect to %s API [%s]: %s", platform, endpoint, message), cause);
        this.platform = platform;
        this.endpoint = endpoint;
    }

    public String getPlatform() {
        return platform;
    }

    public String getEndpoint() {
        return endpoint;
    }
}