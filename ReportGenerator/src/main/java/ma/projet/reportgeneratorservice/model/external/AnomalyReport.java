package ma.projet.reportgeneratorservice.model.external;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class AnomalyReport {
    private String projectId;
    private LocalDateTime analysisDate;
    private String modelVersion;
    private Integer totalAnomalies;
    private List<Anomaly> anomalies;
    private BehavioralInsights behavioralInsights;
    private Map<String, Integer> alertsSummary;

    @Data
    public static class Anomaly {
        private String anomalyId;
        private String detectionMethod;
        private String severity;
        private Double confidence;
        private String metric;
        private Double expectedValue;
        private Double actualValue;
        private Double deviation;
        private String description;
        private LocalDateTime detectedAt;
        private Context context;
    }

    @Data
    public static class Context {
        private String pipelineId;
        private String branch;
        private String trigger;
        private String domain;
        private LocalDateTime firstSeen;
        private Integer accessCount;
    }

    @Data
    public static class BehavioralInsights {
        private Integer avgDuration;
        private Integer avgDownloadSize;
        private String typicalExecutionTime;
        private List<String> commonBranches;
    }
}