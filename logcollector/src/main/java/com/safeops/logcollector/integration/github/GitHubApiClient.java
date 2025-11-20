package com.safeops.logcollector.integration.github;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.io.*;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Client for GitHub API interactions using WebClient
 * Downloads complete logs as ZIP files
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GitHubApiClient {

    private final AppProperties appProperties;
    private final WebClient webClient;

    /**
     * Get workflow run details
     */
    public Map<String, Object> getWorkflowRun(String owner, String repo, Long runId) {
        String url = String.format("%s/repos/%s/%s/actions/runs/%d",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                runId);

        log.info("Fetching GitHub workflow run: {}", url);

        return webClient.get()
                .uri(url)
                .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                .header("Accept", "application/vnd.github+json")
                .header("X-GitHub-Api-Version", "2022-11-28")
                .retrieve()
                .bodyToMono(Map.class)
                .onErrorResume(e -> {
                    log.error("Failed to fetch workflow run: {}", e.getMessage());
                    return Mono.empty();
                })
                .block();
    }

    /**
     * Get workflow jobs
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getWorkflowJobs(String owner, String repo, Long runId) {
        String url = String.format("%s/repos/%s/%s/actions/runs/%d/jobs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                runId);

        log.info("Fetching GitHub workflow jobs: {}", url);

        Map<String, Object> response = webClient.get()
                .uri(url)
                .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                .header("Accept", "application/vnd.github+json")
                .header("X-GitHub-Api-Version", "2022-11-28")
                .retrieve()
                .bodyToMono(Map.class)
                .block();

        if (response != null && response.containsKey("jobs")) {
            return (List<Map<String, Object>>) response.get("jobs");
        }
        return List.of();
    }

    /**
     * Get logs for a specific job
     * GitHub provides job logs directly without needing ZIP download
     */
    public String getJobLogs(String owner, String repo, Long jobId) {
        String url = String.format("%s/repos/%s/%s/actions/jobs/%d/logs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                jobId);

        log.info("Fetching GitHub job logs: {}", url);

        try {
            String logs = webClient.get()
                    .uri(url)
                    .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                    .header("Accept", "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", "2022-11-28")
                    .retrieve()
                    .bodyToMono(String.class)
                    .doOnError(error -> log.warn("Failed to fetch job {} logs: {}", jobId, error.getMessage()))
                    .onErrorReturn("(Job logs unavailable)")
                    .block();

            return logs != null ? logs : "(Job logs unavailable)";
        } catch (Exception e) {
            log.warn("Error fetching job {} logs: {}", jobId, e.getMessage());
            return "(Job logs unavailable)";
        }
    }

    /**
     * Download complete workflow logs as ZIP and extract all content
     * This gets ALL detailed logs from every step of every job
     */
    public String downloadCompleteWorkflowLogs(String owner, String repo, Long runId) {
        String url = String.format("%s/repos/%s/%s/actions/runs/%d/logs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                runId);

        log.info("Downloading complete GitHub workflow logs (ZIP): {}", url);

        try {
            // Download ZIP file containing all logs
            byte[] zipData = webClient.get()
                    .uri(url)
                    .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                    .header("Accept", "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", "2022-11-28")
                    .retrieve()
                    .bodyToMono(byte[].class)
                    .doOnError(error -> log.error("Error downloading logs: {}", error.getMessage()))
                    .onErrorResume(e -> {
                        log.warn("Failed to download logs: {}", e.getMessage());
                        return Mono.empty();
                    })
                    .block();

            if (zipData == null || zipData.length == 0) {
                log.warn("No log data received - workflow may still be running or logs expired");
                return "(Logs not available - workflow may still be running or logs have expired after 90 days)";
            }

            log.info("Successfully downloaded ZIP file: {} bytes", zipData.length);

            // Extract and parse all logs from ZIP
            return extractAllLogsFromZip(zipData);

        } catch (Exception e) {
            log.error("Failed to download workflow logs", e);
            return "(Failed to download logs: " + e.getMessage() + ")";
        }
    }

    /**
     * Extract all log files from ZIP and format them nicely
     */
    private String extractAllLogsFromZip(byte[] zipData) {
        StringBuilder allLogs = new StringBuilder();
        allLogs.append("\n");
        allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
        allLogs.append("║          🚀 COMPLETE GITHUB ACTIONS WORKFLOW LOGS 🚀             ║\n");
        allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n\n");

        int fileCount = 0;

        try (ByteArrayInputStream bais = new ByteArrayInputStream(zipData);
             ZipInputStream zis = new ZipInputStream(bais)) {

            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                if (!entry.isDirectory() && entry.getName().endsWith(".txt")) {
                    fileCount++;
                    String fileName = entry.getName();

                    log.info("Extracting log file {}: {} ({} bytes)",
                            fileCount, fileName, entry.getSize());

                    // Read the log content
                    String logContent = readZipEntry(zis);

                    // Format nicely with header
                    allLogs.append("\n");
                    allLogs.append("═══════════════════════════════════════════════════════════════════\n");
                    allLogs.append("📄 ").append(fileName).append("\n");
                    allLogs.append("═══════════════════════════════════════════════════════════════════\n");
                    allLogs.append(logContent);
                    allLogs.append("\n\n");
                }
                zis.closeEntry();
            }

            log.info("Successfully extracted {} log files from ZIP", fileCount);

            if (fileCount == 0) {
                return "(ZIP file downloaded but contained no log files)";
            }

            allLogs.append("\n");
            allLogs.append("╔══════════════════════════════════════════════════════════════════╗\n");
            allLogs.append("║  ✅ END OF LOGS - Total files extracted: ").append(String.format("%-26d", fileCount)).append("║\n");
            allLogs.append("╚══════════════════════════════════════════════════════════════════╝\n");

            return allLogs.toString();

        } catch (IOException e) {
            log.error("Failed to extract ZIP logs", e);
            return "(Failed to extract logs from ZIP: " + e.getMessage() + ")";
        }
    }

    /**
     * Read content from ZIP entry
     */
    private String readZipEntry(ZipInputStream zis) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        byte[] buffer = new byte[4096];
        int len;

        while ((len = zis.read(buffer)) > 0) {
            baos.write(buffer, 0, len);
        }

        return baos.toString("UTF-8");
    }

    /**
     * Get recent workflow runs
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getRecentWorkflowRuns(String owner, String repo, int limit) {
        String url = String.format("%s/repos/%s/%s/actions/runs?per_page=%d&status=completed",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                limit);

        log.info("Fetching recent GitHub workflow runs: {}", url);

        Map<String, Object> response = webClient.get()
                .uri(url)
                .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                .header("Accept", "application/vnd.github+json")
                .header("X-GitHub-Api-Version", "2022-11-28")
                .retrieve()
                .bodyToMono(Map.class)
                .block();

        if (response != null && response.containsKey("workflow_runs")) {
            return (List<Map<String, Object>>) response.get("workflow_runs");
        }
        return List.of();
    }

    /**
     * Get repository details
     */
    public Map<String, Object> getRepository(String owner, String repo) {
        String url = String.format("%s/repos/%s/%s",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo);

        log.info("Fetching GitHub repository: {}", url);

        return webClient.get()
                .uri(url)
                .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                .header("Accept", "application/vnd.github+json")
                .retrieve()
                .bodyToMono(Map.class)
                .block();
    }

    /**
     * Check if client is authenticated
     */
    public boolean isAuthenticated() {
        try {
            String url = appProperties.getGithub().getApiUrl() + "/user";

            Map<String, Object> response = webClient.get()
                    .uri(url)
                    .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                    .header("Accept", "application/vnd.github+json")
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (response != null && response.containsKey("login")) {
                log.info("✅ GitHub authenticated as: {}", response.get("login"));
                return true;
            }
            return false;
        } catch (Exception e) {
            log.error("❌ Failed to authenticate with GitHub", e);
            return false;
        }
    }
}