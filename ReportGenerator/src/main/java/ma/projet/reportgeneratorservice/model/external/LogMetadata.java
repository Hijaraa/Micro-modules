package ma.projet.reportgeneratorservice.model.external;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class LogMetadata {
    private String logId;
    private String projectId;
    private String platform;
    private String repository;
    private LocalDateTime executionDate;
    private Integer duration;
    private String status;
    private Metadata metadata;
    private List<SecretDetection> secretsDetected;

    @Data
    public static class Metadata {
        private Integer stepsCount;
        private Double totalDownloadSizeMB;
        private List<String> urlsCalled;
        private Map<String, Integer> dependenciesDownloaded;
        private List<String> environmentVariables;
        private Integer errorCount;
        private Integer warningCount;
    }

    @Data
    public static class SecretDetection {
        private String secretType;
        private String severity;
        private Integer lineNumber;
        private String context;
        private String pattern;
    }
}