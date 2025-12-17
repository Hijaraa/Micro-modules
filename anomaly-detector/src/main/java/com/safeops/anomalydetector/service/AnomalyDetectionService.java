package com.safeops.anomalydetector.service;

import com.safeops.anomalydetector.config.AnomalyConfig;
import com.safeops.anomalydetector.model.Anomaly;
import com.safeops.anomalydetector.model.AnomalySeverity;
import com.safeops.anomalydetector.model.AnomalyType;
import com.safeops.anomalydetector.model.DetectionResult;
import com.safeops.anomalydetector.model.ParsedLog;
import com.safeops.anomalydetector.repository.AnomalyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AnomalyDetectionService {
    
    private final HuggingFaceService huggingFaceService;
    private final AnomalyRepository anomalyRepository;
    private final AnomalyConfig anomalyConfig;
    private final StatisticalAnalysisService statisticalService;
    private final MLServiceClient mlServiceClient;
    
    /**
     * Detect anomalies in a parsed log
     */
    public Mono<DetectionResult> detectAnomalies(ParsedLog parsedLog) {
        log.info("Detecting anomalies for logId: {}", parsedLog.getLogId());
        
        long startTime = System.currentTimeMillis();
        
        return Mono.zip(
                // 1. ML-based detection using HuggingFace
                detectWithML(parsedLog),
                // 2. Statistical analysis
                statisticalService.analyzeStatisticalAnomalies(parsedLog)
        )
        .map(tuple -> {
            Map<String, Double> mlScores = tuple.getT1();
            Map<String, Double> statisticalScores = tuple.getT2();
            
            // Combine scores
            Map<String, Double> combinedScores = new HashMap<>();
            combinedScores.putAll(mlScores);
            statisticalScores.forEach((key, value) -> 
                    combinedScores.merge(key, value, Math::max));
            
            // Generate anomalies
            List<Anomaly> anomalies = generateAnomalies(
                    parsedLog, combinedScores);
            
            // Calculate overall score
            double overallScore = calculateOverallScore(combinedScores);
            
            long processingTime = System.currentTimeMillis() - startTime;
            
            DetectionResult result = DetectionResult.builder()
                    .logId(parsedLog.getLogId())
                    .projectId(parsedLog.getProjectId())
                    .hasAnomalies(!anomalies.isEmpty())
                    .anomalyCount(anomalies.size())
                    .overallAnomalyScore(overallScore)
                    .anomalies(anomalies)
                    .featureScores(combinedScores)
                    .modelUsed(huggingFaceService.getClass().getSimpleName())
                    .processingTimeMs(processingTime)
                    .detectedAt(LocalDateTime.now())
                    .metadata(Map.of(
                            "platform", parsedLog.getPlatform(),
                            "status", parsedLog.getStatus()
                    ))
                    .build();
            
            // Save anomalies to database
            if (!anomalies.isEmpty()) {
                anomalyRepository.saveAll(anomalies).subscribe(
                        saved -> log.debug("Saved anomaly: {}", saved.getId()),
                        error -> log.error("Error saving anomaly", error)
                );
            }
            
            return result;
        });
    }
    
    /**
     * ML-based anomaly detection using Python ML Service
     */
    private Mono<Map<String, Double>> detectWithML(ParsedLog parsedLog) {
        // Call Python ML service (Isolation Forest + Autoencoder)
        return mlServiceClient.detectAnomaly(parsedLog)
                .map(result -> {
                    Map<String, Double> scores = new HashMap<>();
                    
                    // Get anomaly score from ML service
                    Object anomalyScore = result.get("anomaly_score");
                    if (anomalyScore instanceof Number) {
                        double score = ((Number) anomalyScore).doubleValue();
                        scores.put("ml-anomaly-score", score);
                        scores.put("isolation-forest-score", 
                                result.get("isolation_forest_score") != null ?
                                ((Number) result.get("isolation_forest_score")).doubleValue() : score);
                        scores.put("autoencoder-score",
                                result.get("autoencoder_score") != null ?
                                ((Number) result.get("autoencoder_score")).doubleValue() : score);
                    } else {
                        scores.put("ml-anomaly-score", 0.5);
                    }
                    
                    return scores;
                })
                .onErrorResume(error -> {
                    log.warn("ML service unavailable, falling back to HuggingFace", error);
                    // Fallback to HuggingFace if ML service unavailable
                    String logText = extractLogText(parsedLog);
                    return huggingFaceService.detectAnomalyScore(logText)
                            .map(score -> {
                                Map<String, Double> scores = new HashMap<>();
                                scores.put("ml-anomaly-score", score);
                                scores.put("text-classification", score);
                                return scores;
                            })
                            .onErrorReturn(Map.of("ml-anomaly-score", 0.5));
                });
    }
    
    /**
     * Generate anomaly objects from scores
     */
    private List<Anomaly> generateAnomalies(ParsedLog parsedLog, 
                                            Map<String, Double> scores) {
        List<Anomaly> anomalies = new ArrayList<>();
        double threshold = anomalyConfig.getDetection().getThreshold();
        
        scores.forEach((feature, score) -> {
            if (score >= threshold) {
                AnomalySeverity severity = determineSeverity(score);
                
                Anomaly anomaly = Anomaly.builder()
                        .logId(parsedLog.getLogId())
                        .projectId(parsedLog.getProjectId())
                        .pipelineId(parsedLog.getId())
                        .platform(parsedLog.getPlatform())
                        .type(determineAnomalyType(feature))
                        .severity(severity)
                        .confidenceScore(score)
                        .anomalyScore(score)
                        .description(generateDescription(feature, score))
                        .detectedFeature(feature)
                        .context(buildContext(parsedLog, feature))
                        .modelUsed("huggingface-ml")
                        .detectedAt(LocalDateTime.now())
                        .isResolved(false)
                        .actualValue(extractFeatureValue(parsedLog, feature))
                        .deviation(score)
                        .build();
                
                anomalies.add(anomaly);
            }
        });
        
        return anomalies;
    }
    
    private AnomalyType determineAnomalyType(String feature) {
        if (feature.contains("duration") || feature.contains("time")) {
            return AnomalyType.TEMPORAL;
        } else if (feature.contains("error") || feature.contains("security")) {
            return AnomalyType.SECURITY;
        } else if (feature.contains("resource") || feature.contains("memory")) {
            return AnomalyType.RESOURCE;
        } else if (feature.contains("statistical")) {
            return AnomalyType.STATISTICAL;
        }
        return AnomalyType.BEHAVIORAL;
    }
    
    private AnomalySeverity determineSeverity(double score) {
        if (score >= anomalyConfig.getDetection().getAlertLevels().getCritical()) {
            return AnomalySeverity.CRITICAL;
        } else if (score >= anomalyConfig.getDetection().getAlertLevels().getWarning()) {
            return AnomalySeverity.WARNING;
        }
        return AnomalySeverity.INFO;
    }
    
    private String generateDescription(String feature, double score) {
        return String.format("Anomaly detected in %s with score %.2f", feature, score);
    }
    
    private Map<String, Object> buildContext(ParsedLog parsedLog, String feature) {
        Map<String, Object> context = new HashMap<>();
        context.put("repository", parsedLog.getRepository());
        context.put("branch", parsedLog.getBranch());
        context.put("status", parsedLog.getStatus());
        context.put("timestamp", parsedLog.getTimestamp());
        context.put("feature", feature);
        return context;
    }
    
    private Double extractFeatureValue(ParsedLog parsedLog, String feature) {
        return switch (feature) {
            case "duration" -> parsedLog.getDurationSeconds() != null ? 
                    parsedLog.getDurationSeconds().doubleValue() : null;
            case "error-count" -> parsedLog.getErrorCount() != null ? 
                    parsedLog.getErrorCount().doubleValue() : null;
            case "download-size" -> parsedLog.getDownloadSizeBytes() != null ? 
                    parsedLog.getDownloadSizeBytes().doubleValue() : null;
            default -> null;
        };
    }
    
    private String extractLogText(ParsedLog parsedLog) {
        StringBuilder text = new StringBuilder();
        if (parsedLog.getRawLog() != null) {
            text.append(parsedLog.getRawLog());
        }
        text.append(" Status: ").append(parsedLog.getStatus());
        if (parsedLog.getMetadata() != null) {
            text.append(" Metadata: ").append(parsedLog.getMetadata());
        }
        return text.toString();
    }
    
    private double calculateOverallScore(Map<String, Double> scores) {
        if (scores.isEmpty()) {
            return 0.0;
        }
        return scores.values().stream()
                .mapToDouble(Double::doubleValue)
                .average()
                .orElse(0.0);
    }
}

