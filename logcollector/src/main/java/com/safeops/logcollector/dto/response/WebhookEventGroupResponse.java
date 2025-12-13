package com.safeops.logcollector.dto.response;

import com.safeops.logcollector.model.LogDocument;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO for grouped webhook events (by pipeline/run/build)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebhookEventGroupResponse {
    
    private String groupId;           // pipelineId, runId, or buildNumber
    private LogDocument.Platform platform;
    private String repository;
    private String status;            // Latest status
    private String workflowName;      // Workflow/pipeline name
    private LocalDateTime firstReceivedAt;  // First event received
    private LocalDateTime lastReceivedAt;   // Last event received
    private Integer eventCount;       // Number of events in this group
    private Long pipelineId;          // GitLab
    private String runId;             // GitHub
    private Integer buildNumber;      // Jenkins
    private String jobName;           // Jenkins
    
    // Summary info
    private Integer processedCount;
    private Integer failedCount;
    private Integer pendingCount;
}




