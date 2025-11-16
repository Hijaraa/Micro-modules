package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.ApiConnectionException;
import com.safeops.logcollector.integration.gitlab.GitLabApiClient;
import com.safeops.logcollector.model.LogDocument;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service for collecting logs from GitLab CI
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GitLabCollectorService {

    private final AppProperties appProperties;
    private final GitLabApiClient gitLabApiClient;
    private final LogCollectorService logCollectorService;

    /**
     * Collect logs from a specific GitLab CI pipeline
     */
    @CircuitBreaker(name = "gitlabApi", fallbackMethod = "collectLogsFallback")
    @Retry(name = "gitlabApi")
    public LogDocument collectPipelineLogs(Long projectId, Long pipelineId) {
        try {
            log.info("Collecting logs for GitLab pipeline: {} - {}", projectId, pipelineId);

            // Get pipeline details
            Map<String, Object> pipeline = gitLabApiClient.getPipeline(projectId, pipelineId);
            if (pipeline == null) {
                throw new ApiConnectionException("GitLab",
                        "/projects/" + projectId + "/pipelines/" + pipelineId,
                        "Pipeline not found");
            }

            // Get project details
            Map<String, Object> project = gitLabApiClient.getProject(projectId);
            if (project == null) {
                throw new ApiConnectionException("GitLab",
                        "/projects/" + projectId,
                        "Project not found");
            }

            // Get all jobs in the pipeline
            List<Map<String, Object>> jobs = gitLabApiClient.getJobsForPipeline(projectId, pipelineId);

            // Collect logs from all jobs
            StringBuilder allLogs = new StringBuilder();
            allLogs.append("=== GitLab CI Pipeline ===\n");
            allLogs.append("Pipeline ID: ").append(pipelineId).append("\n");
            allLogs.append("Project: ").append(project.get("name_with_namespace")).append("\n");
            allLogs.append("Status: ").append(pipeline.get("status")).append("\n");
            allLogs.append("Ref: ").append(pipeline.get("ref")).append("\n");
            allLogs.append("SHA: ").append(pipeline.get("sha")).append("\n\n");

            if (jobs != null) {
                for (Map<String, Object> job : jobs) {
                    allLogs.append("\n=== Job: ").append(job.get("name")).append(" ===\n");
                    allLogs.append("Status: ").append(job.get("status")).append("\n");
                    allLogs.append("Stage: ").append(job.get("stage")).append("\n");

                    try {
                        Number jobIdNum = (Number) job.get("id");
                        Long jobId = jobIdNum.longValue();
                        String jobLog = gitLabApiClient.getJobTrace(projectId, jobId);
                        if (jobLog != null && !jobLog.isEmpty()) {
                            allLogs.append(jobLog).append("\n");
                        }
                    } catch (Exception e) {
                        log.warn("Failed to get trace for job {}: {}", job.get("id"), e.getMessage());
                        allLogs.append("(Log unavailable)\n");
                    }
                }
            }

            // Build log document
            LogDocument logDocument = LogDocument.builder()
                    .logId(String.valueOf(pipelineId))
                    .platform(LogDocument.Platform.GITLAB_CI)
                    .repository((String) project.get("path_with_namespace"))
                    .branch((String) pipeline.get("ref"))
                    .commit((String) pipeline.get("sha"))
                    .author(extractAuthor(pipeline))
                    .status(mapGitLabStatus((String) pipeline.get("status")))
                    .workflowName("Pipeline #" + pipelineId)
                    .jobName(jobs != null && !jobs.isEmpty() ? (String) jobs.get(0).get("name") : "N/A")
                    .rawLog(allLogs.toString())
                    .duration(calculateDuration(pipeline))
                    .startedAt(parseDate((String) pipeline.get("created_at")))
                    .completedAt(parseDate((String) pipeline.get("updated_at")))
                    .triggeredBy((String) pipeline.get("source"))
                    .metadata(buildMetadata(pipeline, project))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (Exception e) {
            log.error("Failed to collect GitLab pipeline logs: {} - {}", projectId, pipelineId, e);
            throw new ApiConnectionException("GitLab",
                    "/projects/" + projectId + "/pipelines/" + pipelineId,
                    e.getMessage(), e);
        }
    }

    /**
     * Collect logs from recent pipelines
     */
    public List<LogDocument> collectRecentPipelines(Long projectId, int limit) {
        try {
            log.info("Collecting recent pipelines for project: {}", projectId);

            List<Map<String, Object>> pipelines = gitLabApiClient.getRecentPipelines(projectId, limit);

            if (pipelines == null || pipelines.isEmpty()) {
                log.warn("No pipelines found for project: {}", projectId);
                return Collections.emptyList();
            }

            return pipelines.stream()
                    .map(pipeline -> {
                        try {
                            Number idNum = (Number) pipeline.get("id");
                            Long pipelineId = idNum.longValue();
                            return collectPipelineLogs(projectId, pipelineId);
                        } catch (Exception e) {
                            log.error("Failed to collect logs for pipeline: {}", pipeline.get("id"), e);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("Failed to collect recent pipelines for project: {}", projectId, e);
            throw new ApiConnectionException("GitLab",
                    "/projects/" + projectId + "/pipelines",
                    e.getMessage(), e);
        }
    }

    /**
     * Extract author from pipeline data
     */
    @SuppressWarnings("unchecked")
    private String extractAuthor(Map<String, Object> pipeline) {
        Map<String, Object> user = (Map<String, Object>) pipeline.get("user");
        if (user != null && user.containsKey("name")) {
            return (String) user.get("name");
        }
        return "Unknown";
    }

    /**
     * Map GitLab pipeline status to LogStatus
     */
    private LogDocument.LogStatus mapGitLabStatus(String status) {
        if (status == null) return LogDocument.LogStatus.UNKNOWN;

        return switch (status.toLowerCase()) {
            case "success" -> LogDocument.LogStatus.SUCCESS;
            case "failed" -> LogDocument.LogStatus.FAILURE;
            case "running" -> LogDocument.LogStatus.RUNNING;
            case "pending" -> LogDocument.LogStatus.PENDING;
            case "canceled" -> LogDocument.LogStatus.CANCELLED;
            case "skipped" -> LogDocument.LogStatus.SKIPPED;
            default -> LogDocument.LogStatus.UNKNOWN;
        };
    }

    /**
     * Calculate pipeline duration
     */
    private Long calculateDuration(Map<String, Object> pipeline) {
        Object durationObj = pipeline.get("duration");
        if (durationObj instanceof Number) {
            return ((Number) durationObj).longValue();
        }
        return null;
    }

    /**
     * Build metadata map
     */
    private Map<String, Object> buildMetadata(Map<String, Object> pipeline, Map<String, Object> project) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("gitlab_pipeline_id", pipeline.get("id"));
        metadata.put("gitlab_project_id", project.get("id"));
        metadata.put("project_name", project.get("name_with_namespace"));
        metadata.put("source", pipeline.get("source"));
        metadata.put("web_url", pipeline.get("web_url"));
        return metadata;
    }

    /**
     * Parse ISO date string to LocalDateTime
     */
    private LocalDateTime parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) return null;
        try {
            return LocalDateTime.parse(dateStr.replace("Z", ""),
                    java.time.format.DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        } catch (Exception e) {
            log.warn("Failed to parse date: {}", dateStr);
            return null;
        }
    }

    /**
     * Fallback method for circuit breaker
     */
    private LogDocument collectLogsFallback(Long projectId, Long pipelineId, Exception e) {
        log.error("Circuit breaker fallback triggered for GitLab: {} - {}", projectId, pipelineId, e);
        throw new ApiConnectionException("GitLab",
                "/projects/" + projectId + "/pipelines/" + pipelineId,
                "Service temporarily unavailable", e);
    }
}