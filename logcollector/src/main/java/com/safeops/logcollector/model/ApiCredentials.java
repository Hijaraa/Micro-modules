package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Entity for storing encrypted API credentials
 * Note: In production, use a secrets manager (HashiCorp Vault, AWS Secrets Manager)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "api_credentials")
@CompoundIndex(
        def = "{'platform': 1, 'userId': 1}",
        name = "platform_userId_idx",  // Changed name to match MongoDB convention
        unique = true
)
public class ApiCredentials {

    @Id
    private String id;
    private LogDocument.Platform platform;
    private String userId;  // User who owns these credentials
    private String token;  // Encrypted token
    private String webhookSecret;  // Encrypted webhook secret
    private String apiUrl;  // Custom API URL (for self-hosted instances)
    private Boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastUsedAt;
}
