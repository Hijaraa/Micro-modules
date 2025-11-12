package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.ApiConnectionException;
import com.safeops.logcollector.integration.gitlab.GitLabApiClient;
import com.safeops.logcollector.model.LogDocument;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.gitlab4j.api.GitLabApi;
import org.gitlab4j.api.GitLabApiException;
import org.gitlab4j.api.models.*;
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

            GitLabApi gitLabApi = gitLabApiClient.getGitLabClient();

            // Get pipeline details
            Pipeline pipeline = gitLabApi.getPipelineApi().getPipeline(projectId, pipelineId);
            Project project = gitLabApi.getProjectApi().getProject(projectId);

            // Get all jobs in the pipeline
            List<Job> jobs = gitLabApi.getJobApi().getJobsForPipeline(projectId, pipelineId);

            // Collect logs from all jobs
            StringBuilder allLogs = new StringBuilder();
            allLogs.append("=== GitLab CI Pipeline ===\n");
            allLogs.append("Pipeline ID: ").append(pipelineId).append("\n");
            allLogs.append("Project: ").append(project.getNameWithNamespace()).append("\n");
            allLogs.append("Status: ").append(pipeline.getStatus()).append("\n");
            allLogs.append("Ref: ").append(pipeline.getRef()).append("\n");
            allLogs.append("SHA: ").append(pipeline.getSha()).append("\n\n");

            for (Job job : jobs) {
                allLogs.append("\n=== Job: ").append(job.getName()).append(" ===\n");
                allLogs.append("Status: ").append(job.getStatus()).append("\n");
                allLogs.append("Stage: ").append(job.getStage()).append("\n");

                try {
                    String jobLog = gitLabApi.getJobApi().getTrace(projectId, job.getId());
                    if (jobLog != null && !jobLog.isEmpty()) {
                        allLogs.append(jobLog).append("\n");
                    }
                } catch (GitLabApiException e) {
                    log.warn("Failed to get trace for job {}: {}", job.getId(), e.getMessage());
                    allLogs.append("(Log unavailable)\n");
                }
            }

            // Build log document
            LogDocument logDocument = LogDocument.builder()
                    .logId(String.valueOf(pipelineId))
                    .platform(LogDocument.Platform.GITLAB_CI)
                    .repository(project.getPathWithNamespace())
                    .branch(pipeline.getRef())
                    .commit(pipeline.getSha())
                    .author(pipeline.getUser() != null ? pipeline.getUser().getName() : "Unknown")
                    .status(mapGitLabStatus(pipeline.getStatus()))
                    .workflowName("Pipeline #" + pipelineId)
                    .jobName(jobs.isEmpty() ? "N/A" : jobs.get(0).getName())
                    .rawLog(allLogs.toString())
                    .duration(calculateDuration(pipeline))
                    .startedAt(toLocalDateTime(pipeline.getCreatedAt()))
                    .completedAt(toLocalDateTime(pipeline.getUpdatedAt()))
                    .triggeredBy(pipeline.getSource())
                    .metadata(buildMetadata(pipeline, project))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (GitLabApiException e) {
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

            GitLabApi gitLabApi = gitLabApiClient.getGitLabClient();
            List<Pipeline> pipelines = gitLabApi.getPipelineApi()
                    .getPipelines(projectId)
                    .stream()
                    .limit(limit)
                    .collect(Collectors.toList());

            return pipelines.stream()
                    .map(pipeline -> {
                        try {
                            return collectPipelineLogs(projectId, pipeline.getId());
                        } catch (Exception e) {
                            log.error("Failed to collect logs for pipeline: {}", pipeline.getId(), e);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (GitLabApiException e) {
            log.error("Failed to collect recent pipelines for project: {}", projectId, e);
            throw new ApiConnectionException("GitLab",
                    "/projects/" + projectId + "/pipelines",
                    e.getMessage(), e);
        }
    }

    /**
     * Collect logs from a specific job
     */
    public LogDocument collectJobLogs(Long projectId, Long jobId) {
        try {
            log.info("Collecting logs for GitLab job: {} - {}", projectId, jobId);

            GitLabApi gitLabApi = gitLabApiClient.getGitLabClient();
            Job job = gitLabApi.getJobApi().getJob(projectId, jobId);
            Project project = gitLabApi.getProjectApi().getProject(projectId);
            String trace = gitLabApi.getJobApi().getTrace(projectId, jobId);

            LogDocument logDocument = LogDocument.builder()
                    .logId(String.valueOf(jobId))
                    .platform(LogDocument.Platform.GITLAB_CI)
                    .repository(project.getPathWithNamespace())
                    .branch(job.getRef())
                    .commit(job.getCommit().getId())
                    .author(job.getUser() != null ? job.getUser().getName() : "Unknown")
                    .status(mapGitLabJobStatus(job.getStatus()))
                    .workflowName(job.getPipeline() != null ? "Pipeline #" + job.getPipeline().getId() : "N/A")
                    .jobName(job.getName())
                    .rawLog(trace != null ? trace : "No logs available")
                    .duration(job.getDuration() != null ? job.getDuration().longValue() : null)
                    .startedAt(toLocalDateTime(job.getStartedAt()))
                    .completedAt(toLocalDateTime(job.getFinishedAt()))
                    .metadata(buildJobMetadata(job, project))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (GitLabApiException e) {
            log.error("Failed to collect GitLab job logs: {} - {}", projectId, jobId, e);
            throw new ApiConnectionException("GitLab",
                    "/projects/" + projectId + "/jobs/" + jobId,
                    e.getMessage(), e);
        }
    }

    /**
     * Map GitLab pipeline status to LogStatus
     */
    private LogDocument.LogStatus mapGitLabStatus(PipelineStatus status) {
        if (status == null) return LogDocument.LogStatus.UNKNOWN;

        return switch (status) {
            case SUCCESS -> LogDocument.LogStatus.SUCCESS;
            case FAILED -> LogDocument.LogStatus.FAILURE;
            case RUNNING -> LogDocument.LogStatus.RUNNING;
            case PENDING -> LogDocument.LogStatus.PENDING;
            case CANCELED -> LogDocument.LogStatus.CANCELLED;
            case SKIPPED -> LogDocument.LogStatus.SKIPPED;
            default -> LogDocument.LogStatus.UNKNOWN;
        };
    }

    /**
     * Map GitLab job status to LogStatus
     */
    private LogDocument.LogStatus mapGitLabJobStatus(JobStatus status) {
        if (status == null) return LogDocument.LogStatus.UNKNOWN;

        return switch (status) {
            case SUCCESS -> LogDocument.LogStatus.SUCCESS;
            case FAILED -> LogDocument.LogStatus.FAILURE;
            case RUNNING -> LogDocument.LogStatus.RUNNING;
            case PENDING -> LogDocument.LogStatus.PENDING;
            case CANCELED -> LogDocument.LogStatus.CANCELLED;
            case SKIPPED -> LogDocument.LogStatus.SKIPPED;
            default -> LogDocument.LogStatus.UNKNOWN;
        };
    }

    /**
     * Calculate pipeline duration
     */
    private Long calculateDuration(Pipeline pipeline) {
        if (pipeline.getCreatedAt() != null && pipeline.getUpdatedAt() != null) {
            long startMillis = pipeline.getCreatedAt().getTime();
            long endMillis = pipeline.getUpdatedAt().getTime();
            return (endMillis - startMillis) / 1000;
        }
        return null;
    }

    /**
     * Build metadata for pipeline
     */
    private Map<String, Object> buildMetadata(Pipeline pipeline, Project project) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("gitlab_pipeline_id", pipeline.getId());
        metadata.put("gitlab_project_id", project.getId());
        metadata.put("project_name", project.getNameWithNamespace());
        metadata.put("source", pipeline.getSource());
        metadata.put("web_url", pipeline.getWebUrl());
        return metadata;
    }

    /**
     * Build metadata for job
     */
    private Map<String, Object> buildJobMetadata(Job job, Project project) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("gitlab_job_id", job.getId());
        metadata.put("gitlab_project_id", project.getId());
        metadata.put("stage", job.getStage());
        metadata.put("web_url", job.getWebUrl());
        if (job.getPipeline() != null) {
            metadata.put("pipeline_id", job.getPipeline().getId());
        }
        return metadata;
    }

    /**
     * Convert Date to LocalDateTime
     */
    private LocalDateTime toLocalDateTime(Date date) {
        if (date == null) return null;
        return date.toInstant()
                .atZone(ZoneId.systemDefault())
                .toLocalDateTime();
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