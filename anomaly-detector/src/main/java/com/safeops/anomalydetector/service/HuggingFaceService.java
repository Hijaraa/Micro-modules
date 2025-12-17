package com.safeops.anomalydetector.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.safeops.anomalydetector.config.HuggingFaceConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class HuggingFaceService {
    
    private final WebClient.Builder webClientBuilder;
    private final HuggingFaceConfig huggingFaceConfig;
    private final ObjectMapper objectMapper;
    
    private WebClient webClient;
    
    private WebClient getWebClient() {
        if (webClient == null) {
            webClient = webClientBuilder
                    .baseUrl(huggingFaceConfig.getApi().getBaseUrl())
                    .defaultHeader(HttpHeaders.AUTHORIZATION, 
                            "Bearer " + huggingFaceConfig.getApi().getToken())
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .build();
        }
        return webClient;
    }
    
    /**
     * Classify text using HuggingFace text classification model
     */
    public Mono<Map<String, Object>> classifyText(String text, String modelId) {
        log.debug("Classifying text with model: {}", modelId);
        
        Map<String, Object> payload = new HashMap<>();
        payload.put("inputs", text);
        
        return getWebClient()
                .post()
                .uri("/models/{modelId}", modelId)
                .bodyValue(payload)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofMillis(huggingFaceConfig.getApi().getTimeout()))
                .retryWhen(Retry.fixedDelay(
                        huggingFaceConfig.getApi().getRetry().getMaxAttempts(),
                        Duration.ofMillis(huggingFaceConfig.getApi().getRetry().getBackoffDelay())))
                .map(response -> {
                    try {
                        JsonNode jsonNode = objectMapper.readTree(response);
                        Map<String, Object> result = new HashMap<>();
                        
                        if (jsonNode.isArray() && jsonNode.size() > 0) {
                            JsonNode firstResult = jsonNode.get(0);
                            if (firstResult.isArray() && firstResult.size() > 0) {
                                JsonNode label = firstResult.get(0);
                                result.put("label", label.get("label").asText());
                                result.put("score", label.get("score").asDouble());
                            }
                        }
                        
                        return result;
                    } catch (Exception e) {
                        log.error("Error parsing HuggingFace response", e);
                        return Map.of("error", e.getMessage());
                    }
                })
                .onErrorResume(error -> {
                    log.error("Error calling HuggingFace API", error);
                    return Mono.just(Map.of("error", error.getMessage()));
                });
    }
    
    /**
     * Detect anomalies in log text using HuggingFace model
     */
    public Mono<Double> detectAnomalyScore(String logText) {
        String modelId = huggingFaceConfig.getModels().getAnomalyDetection().getModelId();
        log.debug("Detecting anomalies with model: {}", modelId);
        
        return classifyText(logText, modelId)
                .map(result -> {
                    if (result.containsKey("score")) {
                        // Convert classification score to anomaly score
                        // Higher score = more likely to be anomalous
                        return (Double) result.get("score");
                    }
                    return 0.5; // Default neutral score
                });
    }
    
    /**
     * Extract features from log text using HuggingFace embeddings
     */
    public Mono<List<Double>> extractEmbeddings(String text, String modelId) {
        log.debug("Extracting embeddings with model: {}", modelId);
        
        Map<String, Object> payload = new HashMap<>();
        payload.put("inputs", text);
        
        return getWebClient()
                .post()
                .uri("/models/{modelId}", modelId)
                .bodyValue(payload)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofMillis(huggingFaceConfig.getApi().getTimeout()))
                .map(response -> {
                    try {
                        JsonNode jsonNode = objectMapper.readTree(response);
                        // Parse embeddings array
                        if (jsonNode.isArray() && jsonNode.size() > 0) {
                            JsonNode embeddings = jsonNode.get(0);
                            return objectMapper.convertValue(embeddings, 
                                    objectMapper.getTypeFactory()
                                            .constructCollectionType(List.class, Double.class));
                        }
                        return List.<Double>of();
                    } catch (Exception e) {
                        log.error("Error parsing embeddings", e);
                        return List.<Double>of();
                    }
                })
                .onErrorResume(error -> {
                    log.error("Error extracting embeddings", error);
                    return Mono.just(List.<Double>of());
                });
    }
    
    /**
     * Check if model is ready (not loading)
     */
    public Mono<Boolean> isModelReady(String modelId) {
        return getWebClient()
                .get()
                .uri("/models/{modelId}", modelId)
                .retrieve()
                .bodyToMono(String.class)
                .map(response -> {
                    try {
                        JsonNode jsonNode = objectMapper.readTree(response);
                        // Check if model state is "ready" or "loaded"
                        String state = jsonNode.path("state").asText("");
                        return "ready".equalsIgnoreCase(state) || 
                               "loaded".equalsIgnoreCase(state);
                    } catch (Exception e) {
                        log.error("Error checking model status", e);
                        return false;
                    }
                })
                .onErrorReturn(false);
    }
}

