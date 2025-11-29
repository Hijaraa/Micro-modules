package com.safeops.logcollector.dto.response;

import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.model.WebhookEvent;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * DTO for webhook event responses with extracted metadata
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebhookEventResponse {

    private String id;
    private String eventId;
    private LogDocument.Platform platform;
    private String eventType;
    private String repository;
    private Boolean processed;
    private LocalDateTime receivedAt;
    private LocalDateTime processedAt;
    private String errorMessage;
    private Integer retryCount;
    
    // Extracted metadata for easy access
    private Map<String, Object> metadata;
    
    // Platform-specific extracted fields
    private String runId;          // GitHub run ID
    private String owner;          // GitHub owner
    private String repo;           // GitHub repo name
    private Long pipelineId;       // GitLab pipeline ID
    private Long projectId;        // GitLab project ID
    private String jobName;        // Jenkins job name
    private Integer buildNumber;   // Jenkins build number
    private String status;         // Workflow/pipeline/build status
    private String workflowName;   // Workflow/pipeline name

    // Factory method from entity
    public static WebhookEventResponse fromEntity(WebhookEvent event) {
        WebhookEventResponseBuilder builder = WebhookEventResponse.builder()
                .id(event.getId())
                .eventId(event.getEventId())
                .platform(event.getPlatform())
                .eventType(event.getEventType())
                .repository(event.getRepository())
                .processed(event.getProcessed())
                .receivedAt(event.getReceivedAt())
                .processedAt(event.getProcessedAt())
                .errorMessage(event.getErrorMessage())
                .retryCount(event.getRetryCount());

        // Extract metadata based on platform
        Map<String, Object> payload = event.getPayload();
        if (payload != null) {
            Map<String, Object> extractedMetadata = extractMetadata(event.getPlatform(), payload);
            builder.metadata(extractedMetadata);

            // Extract platform-specific fields
            switch (event.getPlatform()) {
                case GITHUB_ACTIONS -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> workflowRun = (Map<String, Object>) payload.get("workflow_run");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> repo = (Map<String, Object>) payload.get("repository");
                    
                    if (workflowRun != null) {
                        Object runIdObj = workflowRun.get("id");
                        if (runIdObj != null) {
                            builder.runId(runIdObj.toString());
                        }
                        builder.status((String) workflowRun.get("status"));
                        builder.workflowName((String) workflowRun.get("name"));
                    }
                    
                    if (repo != null) {
                        String fullName = (String) repo.get("full_name");
                        if (fullName != null) {
                            String[] parts = fullName.split("/");
                            if (parts.length == 2) {
                                builder.owner(parts[0]);
                                builder.repo(parts[1]);
                            }
                        }
                    }
                }
                case GITLAB_CI -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> objectAttributes = (Map<String, Object>) payload.get("object_attributes");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> project = (Map<String, Object>) payload.get("project");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> build = (Map<String, Object>) payload.get("build");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> pipeline = (Map<String, Object>) payload.get("pipeline");
                    
                    // For Pipeline Hook: pipelineId is in object_attributes.id
                    // For Job Hook: pipelineId might be in build.pipeline_id or pipeline.id
                    Long pipelineId = null;
                    
                    if (objectAttributes != null) {
                        Object pipelineIdObj = objectAttributes.get("id");
                        if (pipelineIdObj != null) {
                            pipelineId = ((Number) pipelineIdObj).longValue();
                        }
                        builder.status((String) objectAttributes.get("status"));
                    }
                    
                    // Try to get pipelineId from build (for Job Hook events)
                    if (pipelineId == null && build != null) {
                        Object buildPipelineId = build.get("pipeline_id");
                        if (buildPipelineId != null) {
                            pipelineId = ((Number) buildPipelineId).longValue();
                        }
                    }
                    
                    // Try to get pipelineId from pipeline object
                    if (pipelineId == null && pipeline != null) {
                        Object pipelineIdObj = pipeline.get("id");
                        if (pipelineIdObj != null) {
                            pipelineId = ((Number) pipelineIdObj).longValue();
                        }
                    }
                    
                    if (pipelineId != null) {
                        builder.pipelineId(pipelineId);
                    }
                    
                    if (project != null) {
                        Object projectIdObj = project.get("id");
                        if (projectIdObj != null) {
                            builder.projectId(((Number) projectIdObj).longValue());
                        }
                    }
                }
                case JENKINS -> {
                    builder.jobName((String) payload.get("name"));
                    Object buildObj = payload.get("build");
                    if (buildObj != null) {
                        builder.buildNumber(((Number) buildObj).intValue());
                    }
                    builder.status((String) payload.get("status"));
                }
            }
        }

        return builder.build();
    }

    /**
     * Extract relevant metadata from payload
     */
    private static Map<String, Object> extractMetadata(LogDocument.Platform platform, Map<String, Object> payload) {
        Map<String, Object> metadata = new java.util.HashMap<>();
        
        switch (platform) {
            case GITHUB_ACTIONS -> {
                @SuppressWarnings("unchecked")
                Map<String, Object> workflowRun = (Map<String, Object>) payload.get("workflow_run");
                @SuppressWarnings("unchecked")
                Map<String, Object> repo = (Map<String, Object>) payload.get("repository");
                
                if (workflowRun != null) {
                    metadata.put("runId", workflowRun.get("id"));
                    metadata.put("runNumber", workflowRun.get("run_number"));
                    metadata.put("status", workflowRun.get("status"));
                    metadata.put("conclusion", workflowRun.get("conclusion"));
                    metadata.put("workflowName", workflowRun.get("name"));
                    metadata.put("headBranch", workflowRun.get("head_branch"));
                    metadata.put("headSha", workflowRun.get("head_sha"));
                    metadata.put("createdAt", workflowRun.get("created_at"));
                    metadata.put("updatedAt", workflowRun.get("updated_at"));
                }
                
                if (repo != null) {
                    metadata.put("repository", repo.get("full_name"));
                    metadata.put("owner", repo.get("owner"));
                }
            }
            case GITLAB_CI -> {
                @SuppressWarnings("unchecked")
                Map<String, Object> objectAttributes = (Map<String, Object>) payload.get("object_attributes");
                @SuppressWarnings("unchecked")
                Map<String, Object> project = (Map<String, Object>) payload.get("project");
                
                if (objectAttributes != null) {
                    metadata.put("pipelineId", objectAttributes.get("id"));
                    metadata.put("status", objectAttributes.get("status"));
                    metadata.put("ref", objectAttributes.get("ref"));
                    metadata.put("sha", objectAttributes.get("sha"));
                    metadata.put("duration", objectAttributes.get("duration"));
                }
                
                if (project != null) {
                    metadata.put("projectId", project.get("id"));
                    metadata.put("projectName", project.get("name"));
                    metadata.put("projectPath", project.get("path_with_namespace"));
                }
            }
            case JENKINS -> {
                metadata.put("jobName", payload.get("name"));
                metadata.put("buildNumber", payload.get("build"));
                metadata.put("status", payload.get("status"));
                metadata.put("url", payload.get("url"));
                metadata.put("timestamp", payload.get("timestamp"));
            }
        }
        
        return metadata;
    }
}

