package com.safeops.anomalydetector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Model representing a parsed log received from LogParser microservice
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParsedLog {
    
    private String id;
    private String logId;
    private String projectId;
    private String repository;
    private String platform; // GITHUB, GITLAB, JENKINS
    
    private String rawLog;
    private Map<String, Object> metadata;
    
    // Extracted features
    private Long durationSeconds;
    private Integer errorCount;
    private Integer warningCount;
    private Long downloadSizeBytes;
    private Integer networkCallsCount;
    private Integer stepCount;
    private Double cpuUsagePercent;
    private Long memoryUsageBytes;
    
    private String status; // SUCCESS, FAILURE, CANCELLED
    private LocalDateTime timestamp;
    private String branch;
    private String commitHash;
    
    // Additional context
    private Map<String, Object> additionalData;
}

