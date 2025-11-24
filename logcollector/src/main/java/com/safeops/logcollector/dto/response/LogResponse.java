package com.safeops.logcollector.dto.response;

import com.safeops.logcollector.model.LogDocument;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * DTO for log responses (without raw log content for performance)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LogResponse {

    private String id;
    private String logId;
    private LogDocument.Platform platform;
    private String repository;
    private String branch;
    private String commit;
    private String author;
    private LogDocument.LogStatus status;
    private String workflowName;
    private String jobName;
    private String rawLog;
    private Long duration;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;
    private Map<String, Object> metadata;
    private Boolean processed;
    private String triggeredBy;

    // Factory method from entity
    public static LogResponse fromEntity(LogDocument log) {
        return LogResponse.builder()
                .id(log.getId())
                .logId(log.getLogId())
                .platform(log.getPlatform())
                .repository(log.getRepository())
                .branch(log.getBranch())
                .commit(log.getCommit())
                .author(log.getAuthor())
                .status(log.getStatus())
                .workflowName(log.getWorkflowName())
                .jobName(log.getJobName())
                .rawLog(log.getRawLog())
                .duration(log.getDuration())
                .startedAt(log.getStartedAt())
                .completedAt(log.getCompletedAt())
                .createdAt(log.getCreatedAt())
                .metadata(log.getMetadata())
                .processed(log.getProcessed())
                .triggeredBy(log.getTriggeredBy())
                .build();
    }
}