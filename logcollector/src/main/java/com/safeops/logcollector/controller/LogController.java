package com.safeops.logcollector.controller;

import com.safeops.logcollector.dto.request.LogUploadRequest;
import com.safeops.logcollector.dto.response.ApiResponse;
import com.safeops.logcollector.dto.response.LogResponse;
import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.service.GitHubCollectorService;
import com.safeops.logcollector.service.GitLabCollectorService;
import com.safeops.logcollector.service.JenkinsCollectorService;
import com.safeops.logcollector.service.LogCollectorService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * REST Controller for log collection operations
 */
@Slf4j
@RestController
@RequestMapping("/api/logs")
@RequiredArgsConstructor
@Tag(name = "Logs", description = "API de gestion des logs CI/CD")
@SecurityRequirement(name = "Bearer Authentication")  // 🔐 Toutes les routes nécessitent un token
public class LogController {

    private final LogCollectorService logCollectorService;
    private final GitHubCollectorService gitHubCollectorService;
    private final GitLabCollectorService gitLabCollectorService;
    private final JenkinsCollectorService jenkinsCollectorService;

    /**
     * Search logs with filters and pagination
     * All authenticated users can read logs
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> searchLogs(
            @RequestParam(required = false) LogDocument.Platform platform,
            @RequestParam(required = false) LogDocument.LogStatus status,
            @RequestParam(required = false) String repository,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") Sort.Direction direction
    ) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));
        Page<LogResponse> logs = logCollectorService.searchLogs(platform, status, repository, from, to, pageable);

        java.util.Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("items", logs.getContent());
        payload.put("total", logs.getTotalElements());
        payload.put("page", logs.getNumber());
        payload.put("size", logs.getSize());
        payload.put("hasNext", logs.hasNext());
        payload.put("hasPrevious", logs.hasPrevious());

        return ResponseEntity.ok(ApiResponse.success("Logs retrieved successfully", payload));
    }

    /**
     * Upload a log manually
     */
    /**
     * Upload log - USER, DEVELOPER, ADMIN can upload
     * VIEWER cannot upload
     */
    @PostMapping("/upload")
    @PreAuthorize("hasAnyRole('USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> uploadLog(@Valid @RequestBody LogUploadRequest request) {
        log.info("Received log upload request for repository: {}", request.getRepository());

        LogResponse response = logCollectorService.storeLog(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Log uploaded successfully", response));
    }

    /**
     * Get log by ID
     */
    /**
     * Get log by ID - All authenticated users can read
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> getLogById(@PathVariable String id) {
        log.info("Fetching log by ID: {}", id);

        LogResponse response = logCollectorService.getLogById(id);

        return ResponseEntity.ok(ApiResponse.success("Log retrieved successfully", response));
    }

    /**
     * Get log by external log ID - All authenticated users can read
     */
    @GetMapping("/external/{logId}")
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> getLogByLogId(@PathVariable String logId) {
        log.info("Fetching log by logId: {}", logId);

        LogResponse response = logCollectorService.getLogByLogId(logId);

        return ResponseEntity.ok(ApiResponse.success("Log retrieved successfully", response));
    }

    /**
     * Get logs by repository - All authenticated users can read
     */
    @GetMapping("/repository/{repository}")
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<LogResponse>>> getLogsByRepository(
            @PathVariable String repository,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        log.info("Fetching logs for repository: {}", repository);

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<LogResponse> logs = logCollectorService.getLogsByRepository(repository, pageable);

        return ResponseEntity.ok(ApiResponse.success(
                "Logs retrieved successfully",
                logs.getContent()));
    }

    /**
     * Get logs by platform - All authenticated users can read
     */
    @GetMapping("/platform/{platform}")
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<LogResponse>>> getLogsByPlatform(
            @PathVariable LogDocument.Platform platform) {

        log.info("Fetching logs for platform: {}", platform);

        List<LogResponse> logs = logCollectorService.getLogsByPlatform(platform);

        return ResponseEntity.ok(ApiResponse.success("Logs retrieved successfully", logs));
    }

    /**
     * Delete log by ID
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteLog(@PathVariable String id) {
        log.info("Deleting log: {}", id);

        logCollectorService.deleteLog(id);

        return ResponseEntity.ok(ApiResponse.success("Log deleted successfully", null));
    }

    // ========== GITHUB ENDPOINTS ==========

    /**
     * Collect logs from GitHub workflow run - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/github/{owner}/{repo}/{runId}")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> collectGitHubLogs(
            @PathVariable String owner,
            @PathVariable String repo,
            @PathVariable Long runId) {

        log.info("Collecting GitHub logs: {}/{} - {}", owner, repo, runId);

        LogDocument log = gitHubCollectorService.collectWorkflowRunLogs(owner, repo, runId);
        LogResponse response = LogResponse.fromEntity(log);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("GitHub logs collected successfully", response));
    }

    /**
     * Collect recent GitHub workflow runs
     */
    /**
     * Collect recent GitHub logs - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/github/{owner}/{repo}/recent")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<LogResponse>>> collectRecentGitHubLogs(
            @PathVariable String owner,
            @PathVariable String repo,
            @RequestParam(defaultValue = "10") int limit) {

        log.info("Collecting recent GitHub logs: {}/{}", owner, repo);

        List<LogDocument> logs = gitHubCollectorService.collectRecentWorkflowRuns(owner, repo, limit);
        List<LogResponse> responses = logs.stream()
                .map(LogResponse::fromEntity)
                .toList();

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("GitHub logs collected successfully", responses));
    }

    // ========== GITLAB ENDPOINTS ==========

    /**
     * Collect logs from GitLab pipeline - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/gitlab/{projectId}/{pipelineId}")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> collectGitLabLogs(
            @PathVariable Long projectId,
            @PathVariable Long pipelineId) {

        log.info("Collecting GitLab logs: {} - {}", projectId, pipelineId);

        LogDocument log = gitLabCollectorService.collectPipelineLogs(projectId, pipelineId); // LogController.java:176
        LogResponse response = LogResponse.fromEntity(log);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("GitLab logs collected successfully", response));
    }

    /**
     * Collect recent GitLab pipelines
     */
    /**
     * Collect recent GitLab logs - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/gitlab/{projectId}/recent")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<LogResponse>>> collectRecentGitLabLogs(
            @PathVariable Long projectId,
            @RequestParam(defaultValue = "10") int limit) {

        log.info("Collecting recent GitLab logs: {}", projectId);

        List<LogDocument> logs = gitLabCollectorService.collectRecentPipelines(projectId, limit);
        List<LogResponse> responses = logs.stream()
                .map(LogResponse::fromEntity)
                .toList();

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("GitLab logs collected successfully", responses));
    }

    // ========== JENKINS ENDPOINTS ==========

    /**
     * Collect logs from Jenkins build - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/jenkins/{jobName}/{buildNumber}")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<LogResponse>> collectJenkinsLogs(
            @PathVariable String jobName,
            @PathVariable Integer buildNumber) {

        log.info("Collecting Jenkins logs: {} - {}", jobName, buildNumber);

        LogDocument log = jenkinsCollectorService.collectBuildLogs(jobName, buildNumber);
        LogResponse response = LogResponse.fromEntity(log);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Jenkins logs collected successfully", response));
    }

    /**
     * Collect recent Jenkins builds
     */
    /**
     * Collect recent Jenkins logs - DEVELOPER and ADMIN can collect
     */
    @PostMapping("/jenkins/{jobName}/recent")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<LogResponse>>> collectRecentJenkinsLogs(
            @PathVariable String jobName,
            @RequestParam(defaultValue = "10") int limit) {

        log.info("Collecting recent Jenkins logs: {}", jobName);

        List<LogDocument> logs = jenkinsCollectorService.collectRecentBuilds(jobName, limit);
        List<LogResponse> responses = logs.stream()
                .map(LogResponse::fromEntity)
                .toList();

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Jenkins logs collected successfully", responses));
    }

    /**
     * Get all Jenkins jobs - DEVELOPER and ADMIN can access
     */
    @GetMapping("/jenkins/jobs")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<String>>> getAllJenkinsJobs() {
        log.info("Fetching all Jenkins jobs");

        List<String> jobs = jenkinsCollectorService.getAllJobs();

        return ResponseEntity.ok(ApiResponse.success("Jenkins jobs retrieved successfully", jobs));
    }

    // ========== STATISTICS ENDPOINTS ==========

    /**
     * Get statistics - All authenticated users can view stats
     */
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('VIEWER', 'USER', 'DEVELOPER', 'ADMIN')")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getStatistics() {
        log.info("Fetching log statistics");

        java.util.Map<String, Object> stats = new java.util.HashMap<>();

        for (LogDocument.Platform platform : LogDocument.Platform.values()) {
            long successCount = logCollectorService.getCount(platform, LogDocument.LogStatus.SUCCESS);
            long failureCount = logCollectorService.getCount(platform, LogDocument.LogStatus.FAILURE);
            long totalCount = successCount + failureCount;

            stats.put(platform.name().toLowerCase() + "_total", totalCount);
            stats.put(platform.name().toLowerCase() + "_success", successCount);
            stats.put(platform.name().toLowerCase() + "_failure", failureCount);
        }

        return ResponseEntity.ok(ApiResponse.success("Statistics retrieved successfully", stats));
    }
}