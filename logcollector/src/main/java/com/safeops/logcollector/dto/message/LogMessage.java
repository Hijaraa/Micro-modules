package com.safeops.logcollector.dto.message;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for sending log messages to microservice1 via RabbitMQ
 * This must match the LogMessage structure expected by microservice1
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LogMessage {
    private String rawLog;          // Complete raw log content - REQUIRED for parsing
    private String platform;        // "GITHUB_ACTIONS", "GITLAB_CI", "JENKINS"
    private String keycloakId;      // User ID (optional)
    private String logId;           // Unique log identifier
    private String projectName;    // Project/repository name
    private String branch;         // Git branch
    private String commitSha;       // Git commit SHA
    private String pipelineId;     // Pipeline/workflow/build ID
}


