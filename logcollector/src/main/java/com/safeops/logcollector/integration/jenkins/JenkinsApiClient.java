package com.safeops.logcollector.integration.jenkins;

import com.safeops.logcollector.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Client for Jenkins API interactions
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JenkinsApiClient {

    private final AppProperties appProperties;
    private final WebClient webClient;

    /**
     * Get build info
     */
    public Map<String, Object> getBuildInfo(String jobName, Integer buildNumber) {
        String url = String.format("%s/job/%s/%d/api/json",
                appProperties.getJenkins().getUrl(),
                jobName,
                buildNumber);

        log.info("Fetching Jenkins build info: {}", url);

        return webClient.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(
                        appProperties.getJenkins().getUsername(),
                        appProperties.getJenkins().getToken()))
                .retrieve()
                .bodyToMono(Map.class)
                .block();
    }

    /**
     * Get console output
     */
    public String getConsoleOutput(String jobName, Integer buildNumber) {
        String url = String.format("%s/job/%s/%d/consoleText",
                appProperties.getJenkins().getUrl(),
                jobName,
                buildNumber);

        log.info("Fetching Jenkins console output: {}", url);

        return webClient.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(
                        appProperties.getJenkins().getUsername(),
                        appProperties.getJenkins().getToken()))
                .retrieve()
                .bodyToMono(String.class)
                .block();
    }

    /**
     * Get recent builds for a job
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getRecentBuilds(String jobName, int limit) {
        String url = String.format("%s/job/%s/api/json?tree=builds[number,result,timestamp,duration,url]{0,%d}",
                appProperties.getJenkins().getUrl(),
                jobName,
                limit);

        log.info("Fetching recent Jenkins builds: {}", url);

        Map<String, Object> response = webClient.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(
                        appProperties.getJenkins().getUsername(),
                        appProperties.getJenkins().getToken()))
                .retrieve()
                .bodyToMono(Map.class)
                .block();

        return (List<Map<String, Object>>) response.get("builds");
    }

    /**
     * Get job info
     */
    public Map<String, Object> getJobInfo(String jobName) {
        String url = String.format("%s/job/%s/api/json",
                appProperties.getJenkins().getUrl(),
                jobName);

        log.info("Fetching Jenkins job info: {}", url);

        return webClient.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(
                        appProperties.getJenkins().getUsername(),
                        appProperties.getJenkins().getToken()))
                .retrieve()
                .bodyToMono(Map.class)
                .block();
    }

    /**
     * Get all jobs
     */
    @SuppressWarnings("unchecked")
    public List<String> getAllJobs() {
        String url = String.format("%s/api/json?tree=jobs[name]",
                appProperties.getJenkins().getUrl());

        log.info("Fetching all Jenkins jobs");

        Map<String, Object> response = webClient.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(
                        appProperties.getJenkins().getUsername(),
                        appProperties.getJenkins().getToken()))
                .retrieve()
                .bodyToMono(Map.class)
                .block();

        List<Map<String, Object>> jobs = (List<Map<String, Object>>) response.get("jobs");

        return jobs.stream()
                .map(job -> (String) job.get("name"))
                .toList();
    }

    /**
     * Check if Jenkins is accessible
     */
    public boolean isAccessible() {
        try {
            String url = appProperties.getJenkins().getUrl() + "/api/json";

            webClient.get()
                    .uri(url)
                    .headers(headers -> headers.setBasicAuth(
                            appProperties.getJenkins().getUsername(),
                            appProperties.getJenkins().getToken()))
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            return true;
        } catch (Exception e) {
            log.error("Jenkins not accessible", e);
            return false;
        }
    }
}