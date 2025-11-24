package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Entity for storing webhook configuration (base URL and secrets)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "webhook_config")
public class WebhookConfig {

    @Id
    private String id;

    private String baseUrl;  // Ngrok URL or public URL
    private String githubSecret;
    private String gitlabSecret;
    private String jenkinsSecret;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

