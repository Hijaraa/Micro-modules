package com.safeops.logcollector.integration.github;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Enhanced GitHub API Client with better log fetching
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
                .headers(this::addGitHubHeaders)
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
                .headers(this::addGitHubHeaders)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

        if (response != null && response.containsKey("jobs")) {
            return (List<Map<String, Object>>) response.get("jobs");
        }
        return List.of();
    }

    /**
     * Download complete workflow logs as ZIP and extract
     */
    /**
     * Download complete workflow logs as ZIP and extract
     */
    public String downloadWorkflowLogsZip(String owner, String repo, Long runId) {
        String url = String.format("%s/repos/%s/%s/actions/runs/%d/logs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                runId);

        log.info("📥 Downloading GitHub workflow logs (ZIP): {}", url);

        try {
            // GitHub returns 302 redirect to actual ZIP file
            // We need to follow redirects manually
            Mono<byte[]> zipDataMono = webClient.get()
                    .uri(url)
                    .headers(this::addGitHubHeaders)
                    .exchangeToMono(response -> {
                        if (response.statusCode().is3xxRedirection()) {
                            // Follow redirect
                            String redirectUrl = response.headers().asHttpHeaders().getLocation().toString();
                            log.info("📍 Following redirect to: {}", redirectUrl);

                            // Download from redirect URL (no auth needed for S3)
                            return WebClient.create()
                                    .get()
                                    .uri(redirectUrl)
                                    .retrieve()
                                    .bodyToMono(byte[].class);
                        } else if (response.statusCode().is2xxSuccessful()) {
                            return response.bodyToMono(byte[].class);
                        } else {
                            log.warn("⚠️  Unexpected status: {}", response.statusCode());
                            return Mono.empty();
                        }
                    });

            byte[] zipData = zipDataMono.block();

            if (zipData == null || zipData.length == 0) {
                log.warn("⚠️  No ZIP data received - logs may be unavailable");
                return null;
            }

            log.info("✅ ZIP downloaded successfully: {} bytes", zipData.length);

            // Extract all logs from ZIP
            return extractLogsFromZip(zipData);

        } catch (Exception e) {
            log.error("❌ Failed to download workflow logs", e);
            return null;
        }
    }

    /**
     * Extract logs from ZIP file
     */
    /**
     * Extract logs from ZIP file
     */
    private String extractLogsFromZip(byte[] zipData) {
        StringBuilder allLogs = new StringBuilder();

        try (ZipInputStream zipInputStream = new ZipInputStream(
                new java.io.ByteArrayInputStream(zipData))) {

            ZipEntry entry;
            int fileCount = 0;

            while ((entry = zipInputStream.getNextEntry()) != null) {
                if (!entry.isDirectory()) {
                    String fileName = entry.getName();
                    fileCount++;
                    log.info("📄 Extracting file {}: {}", fileCount, fileName);

                    // Read file content
                    ByteArrayOutputStream entryOutputStream = new ByteArrayOutputStream();
                    byte[] buffer = new byte[8192];
                    int bytesRead;

                    while ((bytesRead = zipInputStream.read(buffer)) != -1) {
                        entryOutputStream.write(buffer, 0, bytesRead);
                    }

                    String content = entryOutputStream.toString(StandardCharsets.UTF_8);

                    // Add to combined logs with nice separator
                    allLogs.append("\n\n");
                    allLogs.append("╔").append("═".repeat(78)).append("╗\n");
                    allLogs.append("║ 📄 ").append(fileName);
                    // Pad to 78 chars
                    int padding = 74 - fileName.length();
                    if (padding > 0) {
                        allLogs.append(" ".repeat(padding));
                    }
                    allLogs.append("║\n");
                    allLogs.append("╚").append("═".repeat(78)).append("╝\n\n");
                    allLogs.append(content);
                }
                zipInputStream.closeEntry();
            }

            log.info("✅ Extracted {} files, {} total characters from ZIP", fileCount, allLogs.length());
            return allLogs.toString();

        } catch (IOException e) {
            log.error("❌ Failed to extract ZIP", e);
            return null;
        }
    }

    /**
     * Get individual job logs (fallback method)
     */
    public String getJobLogs(String owner, String repo, Long jobId) {
        String url = String.format("%s/repos/%s/%s/actions/jobs/%d/logs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                jobId);

        log.info("📄 Fetching individual job logs: {}", url);

        try {
            return webClient.get()
                    .uri(url)
                    .headers(this::addGitHubHeaders)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();
        } catch (WebClientResponseException e) {
            log.warn("⚠️  Job logs unavailable (HTTP {}): {}",
                    e.getStatusCode().value(), e.getMessage());
            return null;
        } catch (Exception e) {
            log.error("Failed to fetch job logs", e);
            return null;
        }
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
                .headers(this::addGitHubHeaders)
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

        return webClient.get()
                .uri(url)
                .headers(this::addGitHubHeaders)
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
                    .headers(this::addGitHubHeaders)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            log.info("✅ GitHub authenticated as: {}", response.get("login"));
            return true;
        } catch (Exception e) {
            log.error("❌ Failed to authenticate with GitHub", e);
            return false;
        }
    }

    /**
     * Add common GitHub headers
     */
    private void addGitHubHeaders(HttpHeaders headers) {
        headers.add("Authorization", "Bearer " + appProperties.getGithub().getToken());
        headers.add("Accept", "application/vnd.github+json");
        headers.add("X-GitHub-Api-Version", "2022-11-28");
    }
}