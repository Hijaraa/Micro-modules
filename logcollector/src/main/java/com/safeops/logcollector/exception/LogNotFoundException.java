package com.safeops.logcollector.exception;

/**
 * Exception thrown when log is not found
 */
public class LogNotFoundException extends RuntimeException {

    private final String logId;

    public LogNotFoundException(String logId) {
        super(String.format("Log not found: %s", logId));
        this.logId = logId;
    }

    public String getLogId() {
        return logId;
    }
}