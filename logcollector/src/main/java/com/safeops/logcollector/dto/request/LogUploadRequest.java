package com.safeops.logcollector.dto.request;

import com.safeops.logcollector.model.LogDocument;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * DTO for manual log upload
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LogUploadRequest {

    @NotNull(message = "Platform is required")
    private LogDocument.Platform platform;
    @NotBlank(message = "Repository is required")
    private String repository;
    @NotBlank(message = "Raw log content is required")
    private String rawLog;
    private String branch;
    private String commit;
    private String author;
    private String workflowName;
    private String jobName;
    private LogDocument.LogStatus status;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private Map<String, Object> metadata;
}