package com.safeops.logcollector.integration.gitlab;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

/**
 * Client for GitLab API interactions using WebClient
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GitLabApiClient {

    private final AppProperties appProperties;
    private final WebClient webClient;

    /**
     * Get pipeline details
     */
    public Map<String, Object> getPipeline(Long projectId, Long pipelineId) {
        String url = String.format("%s/projects/%d/pipelines/%d",
                appProperties.getGitlab().getApiUrl(),
                projectId,
                pipelineId);

        log.info("Fetching GitLab pipeline: {}", url);

        return webClient.get()
                .uri(url)
                .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                .retrieve()
                .bodyToMono(Map.class)
                .onErrorResume(e -> {
                    log.error("Failed to fetch pipeline: {}", e.getMessage());
                    return Mono.empty();
                })
                .block();
    }

    /**
     * Get project details
     */
    public Map<String, Object> getProject(Long projectId) {
        String url = String.format("%s/projects/%d",
                appProperties.getGitlab().getApiUrl(),
                projectId);

        log.info("Fetching GitLab project: {}", url);

        return webClient.get()
                .uri(url)
                .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                .retrieve()
                .bodyToMono(Map.class)
                .block();
    }

    /**
     * Get jobs for a pipeline
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getJobsForPipeline(Long projectId, Long pipelineId) {
        String url = String.format("%s/projects/%d/pipelines/%d/jobs",
                appProperties.getGitlab().getApiUrl(),
                projectId,
                pipelineId);

        log.info("Fetching GitLab jobs: {}", url);

        return webClient.get()
                .uri(url)
                .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                .retrieve()
                .bodyToMono(List.class)
                .block();
    }

    /**
     * Get job trace (logs)
     */
    public String getJobTrace(Long projectId, Long jobId) {
        String url = String.format("%s/projects/%d/jobs/%d/trace",
                appProperties.getGitlab().getApiUrl(),
                projectId,
                jobId);

        log.info("Fetching GitLab job trace: {}", url);

        return webClient.get()
                .uri(url)
                .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                .retrieve()
                .bodyToMono(String.class)
                .onErrorResume(e -> {
                    log.warn("Failed to fetch job trace: {}", e.getMessage());
                    return Mono.just("(Log unavailable)");
                })
                .block();
    }

    /**
     * Get recent pipelines for a project
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getRecentPipelines(Long projectId, int limit) {
        String url = String.format("%s/projects/%d/pipelines?per_page=%d&order_by=id&sort=desc",
                appProperties.getGitlab().getApiUrl(),
                projectId,
                limit);

        log.info("Fetching recent GitLab pipelines: {}", url);

        return webClient.get()
                .uri(url)
                .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                .retrieve()
                .bodyToMono(List.class)
                .block();
    }

    /**
     * Check if client is authenticated
     */
    public boolean isAuthenticated() {
        try {
            String url = appProperties.getGitlab().getApiUrl() + "/user";

            Map<String, Object> response = webClient.get()
                    .uri(url)
                    .header("PRIVATE-TOKEN", appProperties.getGitlab().getToken())
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            log.info("GitLab authenticated as: {}", response.get("username"));
            return true;
        } catch (Exception e) {
            log.error("Failed to authenticate with GitLab", e);
            return false;
        }
    }
}
