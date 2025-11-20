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

            // Get workflow jobs
            List<Map<String, Object>> jobs = gitHubApiClient.getWorkflowJobs(owner, repo, runId);

            // Build summary header
            StringBuilder allLogs = new StringBuilder();
            allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
            allLogs.append("║        🚀 GITHUB ACTIONS WORKFLOW RUN SUMMARY 🚀                 ║\n");
            allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n\n");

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
            allLogs.append("🔗 URL: ").append(workflowRun.get("html_url")).append("\n");
            allLogs.append("\n");

            // Add jobs summary
            allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
            allLogs.append("║                    📋 JOBS SUMMARY                               ║\n");
            allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n\n");

            if (jobs != null && !jobs.isEmpty()) {
                int jobNum = 1;
                for (Map<String, Object> job : jobs) {
                    allLogs.append(String.format("JOB #%d: %s\n", jobNum++, job.get("name")));
                    allLogs.append("  ├─ Status: ").append(job.get("status")).append("\n");
                    allLogs.append("  ├─ Conclusion: ").append(job.get("conclusion")).append("\n");
                    allLogs.append("  ├─ Started: ").append(job.get("started_at")).append("\n");
                    allLogs.append("  └─ Completed: ").append(job.get("completed_at")).append("\n");

                    // Add steps if available
                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> steps = (List<Map<String, Object>>) job.get("steps");
                    if (steps != null && !steps.isEmpty()) {
                        allLogs.append("  └─ Steps:\n");
                        for (int i = 0; i < steps.size(); i++) {
                            Map<String, Object> step = steps.get(i);
                            String prefix = (i == steps.size() - 1) ? "     └─" : "     ├─";
                            allLogs.append(prefix).append(" ")
                                    .append(step.get("name"))
                                    .append(" → ")
                                    .append(step.get("conclusion"))
                                    .append("\n");
                        }
                    }
                    allLogs.append("\n");
                }
            } else {
                allLogs.append("⚠️  No jobs found for this workflow run\n\n");
            }

            // ========== CRITICAL: FETCH COMPLETE LOGS ==========

            // Try ZIP download first
            log.info("📥 Step 1: Attempting ZIP download...");
            String zipLogs = gitHubApiClient.downloadCompleteWorkflowLogs(owner, repo, runId);

            boolean hasZipLogs = zipLogs != null &&
                    !zipLogs.contains("not available") &&
                    !zipLogs.contains("unavailable") &&
                    !zipLogs.contains("expired") &&
                    zipLogs.length() > 1000;

            if (hasZipLogs) {
                log.info("✅ ZIP logs successfully downloaded: {} characters", zipLogs.length());
                allLogs.append(zipLogs);
            } else {
                // ZIP failed - Fetch job by job (THIS IS THE FIX!)
                log.warn("⚠️  ZIP download failed or empty. Fetching logs JOB BY JOB...");

                if (jobs != null && !jobs.isEmpty()) {
                    allLogs.append("\n");
                    allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
                    allLogs.append("║    🔍 COMPLETE JOB LOGS (Fetched Individually) 🔍               ║\n");
                    allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n\n");

                    int totalJobsProcessed = 0;
                    int totalCharsCollected = 0;

                    for (int i = 0; i < jobs.size(); i++) {
                        Map<String, Object> job = jobs.get(i);
                        Number jobIdNum = (Number) job.get("id");
                        Long jobId = jobIdNum.longValue();
                        String jobName = (String) job.get("name");
                        String jobConclusion = (String) job.get("conclusion");

                        log.info("📄 [{}/{}] Fetching logs for job: {} (ID: {})",
                                i + 1, jobs.size(), jobName, jobId);

                        allLogs.append("\n");
                        allLogs.append("═══════════════════════════════════════════════════════════════════\n");
                        allLogs.append(String.format("📄 JOB #%d: %s\n", i + 1, jobName));
                        allLogs.append(String.format("    Job ID: %d | Status: %s\n", jobId, jobConclusion));
                        allLogs.append(String.format("    Started: %s | Completed: %s\n",
                                job.get("started_at"), job.get("completed_at")));
                        allLogs.append("═══════════════════════════════════════════════════════════════════\n\n");

                        // Fetch individual job logs
                        String jobLogs = gitHubApiClient.getJobLogs(owner, repo, jobId);

                        if (jobLogs != null && !jobLogs.contains("unavailable") && jobLogs.length() > 50) {
                            allLogs.append(jobLogs);
                            allLogs.append("\n\n");
                            totalCharsCollected += jobLogs.length();
                            totalJobsProcessed++;
                            log.info("✅ Job logs collected: {} characters", jobLogs.length());
                        } else {
                            allLogs.append("⚠️  Logs not available for this job\n\n");
                            log.warn("⚠️  Job {} logs unavailable", jobId);
                        }
                    }

                    allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
                    allLogs.append(String.format("║  ✅ Summary: %d/%d jobs processed | %d characters collected    ║\n",
                            totalJobsProcessed, jobs.size(), totalCharsCollected));
                    allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n");

                    log.info("✅ Job-by-job collection complete: {} jobs, {} total characters",
                            totalJobsProcessed, totalCharsCollected);

                } else {
                    allLogs.append("\n⚠️  No jobs available to fetch logs from.\n");
                    allLogs.append("View logs at: ").append(workflowRun.get("html_url")).append("\n");
                    log.warn("⚠️  No jobs available for workflow {}", runId);
                }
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

            log.info("✅ FINAL: GitHub logs collected successfully: {} total characters", allLogs.length());
            return logCollectorService.storeLogFromApi(logDocument);

        } catch (Exception e) {
            log.error("❌ Failed to collect GitHub workflow logs: {}/{} - {}", owner, repo, runId, e);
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
