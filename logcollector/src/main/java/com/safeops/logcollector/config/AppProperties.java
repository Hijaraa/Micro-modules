package com.safeops.logcollector.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Application-specific configuration properties
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private GitHub github = new GitHub();
    private GitLab gitlab = new GitLab();
    private Jenkins jenkins = new Jenkins();
    private RabbitMQ rabbitmq = new RabbitMQ();

    @Data
    public static class GitHub {
        private String apiUrl = "https://api.github.com";
        private String token;
        private String webhookSecret;
        private Integer rateLimit = 5000;
    }

    @Data
    public static class GitLab {
        private String apiUrl = "https://gitlab.com/api/v4";
        private String token;
        private String webhookSecret;
    }

    @Data
    public static class Jenkins {
        private String url = "http://localhost:8080/jenkins/";
        private String username;
        private String token;
        private Long pollingInterval = 60000L; // 1 minute
    }

    @Data
    public static class RabbitMQ {
        private Queues queues = new Queues();
        private Exchanges exchanges = new Exchanges();
    }

    @Data
    public static class Queues {
        private String logsToParse = "logs.to.parse";
        private String logsParsed = "logs.parsed";
        private String webhooksReceived = "webhooks.received";
    }

    @Data
    public static class Exchanges {
        private String logs = "logs.exchange";
        private String webhooks = "webhooks.exchange";
    }
}