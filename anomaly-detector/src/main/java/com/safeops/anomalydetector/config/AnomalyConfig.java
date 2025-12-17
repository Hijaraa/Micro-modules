package com.safeops.anomalydetector.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Data
@Configuration
@ConfigurationProperties(prefix = "anomaly")
public class AnomalyConfig {
    
    private Detection detection = new Detection();
    
    @Data
    public static class Detection {
        private Double threshold = 0.7;
        private Double minConfidence = 0.8;
        private List<String> features = List.of(
                "duration", "error-count", "warning-count", 
                "download-size", "network-calls", "step-count", "resource-usage"
        );
        private AlertLevels alertLevels = new AlertLevels();
        
        @Data
        public static class AlertLevels {
            private Double info = 0.5;
            private Double warning = 0.7;
            private Double critical = 0.9;
        }
    }
}

