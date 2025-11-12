package com.safeops.logcollector.integration.github;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.kohsuke.github.GitHub;
import org.kohsuke.github.GitHubBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.io.IOException;

/**
 * Client for GitHub API interactions
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GitHubApiClient {

    private final AppProperties appProperties;
    private final WebClient webClient;

    private GitHub gitHubClient;

    /**
     * Get authenticated GitHub client
     */
    public GitHub getGitHubClient() throws IOException {
        if (gitHubClient == null) {
            log.info("Initializing GitHub API client");

            String token = appProperties.getGithub().getToken();

            if (token == null || token.isEmpty()) {
                log.warn("GitHub token not configured, using anonymous access");
                gitHubClient = GitHub.connectAnonymously();
            } else {
                gitHubClient = new GitHubBuilder()
                        .withOAuthToken(token)
                        .build();
            }

            log.info("GitHub API client initialized successfully");
        }

        return gitHubClient;
    }

    /**
     * Download logs from URL
     */
    public String downloadLogs(String logsUrl) {
        try {
            log.info("Downloading logs from: {}", logsUrl);

            return webClient.get()
                    .uri(logsUrl)
                    .header("Authorization", "Bearer " + appProperties.getGithub().getToken())
                    .header("Accept", "application/vnd.github+json")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

        } catch (Exception e) {
            log.error("Failed to download logs from {}", logsUrl, e);
            throw new RuntimeException("Failed to download GitHub logs", e);
        }
    }

    /**
     * Check if client is authenticated
     */
    public boolean isAuthenticated() {
        try {
            GitHub client = getGitHubClient();
            return client.isCredentialValid();
        } catch (IOException e) {
            log.error("Failed to check GitHub authentication", e);
            return false;
        }
    }

    /**
     * Get rate limit information
     */
    public void logRateLimit() {
        try {
            GitHub client = getGitHubClient();
            var rateLimit = client.getRateLimit();

            log.info("GitHub API Rate Limit - Remaining: {}/{}, Reset at: {}",
                    rateLimit.getCore().getRemaining(),
                    rateLimit.getCore().getLimit(),
                    rateLimit.getCore().getResetDate());

        } catch (IOException e) {
            log.error("Failed to get rate limit info", e);
        }
    }
}