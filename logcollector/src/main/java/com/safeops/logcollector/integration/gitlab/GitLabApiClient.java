package com.safeops.logcollector.integration.gitlab;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.gitlab4j.api.GitLabApi;
import org.gitlab4j.api.GitLabApiException;
import org.springframework.stereotype.Component;

/**
 * Client for GitLab API interactions
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GitLabApiClient {

    private final AppProperties appProperties;

    private GitLabApi gitLabClient;

    /**
     * Get authenticated GitLab client
     */
    public GitLabApi getGitLabClient() {
        if (gitLabClient == null) {
            log.info("Initializing GitLab API client");

            String token = appProperties.getGitlab().getToken();
            String apiUrl = appProperties.getGitlab().getApiUrl();

            if (token == null || token.isEmpty()) {
                throw new IllegalStateException("GitLab token not configured");
            }

            gitLabClient = new GitLabApi(apiUrl, token);

            log.info("GitLab API client initialized successfully");
        }

        return gitLabClient;
    }

    /**
     * Check if client is authenticated
     */
    public boolean isAuthenticated() {
        try {
            GitLabApi client = getGitLabClient();
            client.getUserApi().getCurrentUser();
            return true;
        } catch (GitLabApiException e) {
            log.error("Failed to authenticate with GitLab", e);
            return false;
        }
    }

    /**
     * Get current user info
     */
    public void logCurrentUser() {
        try {
            GitLabApi client = getGitLabClient();
            var user = client.getUserApi().getCurrentUser();
            log.info("GitLab authenticated as: {} ({})", user.getName(), user.getUsername());
        } catch (GitLabApiException e) {
            log.error("Failed to get current user", e);
        }
    }
}