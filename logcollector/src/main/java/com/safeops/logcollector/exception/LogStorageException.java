package com.safeops.logcollector.exception;

/**
 * Exception thrown when log storage fails
 */
public class LogStorageException extends RuntimeException {

    private final String logId;

    public LogStorageException(String logId, String message) {
        super(String.format("Failed to store log [%s]: %s", logId, message));
        this.logId = logId;
    }

    public LogStorageException(String logId, String message, Throwable cause) {
        super(String.format("Failed to store log [%s]: %s", logId, message), cause);
        this.logId = logId;
    }

    public String getLogId() {
        return logId;
    }
}