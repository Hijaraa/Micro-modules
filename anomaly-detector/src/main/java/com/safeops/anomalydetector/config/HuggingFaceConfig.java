package com.safeops.anomalydetector.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "huggingface")
public class HuggingFaceConfig {
    
    private Api api = new Api();
    private Models models = new Models();
    
    @Data
    public static class Api {
        private String baseUrl = "https://api-inference.huggingface.co";
        private String token;
        private Integer timeout = 30000;
        private Retry retry = new Retry();
        
        @Data
        public static class Retry {
            private Integer maxAttempts = 3;
            private Long backoffDelay = 1000L;
        }
    }
    
    @Data
    public static class Models {
        private ModelConfig anomalyDetection = new ModelConfig();
        private ModelConfig logClassification = new ModelConfig();
        private ModelConfig timeseries = new ModelConfig();
        
        @Data
        public static class ModelConfig {
            private String modelId;
            private String task;
            private String fallbackModel;
        }
    }
}

