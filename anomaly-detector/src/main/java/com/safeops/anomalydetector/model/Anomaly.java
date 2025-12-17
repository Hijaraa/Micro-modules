package com.safeops.anomalydetector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "anomalies")
public class Anomaly {
    
    @Id
    private String id;
    
    private String logId;
    private String projectId;
    private String pipelineId;
    private String platform; // GITHUB, GITLAB, JENKINS
    
    private AnomalyType type;
    private AnomalySeverity severity;
    private Double confidenceScore; // 0.0 - 1.0
    private Double anomalyScore; // 0.0 - 1.0
    
    private String description;
    private String detectedFeature; // duration, error-count, etc.
    private Map<String, Object> context; // Additional context data
    
    private String modelUsed; // HuggingFace model ID
    private Map<String, Object> modelMetadata;
    
    private LocalDateTime detectedAt;
    private LocalDateTime acknowledgedAt;
    private Boolean isResolved;
    
    // Statistical data
    private Double expectedValue;
    private Double actualValue;
    private Double deviation;
}

