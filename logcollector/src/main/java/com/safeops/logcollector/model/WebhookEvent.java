package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Entity for tracking webhook events received from CI/CD platforms
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "webhook_events")
@CompoundIndexes({
        @CompoundIndex(name = "platform_received_idx", def = "{'platform': 1, 'receivedAt': -1}"),
        @CompoundIndex(name = "processed_platform_idx", def = "{'processed': 1, 'platform': 1}")
})
public class WebhookEvent {

    @Id
    private String id;
    @Indexed(unique = true)
    private String eventId;  // X-GitHub-Delivery, X-GitLab-Event-UUID
    @Indexed
    private LogDocument.Platform platform;
    private String eventType;  // workflow_run, pipeline, build
    private String repository;
    private Map<String, Object> payload;  // Full webhook payload
    private String signature;  // For validation
    @Indexed
    private Boolean processed;
    @Indexed
    private LocalDateTime receivedAt;
    private LocalDateTime processedAt;
    private String errorMessage;  // If processing failed
    private Integer retryCount;
}