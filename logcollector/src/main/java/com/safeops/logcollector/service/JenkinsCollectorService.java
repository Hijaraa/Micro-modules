package com.safeops.logcollector.service;

import com.safeops.logcollector.config.AppProperties;
import com.safeops.logcollector.exception.ApiConnectionException;
import com.safeops.logcollector.integration.jenkins.JenkinsApiClient;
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
 * Service for collecting logs from Jenkins
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class JenkinsCollectorService {

    private final AppProperties appProperties;
    private final JenkinsApiClient jenkinsApiClient;
    private final LogCollectorService logCollectorService;

    /**
     * Collect logs from a specific Jenkins build
     */
    @CircuitBreaker(name = "jenkinsApi", fallbackMethod = "collectLogsFallback")
    @Retry(name = "jenkinsApi")
    public LogDocument collectBuildLogs(String jobName, Integer buildNumber) {
        try {
            log.info("Collecting logs for Jenkins build: {} - {}", jobName, buildNumber);

            // Get build details
            Map<String, Object> buildInfo = jenkinsApiClient.getBuildInfo(jobName, buildNumber);

            // Get console output
            String consoleOutput = jenkinsApiClient.getConsoleOutput(jobName, buildNumber);

            // Extract build information
            String result = (String) buildInfo.getOrDefault("result", "UNKNOWN");
            Boolean building = (Boolean) buildInfo.getOrDefault("building", false);
            Long timestamp = ((Number) buildInfo.getOrDefault("timestamp", 0L)).longValue();
            Long duration = ((Number) buildInfo.getOrDefault("duration", 0L)).longValue();
            String url = (String) buildInfo.getOrDefault("url", "");

            // Build log document
            LogDocument logDocument = LogDocument.builder()
                    .logId(jobName + "-" + buildNumber)
                    .platform(LogDocument.Platform.JENKINS)
                    .repository(jobName)
                    .branch("N/A")
                    .commit("N/A")
                    .author("Jenkins")
                    .status(mapJenkinsStatus(result, building))
                    .workflowName(jobName)
                    .jobName("Build #" + buildNumber)
                    .rawLog(consoleOutput)
                    .duration(duration / 1000) // Convert to seconds
                    .startedAt(toLocalDateTime(timestamp))
                    .completedAt(toLocalDateTime(timestamp + duration))
                    .triggeredBy("jenkins")
                    .metadata(buildMetadata(buildInfo, jobName, buildNumber))
                    .build();

            return logCollectorService.storeLogFromApi(logDocument);

        } catch (Exception e) {
            log.error("Failed to collect Jenkins build logs: {} - {}", jobName, buildNumber, e);
            throw new ApiConnectionException("Jenkins",
                    "/job/" + jobName + "/" + buildNumber,
                    e.getMessage(), e);
        }
    }

    /**
     * Collect logs from recent builds
     */
    public List<LogDocument> collectRecentBuilds(String jobName, int limit) {
        try {
            log.info("Collecting recent builds for job: {}", jobName);

            List<Map<String, Object>> builds = jenkinsApiClient.getRecentBuilds(jobName, limit);

            return builds.stream()
                    .map(build -> {
                        try {
                            Integer buildNumber = ((Number) build.get("number")).intValue();
                            return collectBuildLogs(jobName, buildNumber);
                        } catch (Exception e) {
                            log.error("Failed to collect logs for build: {}", build.get("number"), e);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("Failed to collect recent builds for job: {}", jobName, e);
            throw new ApiConnectionException("Jenkins",
                    "/job/" + jobName + "/api/json",
                    e.getMessage(), e);
        }
    }

    /**
     * Get list of all jobs
     */
    public List<String> getAllJobs() {
        try {
            return jenkinsApiClient.getAllJobs();
        } catch (Exception e) {
            log.error("Failed to get all Jenkins jobs", e);
            throw new ApiConnectionException("Jenkins", "/api/json", e.getMessage(), e);
        }
    }

    /**
     * Get latest build for a job
     */
    public LogDocument collectLatestBuild(String jobName) {
        try {
            Map<String, Object> jobInfo = jenkinsApiClient.getJobInfo(jobName);

            @SuppressWarnings("unchecked")
            Map<String, Object> lastBuild = (Map<String, Object>) jobInfo.get("lastBuild");

            if (lastBuild == null) {
                throw new ApiConnectionException("Jenkins",
                        "/job/" + jobName,
                        "No builds found for job");
            }

            Integer buildNumber = ((Number) lastBuild.get("number")).intValue();
            return collectBuildLogs(jobName, buildNumber);

        } catch (Exception e) {
            log.error("Failed to collect latest build for job: {}", jobName, e);
            throw new ApiConnectionException("Jenkins",
                    "/job/" + jobName + "/lastBuild",
                    e.getMessage(), e);
        }
    }

    /**
     * Map Jenkins result to LogStatus
     */
    private LogDocument.LogStatus mapJenkinsStatus(String result, Boolean building) {
        if (building != null && building) {
            return LogDocument.LogStatus.RUNNING;
        }

        if (result == null) {
            return LogDocument.LogStatus.UNKNOWN;
        }

        return switch (result.toUpperCase()) {
            case "SUCCESS" -> LogDocument.LogStatus.SUCCESS;
            case "FAILURE" -> LogDocument.LogStatus.FAILURE;
            case "ABORTED" -> LogDocument.LogStatus.CANCELLED;
            case "UNSTABLE" -> LogDocument.LogStatus.FAILURE;
            case "NOT_BUILT" -> LogDocument.LogStatus.SKIPPED;
            default -> LogDocument.LogStatus.UNKNOWN;
        };
    }

    /**
     * Build metadata map
     */
    private Map<String, Object> buildMetadata(Map<String, Object> buildInfo, String jobName, Integer buildNumber) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("jenkins_job_name", jobName);
        metadata.put("jenkins_build_number", buildNumber);
        metadata.put("jenkins_url", buildInfo.getOrDefault("url", ""));
        metadata.put("jenkins_result", buildInfo.getOrDefault("result", "UNKNOWN"));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> actions = (List<Map<String, Object>>) buildInfo.get("actions");
        if (actions != null) {
            for (Map<String, Object> action : actions) {
                if (action.containsKey("causes")) {
                    metadata.put("causes", action.get("causes"));
                }
            }
        }

        return metadata;
    }

    /**
     * Convert timestamp to LocalDateTime
     */
    private LocalDateTime toLocalDateTime(Long timestamp) {
        if (timestamp == null || timestamp == 0) return null;
        return LocalDateTime.ofInstant(
                java.time.Instant.ofEpochMilli(timestamp),
                ZoneId.systemDefault()
        );
    }

    /**
     * Fallback method for circuit breaker
     */
    private LogDocument collectLogsFallback(String jobName, Integer buildNumber, Exception e) {
        log.error("Circuit breaker fallback triggered for Jenkins: {} - {}", jobName, buildNumber, e);
        throw new ApiConnectionException("Jenkins",
                "/job/" + jobName + "/" + buildNumber,
                "Service temporarily unavailable", e);
    }
}