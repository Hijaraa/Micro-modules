package com.safeops.logcollector.integration.github;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

/**
 * Client for GitHub API interactions using WebClient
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
     * Get workflow run logs (download URL)
     */
    public String getWorkflowLogs(String owner, String repo, Long runId) {
        String url = String.format("%s/repos/%s/%s/actions/runs/%d/logs",
                appProperties.getGithub().getApiUrl(),
                owner,
                repo,
                runId);

        log.info("Fetching GitHub workflow logs: {}", url);

        // GitHub returns a redirect URL for logs
        // We need to follow the redirect and download
        try {
            return webClient.get()
                    .uri(url)
                    .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                    .header("Accept", "application/vnd.github+json")
                    .retrieve()
                    .bodyToMono(String.class)
                    .onErrorResume(e -> {
                        log.warn("Failed to fetch workflow logs: {}", e.getMessage());
                        return Mono.just("(Logs unavailable - may require download from GitHub UI)");
                    })
                    .block();
        } catch (Exception e) {
            log.warn("Failed to download logs: {}", e.getMessage());
            return "(Logs unavailable)";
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

            log.info("GitHub authenticated as: {}", response.get("login"));
            return true;
        } catch (Exception e) {
            log.error("Failed to authenticate with GitHub", e);
            return false;
        }
    }
}