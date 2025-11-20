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
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service for collecting logs from GitHub Actions
 * Downloads complete detailed logs from GitHub workflow runs
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GitHubCollectorService {

    private final AppProperties appProperties;
    private final GitHubApiClient gitHubApiClient;
    private final LogCollectorService logCollectorService;

    /**
     * Collect complete logs from a GitHub Actions workflow run
     * Downloads ZIP file with ALL detailed logs OR fetches job by job
     */
    /**
     * Collect logs from a specific GitHub Actions workflow run
     */
    @CircuitBreaker(name = "githubApi", fallbackMethod = "collectLogsFallback")
    @Retry(name = "githubApi")
    public LogDocument collectWorkflowRunLogs(String owner, String repo, Long runId) {
        try {
            log.info("🚀 Collecting COMPLETE logs for GitHub workflow: {}/{} - {}", owner, repo, runId);

            // Get workflow run details
            Map<String, Object> workflowRun = gitHubApiClient.getWorkflowRun(owner, repo, runId);
            if (workflowRun == null) {
                throw new ApiConnectionException("GitHub",
                        String.format("/repos/%s/%s/actions/runs/%d", owner, repo, runId),
                        "Workflow run not found");
            }

            // Get workflow jobs for metadata
            List<Map<String, Object>> jobs = gitHubApiClient.getWorkflowJobs(owner, repo, runId);

            // === STRATEGY 1: Try to download complete ZIP logs ===
            log.info("📥 Step 1: Attempting ZIP download...");
            String zipLogs = gitHubApiClient.downloadWorkflowLogsZip(owner, repo, runId);

            // === STRATEGY 2: If ZIP fails, fetch logs job by job ===
            StringBuilder jobByJobLogs = new StringBuilder();
            if (zipLogs == null || zipLogs.isEmpty()) {
                log.info("⚠️  ZIP download failed or empty. Fetching logs JOB BY JOB...");

                if (jobs != null && !jobs.isEmpty()) {
                    int jobCount = 0;
                    for (Map<String, Object> job : jobs) {
                        jobCount++;
                        Number jobIdNum = (Number) job.get("id");
                        Long jobId = jobIdNum.longValue();
                        String jobName = (String) job.get("name");

                        log.info("📄 [{}/{}] Fetching logs for job: {} (ID: {})",
                                jobCount, jobs.size(), jobName, jobId);

                        String jobLog = gitHubApiClient.getJobLogs(owner, repo, jobId);

                        if (jobLog != null && !jobLog.isEmpty()) {
                            jobByJobLogs.append("\n\n");
                            jobByJobLogs.append("═".repeat(80)).append("\n");
                            jobByJobLogs.append("📄 JOB #").append(jobCount).append(": ").append(jobName).append("\n");
                            jobByJobLogs.append("    Job ID: ").append(jobId)
                                    .append(" | Status: ").append(job.get("conclusion")).append("\n");
                            jobByJobLogs.append("    Started: ").append(job.get("started_at"))
                                    .append(" | Completed: ").append(job.get("completed_at")).append("\n");
                            jobByJobLogs.append("═".repeat(80)).append("\n\n");
                            jobByJobLogs.append(jobLog);

                            log.info("✅ Job {} logs collected: {} characters", jobName, jobLog.length());
                        } else {
                            log.warn("⚠️  Job {} logs unavailable", jobId);
                            jobByJobLogs.append("\n\n⚠️  Logs not available for this job\n");
                        }
                    }
                    log.info("✅ Job-by-job collection complete: {} jobs, {} total characters",
                            jobCount, jobByJobLogs.length());
                }
            }

            // Build complete log document
            StringBuilder allLogs = new StringBuilder();

            // === HEADER ===
            allLogs.append("╔").append("═".repeat(70)).append("╗\n");
            allLogs.append("║        🚀 GITHUB ACTIONS WORKFLOW RUN SUMMARY 🚀").append(" ".repeat(17)).append("║\n");
            allLogs.append("╚").append("═".repeat(70)).append("╝\n\n");

            allLogs.append("📌 Run ID: ").append(runId).append("\n");
            allLogs.append("📦 Repository: ").append(owner).append("/").append(repo).append("\n");
            allLogs.append("⚙️  Workflow: ").append(workflowRun.get("name")).append("\n");
            allLogs.append("📊 Status: ").append(workflowRun.get("status")).append("\n");
            allLogs.append("✅ Conclusion: ").append(workflowRun.get("conclusion")).append("\n");
            allLogs.append("🌿 Branch: ").append(extractFromMap(workflowRun, "head_branch")).append("\n");
            allLogs.append("💾 Commit: ").append(extractFromMap(workflowRun, "head_sha")).append("\n");
            allLogs.append("🎯 Event: ").append(workflowRun.get("event")).append("\n");
            allLogs.append("👤 Author: ").append(extractAuthor(workflowRun)).append("\n");
            allLogs.append("🕐 Started: ").append(workflowRun.get("created_at")).append("\n");
            allLogs.append("🕐 Completed: ").append(workflowRun.get("updated_at")).append("\n");
            allLogs.append("⏱️  Duration: ").append(calculateDuration(workflowRun)).append(" seconds\n");
            allLogs.append("🔗 URL: ").append(workflowRun.get("html_url")).append("\n\n");

            // === JOBS SUMMARY ===
            allLogs.append("╔").append("═".repeat(70)).append("╗\n");
            allLogs.append("║                    📋 JOBS SUMMARY").append(" ".repeat(33)).append("║\n");
            allLogs.append("╚").append("═".repeat(70)).append("╝\n\n");

            if (jobs != null && !jobs.isEmpty()) {
                int jobNum = 1;
                for (Map<String, Object> job : jobs) {
                    allLogs.append("JOB #").append(jobNum++).append(": ").append(job.get("name")).append("\n");
                    allLogs.append("  ├─ Status: ").append(job.get("status")).append("\n");
                    allLogs.append("  ├─ Conclusion: ").append(job.get("conclusion")).append("\n");
                    allLogs.append("  ├─ Started: ").append(job.get("started_at")).append("\n");
                    allLogs.append("  └─ Completed: ").append(job.get("completed_at")).append("\n");

                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> steps = (List<Map<String, Object>>) job.get("steps");
                    if (steps != null && !steps.isEmpty()) {
                        allLogs.append("  └─ Steps:\n");
                        for (Map<String, Object> step : steps) {
                            allLogs.append("     ├─ ").append(step.get("name"))
                                    .append(" → ").append(step.get("conclusion")).append("\n");
                        }
                    }
                    allLogs.append("\n");
                }
            }

            // === COMPLETE LOGS (ZIP or job-by-job) ===
            if (zipLogs != null && !zipLogs.isEmpty()) {
                allLogs.append("\n\n╔").append("═".repeat(70)).append("╗\n");
                allLogs.append("║    🔍 COMPLETE WORKFLOW LOGS (from ZIP) 🔍").append(" ".repeat(25)).append("║\n");
                allLogs.append("╚").append("═".repeat(70)).append("╝\n\n");
                allLogs.append(zipLogs);
            } else if (jobByJobLogs.length() > 0) {
                allLogs.append("\n\n╔").append("═".repeat(70)).append("╗\n");
                allLogs.append("║    🔍 COMPLETE JOB LOGS (Fetched Individually) 🔍").append(" ".repeat(17)).append("║\n");
                allLogs.append("╚").append("═".repeat(70)).append("╝\n\n");
                allLogs.append(jobByJobLogs);
            } else {
                allLogs.append("\n\n⚠️  WARNING: No detailed logs available.\n");
                allLogs.append("This can happen if:\n");
                allLogs.append("  - Logs have expired (GitHub retention period)\n");
                allLogs.append("  - Workflow is still running\n");
                allLogs.append("  - Insufficient permissions on the GitHub token\n\n");
                allLogs.append("✅ Job summaries and metadata are still captured above.\n");
            }

            log.info("✅ FINAL: GitHub logs collected successfully: {} total characters", allLogs.length());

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

    private String extractFromMap(Map<String, Object> map, String key) {
        Object value = map.get(key);
        return value != null ? value.toString() : "unknown";
    }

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

    private LogDocument collectLogsFallback(String owner, String repo, Long runId, Exception e) {
        log.error("Circuit breaker fallback triggered for GitHub: {}/{} - {}", owner, repo, runId, e);
        throw new ApiConnectionException("GitHub",
                String.format("/repos/%s/%s/actions/runs/%d", owner, repo, runId),
                "Service temporarily unavailable", e);
    }
}
