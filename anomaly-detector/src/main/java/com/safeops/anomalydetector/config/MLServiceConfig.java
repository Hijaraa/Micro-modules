package com.safeops.anomalydetector.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "ml.service")
public class MLServiceConfig {
    
    private String baseUrl = "http://ml-service:8085";
    private Integer timeout = 30000;
    private Boolean enabled = true;
    private Retry retry = new Retry();
    
    @Data
    public static class Retry {
        private Integer maxAttempts = 3;
        private Long backoffDelay = 1000L;
    }
}

