package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.ApiConnectionException;
import com.safeops.logcollector.integration.github.GitHubApiClient;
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
    public LogDocument collectWorkflowRunLogs(String owner, String repo, Long runId) {
        try {
            log.info("Collecting logs for GitHub workflow run: {}/{} - {}", owner, repo, runId);

            // Get workflow run details
            Map<String, Object> workflowRun = gitHubApiClient.getWorkflowRun(owner, repo, runId);
            if (workflowRun == null) {
                throw new ApiConnectionException("GitHub",
                        String.format("/repos/%s/%s/actions/runs/%d", owner, repo, runId),
                        "Workflow run not found");
            }

            // Get workflow jobs
            List<Map<String, Object>> jobs = gitHubApiClient.getWorkflowJobs(owner, repo, runId);

            // Try to get logs
            String logs = gitHubApiClient.getWorkflowLogs(owner, repo, runId);

            // Build logs summary
            StringBuilder allLogs = new StringBuilder();
            allLogs.append("=== GitHub Actions Workflow Run ===\n");
            allLogs.append("Run ID: ").append(runId).append("\n");
            allLogs.append("Repository: ").append(owner).append("/").append(repo).append("\n");
            allLogs.append("Workflow: ").append(workflowRun.get("name")).append("\n");
            allLogs.append("Status: ").append(workflowRun.get("status")).append("\n");
            allLogs.append("Conclusion: ").append(workflowRun.get("conclusion")).append("\n");
            allLogs.append("Branch: ").append(extractFromMap(workflowRun, "head_branch")).append("\n");
            allLogs.append("Commit: ").append(extractFromMap(workflowRun, "head_sha")).append("\n");
            allLogs.append("Event: ").append(workflowRun.get("event")).append("\n\n");

            // Add jobs information
            allLogs.append("=== Jobs ===\n");
            if (jobs != null && !jobs.isEmpty()) {
                for (Map<String, Object> job : jobs) {
                    allLogs.append("\nJob: ").append(job.get("name")).append("\n");
                    allLogs.append("  Status: ").append(job.get("status")).append("\n");
                    allLogs.append("  Conclusion: ").append(job.get("conclusion")).append("\n");
                    allLogs.append("  Started: ").append(job.get("started_at")).append("\n");
                    allLogs.append("  Completed: ").append(job.get("completed_at")).append("\n");

                    // Add steps if available
                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> steps = (List<Map<String, Object>>) job.get("steps");
                    if (steps != null) {
                        for (Map<String, Object> step : steps) {
                            allLogs.append("    - ").append(step.get("name"))
                                    .append(": ").append(step.get("conclusion")).append("\n");
                        }
                    }
                }
            }

            // Add raw logs if available
            if (logs != null && !logs.isEmpty() && !logs.contains("unavailable")) {
                allLogs.append("\n=== Raw Logs ===\n");
                allLogs.append(logs);
            }

            // Build log document
            LogDocument logDocument = LogDocument.builder()
                    .logId(String.valueOf(runId))
                    .platform(LogDocument.Platform.GITHUB_ACTIONS)
                    .repository(owner + "/" + repo)
                    .branch(extractFromMap(workflowRun, "head_branch"))
                    .commit(extractFromMap(workflowRun, "head_sha"))
                    .author(extractAuthor(workflowRun))
                    .status(mapGitHubStatus(
                            (String) workflowRun.get("status"),
                            (String) workflowRun.get("conclusion")))
                    .workflowName((String) workflowRun.get("name"))
                    .jobName(jobs != null && !jobs.isEmpty() ?
                            (String) jobs.get(0).get("name") : "N/A")
                    .rawLog(allLogs.toString())
                    .duration(calculateDuration(workflowRun))
                    .startedAt(parseDate((String) workflowRun.get("created_at")))
                    .completedAt(parseDate((String) workflowRun.get("updated_at")))
                    .triggeredBy((String) workflowRun.get("event"))
                    .metadata(buildMetadata(workflowRun, owner, repo))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (Exception e) {
            log.error("Failed to collect GitHub workflow logs: {}/{} - {}", owner, repo, runId, e);
            throw new ApiConnectionException("GitHub",
                    String.format("/repos/%s/%s/actions/runs/%d", owner, repo, runId),
                    e.getMessage(), e);
        }
    }

    /**
     * Collect logs from all recent workflow runs
     */
    public List<LogDocument> collectRecentWorkflowRuns(String owner, String repo, int limit) {
        try {
            log.info("Collecting recent workflow runs for: {}/{}", owner, repo);

            List<Map<String, Object>> runs = gitHubApiClient.getRecentWorkflowRuns(owner, repo, limit);

            if (runs == null || runs.isEmpty()) {
                log.warn("No workflow runs found for: {}/{}", owner, repo);
                return Collections.emptyList();
            }

            return runs.stream()
                    .map(run -> {
                        try {
                            Number idNum = (Number) run.get("id");
                            Long runId = idNum.longValue();
                            return collectWorkflowRunLogs(owner, repo, runId);
                        } catch (Exception e) {
                            log.error("Failed to collect logs for run: {}", run.get("id"), e);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("Failed to collect recent workflow runs: {}/{}", owner, repo, e);
            throw new ApiConnectionException("GitHub",
                    String.format("/repos/%s/%s/actions/runs", owner, repo),
                    e.getMessage(), e);
        }
    }

    /**
     * Extract string value from map
     */
    private String extractFromMap(Map<String, Object> map, String key) {
        Object value = map.get(key);
        return value != null ? value.toString() : "unknown";
    }

    /**
     * Extract author from workflow run data
     */
    @SuppressWarnings("unchecked")
    private String extractAuthor(Map<String, Object> workflowRun) {
        try {
            Map<String, Object> headCommit = (Map<String, Object>) workflowRun.get("head_commit");
            if (headCommit != null) {
                Map<String, Object> author = (Map<String, Object>) headCommit.get("author");
                if (author != null && author.containsKey("name")) {
                    return (String) author.get("name");
                }
            }

            Map<String, Object> actor = (Map<String, Object>) workflowRun.get("triggering_actor");
            if (actor != null && actor.containsKey("login")) {
                return (String) actor.get("login");
            }
        } catch (Exception e) {
            log.warn("Failed to extract author: {}", e.getMessage());
        }
        return "Unknown";
    }

    /**
     * Map GitHub status and conclusion to LogStatus
     */
    private LogDocument.LogStatus mapGitHubStatus(String status, String conclusion) {
        if ("completed".equalsIgnoreCase(status)) {
            if (conclusion == null) return LogDocument.LogStatus.UNKNOWN;

            return switch (conclusion.toLowerCase()) {
                case "success" -> LogDocument.LogStatus.SUCCESS;
                case "failure" -> LogDocument.LogStatus.FAILURE;
                case "cancelled" -> LogDocument.LogStatus.CANCELLED;
                case "skipped" -> LogDocument.LogStatus.SKIPPED;
                default -> LogDocument.LogStatus.UNKNOWN;
            };
        } else if ("in_progress".equalsIgnoreCase(status)) {
            return LogDocument.LogStatus.RUNNING;
        } else if ("queued".equalsIgnoreCase(status)) {
            return LogDocument.LogStatus.PENDING;
        }
        return LogDocument.LogStatus.UNKNOWN;
    }

    /**
     * Calculate duration in seconds
     */
    private Long calculateDuration(Map<String, Object> workflowRun) {
        try {
            String createdAt = (String) workflowRun.get("created_at");
            String updatedAt = (String) workflowRun.get("updated_at");

            if (createdAt != null && updatedAt != null) {
                LocalDateTime start = parseDate(createdAt);
                LocalDateTime end = parseDate(updatedAt);

                if (start != null && end != null) {
                    return java.time.Duration.between(start, end).getSeconds();
                }
            }
        } catch (Exception e) {
            log.warn("Failed to calculate duration: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Build metadata map
     */
    private Map<String, Object> buildMetadata(Map<String, Object> workflowRun, String owner, String repo) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("github_run_id", workflowRun.get("id"));
        metadata.put("github_run_number", workflowRun.get("run_number"));
        metadata.put("workflow_id", workflowRun.get("workflow_id"));
        metadata.put("event", workflowRun.get("event"));
        metadata.put("run_attempt", workflowRun.get("run_attempt"));
        metadata.put("html_url", workflowRun.get("html_url"));
        metadata.put("repository", owner + "/" + repo);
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
    private LogDocument collectLogsFallback(String owner, String repo, Long runId, Exception e) {
        log.error("Circuit breaker fallback triggered for GitHub: {}/{} - {}", owner, repo, runId, e);
        throw new ApiConnectionException("GitHub",
                String.format("/repos/%s/%s/actions/runs/%d", owner, repo, runId),
                "Service temporarily unavailable", e);
    }
}