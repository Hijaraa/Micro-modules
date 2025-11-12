package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.ApiConnectionException;
import com.safeops.logcollector.integration.github.GitHubApiClient;
import com.safeops.logcollector.model.LogDocument;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.kohsuke.github.*;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service for collecting logs from GitHub Actions
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GitHubCollectorService {

    private final AppProperties appProperties;
    private final GitHubApiClient gitHubApiClient;
    private final LogCollectorService logCollectorService;

    /**
     * Collect logs from a specific GitHub Actions workflow run
     */
    @CircuitBreaker(name = "githubApi", fallbackMethod = "collectLogsFallback")
    @Retry(name = "githubApi")
    public LogDocument collectWorkflowRunLogs(String owner, String repo, long runId) {
        try {
            log.info("Collecting logs for GitHub workflow run: {}/{} - {}", owner, repo, runId);

            GitHub github = gitHubApiClient.getGitHubClient();
            GHRepository repository = github.getRepository(owner + "/" + repo);
            GHWorkflowRun run = repository.getWorkflowRun(runId);

            // Download logs
            String logs = downloadWorkflowLogs(run);

            // Build log document
            LogDocument logDocument = LogDocument.builder()
                    .logId(String.valueOf(runId))
                    .platform(LogDocument.Platform.GITHUB_ACTIONS)
                    .repository(owner + "/" + repo)
                    .branch(run.getHeadBranch())
                    .commit(run.getHeadSha())
                    .author(run.getHeadCommit().getAuthor().getName())
                    .status(mapGitHubStatus(run.getStatus(), run.getConclusion()))
                    .workflowName(run.getName())
                    .jobName(run.getDisplayTitle())
                    .rawLog(logs)
                    .duration(calculateDuration(run))
                    .startedAt(toLocalDateTime(run.getCreatedAt()))
                    .completedAt(toLocalDateTime(run.getUpdatedAt()))
                    .triggeredBy(String.valueOf(run.getEvent()))
                    .metadata(buildMetadata(run))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (IOException e) {
            log.error("Failed to collect GitHub workflow logs: {}/{} - {}", owner, repo, runId, e);
            throw new ApiConnectionException("GitHub", "/repos/" + owner + "/" + repo + "/actions/runs/" + runId, e.getMessage(), e);
        }
    }

    /**
     * Collect logs from all recent workflow runs
     */
    public List<LogDocument> collectRecentWorkflowRuns(String owner, String repo, int limit) {
        try {
            log.info("Collecting recent workflow runs for: {}/{}", owner, repo);

            GitHub github = gitHubApiClient.getGitHubClient();
            GHRepository repository = github.getRepository(owner + "/" + repo);

            return repository.queryWorkflowRuns()
                    .list()
                    .withPageSize(limit)
                    .iterator()
                    .nextPage()
                    .stream()
                    .map(run -> {
                        try {
                            return collectWorkflowRunLogs(owner, repo, run.getId());
                        } catch (Exception e) {
                            log.error("Failed to collect logs for run: {}", run.getId(), e);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (IOException e) {
            log.error("Failed to collect recent workflow runs: {}/{}", owner, repo, e);
            throw new ApiConnectionException("GitHub", "/repos/" + owner + "/" + repo + "/actions/runs", e.getMessage(), e);
        }
    }

    /**
     * Download logs from workflow run
     */
    private String downloadWorkflowLogs(GHWorkflowRun run) throws IOException {
        try {
            // GitHub API returns logs as a zip file, we need to extract and concatenate
            // For now, we'll get the logs URL and fetch them
            String logsUrl = run.getUrl().toString() + "/logs";
            log.info("Downloading logs from: {}", logsUrl);

            // Use GitHub API client to download
            return gitHubApiClient.downloadLogs(logsUrl);

        } catch (Exception e) {
            log.warn("Failed to download full logs, using summary: {}", e.getMessage());
            return buildLogsSummary(run);
        }
    }

    /**
     * Build logs summary if full logs unavailable
     */
    private String buildLogsSummary(GHWorkflowRun run) throws IOException {
        StringBuilder summary = new StringBuilder();
        summary.append("=== GitHub Actions Workflow Run ===\n");
        summary.append("Run ID: ").append(run.getId()).append("\n");
        summary.append("Workflow: ").append(run.getName()).append("\n");
        summary.append("Status: ").append(run.getStatus()).append("\n");
        summary.append("Conclusion: ").append(run.getConclusion()).append("\n");
        summary.append("Branch: ").append(run.getHeadBranch()).append("\n");
        summary.append("Commit: ").append(run.getHeadSha()).append("\n");
        summary.append("Event: ").append(run.getEvent()).append("\n");
        summary.append("Created: ").append(run.getCreatedAt()).append("\n");
        summary.append("Updated: ").append(run.getUpdatedAt()).append("\n");
        summary.append("\n=== Jobs ===\n");

        for (GHWorkflowJob job : run.listJobs()) {
            summary.append("\nJob: ").append(job.getName()).append("\n");
            summary.append("  Status: ").append(job.getStatus()).append("\n");
            summary.append("  Conclusion: ").append(job.getConclusion()).append("\n");

            for (GHWorkflowJob.Step step : job.getSteps()) {
                summary.append("    - ").append(step.getName())
                        .append(": ").append(step.getConclusion()).append("\n");
            }
        }

        return summary.toString();
    }

    /**
     * Map GitHub status and conclusion to LogStatus
     */
    private LogDocument.LogStatus mapGitHubStatus(GHWorkflowRun.Status status, GHWorkflowRun.Conclusion conclusion) {
        if (status == GHWorkflowRun.Status.COMPLETED) {
            return switch (conclusion) {
                case SUCCESS -> LogDocument.LogStatus.SUCCESS;
                case FAILURE -> LogDocument.LogStatus.FAILURE;
                case CANCELLED -> LogDocument.LogStatus.CANCELLED;
                case SKIPPED -> LogDocument.LogStatus.SKIPPED;
                default -> LogDocument.LogStatus.UNKNOWN;
            };
        } else if (status == GHWorkflowRun.Status.IN_PROGRESS) {
            return LogDocument.LogStatus.RUNNING;
        } else {
            return LogDocument.LogStatus.PENDING;
        }
    }

    /**
     * Calculate duration in seconds
     */
    private Long calculateDuration(GHWorkflowRun run) throws IOException {
        if (run.getCreatedAt() != null && run.getUpdatedAt() != null) {
            long startMillis = run.getCreatedAt().getTime();
            long endMillis = run.getUpdatedAt().getTime();
            return (endMillis - startMillis) / 1000;
        }
        return null;
    }

    /**
     * Build metadata map
     */
    private Map<String, Object> buildMetadata(GHWorkflowRun run) throws IOException {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("github_run_id", run.getId());
        metadata.put("github_run_number", run.getRunNumber());
        metadata.put("workflow_id", run.getWorkflowId());
        metadata.put("event", run.getEvent());
        metadata.put("run_attempt", run.getRunAttempt());
        metadata.put("html_url", run.getHtmlUrl());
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
    private LogDocument collectLogsFallback(String owner, String repo, long runId, Exception e) {
        log.error("Circuit breaker fallback triggered for GitHub: {}/{} - {}", owner, repo, runId, e);
        throw new ApiConnectionException("GitHub", "/repos/" + owner + "/" + repo + "/actions/runs/" + runId,
                "Service temporarily unavailable", e);
    }
}