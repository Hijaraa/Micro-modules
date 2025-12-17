package com.safeops.anomalydetector.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.safeops.anomalydetector.config.MLServiceConfig;
import com.safeops.anomalydetector.model.ParsedLog;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MLServiceClient {
    
    private final WebClient.Builder webClientBuilder;
    private final MLServiceConfig mlServiceConfig;
    private final ObjectMapper objectMapper;
    
    private WebClient webClient;
    
    private WebClient getWebClient() {
        if (webClient == null) {
            webClient = webClientBuilder
                    .baseUrl(mlServiceConfig.getBaseUrl())
                    .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                    .build();
        }
        return webClient;
    }
    
    /**
     * Call Python ML service to detect anomalies
     */
    public Mono<Map<String, Object>> detectAnomaly(ParsedLog parsedLog) {
        log.debug("Calling ML service for anomaly detection: {}", parsedLog.getLogId());
        
        // Build request payload
        Map<String, Object> request = new HashMap<>();
        request.put("log_id", parsedLog.getLogId());
        request.put("project_id", parsedLog.getProjectId());
        request.put("pipeline_id", parsedLog.getId());
        
        // Features
        Map<String, Object> features = new HashMap<>();
        features.put("duration_seconds", parsedLog.getDurationSeconds());
        features.put("error_count", parsedLog.getErrorCount());
        features.put("warning_count", parsedLog.getWarningCount());
        features.put("download_size_bytes", parsedLog.getDownloadSizeBytes());
        features.put("network_calls_count", parsedLog.getNetworkCallsCount());
        features.put("step_count", parsedLog.getStepCount());
        features.put("cpu_usage_percent", parsedLog.getCpuUsagePercent());
        features.put("memory_usage_bytes", parsedLog.getMemoryUsageBytes());
        features.put("timestamp", parsedLog.getTimestamp() != null ? 
                parsedLog.getTimestamp().toString() : null);
        features.put("project_id", parsedLog.getProjectId());
        features.put("pipeline_id", parsedLog.getId());
        
        request.put("features", features);
        request.put("use_deep_learning", true);
        request.put("use_isolation_forest", true);
        
        return getWebClient()
                .post()
                .uri("/anomaly")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(Map.class)
                .timeout(java.time.Duration.ofSeconds(30))
                .doOnSuccess(result -> log.debug("ML service response: {}", result))
                .doOnError(error -> log.error("Error calling ML service", error))
                .onErrorResume(error -> {
                    log.warn("ML service unavailable, returning default result");
                    return Mono.just(createDefaultResult(parsedLog));
                });
    }
    
    /**
     * Create default result when ML service is unavailable
     */
    private Map<String, Object> createDefaultResult(ParsedLog parsedLog) {
        Map<String, Object> result = new HashMap<>();
        result.put("log_id", parsedLog.getLogId());
        result.put("project_id", parsedLog.getProjectId());
        result.put("is_anomaly", false);
        result.put("anomaly_score", 0.0);
        result.put("confidence", 0.0);
        result.put("model_used", "fallback");
        return result;
    }
    
    /**
     * Check ML service health
     */
    public Mono<Boolean> isHealthy() {
        return getWebClient()
                .get()
                .uri("/health")
                .retrieve()
                .bodyToMono(Map.class)
                .map(response -> "healthy".equals(response.get("status")))
                .onErrorReturn(false);
    }
}

