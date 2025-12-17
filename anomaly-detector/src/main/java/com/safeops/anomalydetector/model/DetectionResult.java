package com.safeops.anomalydetector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DetectionResult {
    
    private String logId;
    private String projectId;
    private Boolean hasAnomalies;
    private Integer anomalyCount;
    private Double overallAnomalyScore; // 0.0 - 1.0
    
    private List<Anomaly> anomalies;
    private Map<String, Double> featureScores; // Feature -> Anomaly Score
    
    private String modelUsed;
    private Long processingTimeMs;
    private LocalDateTime detectedAt;
    
    private Map<String, Object> metadata;
}

