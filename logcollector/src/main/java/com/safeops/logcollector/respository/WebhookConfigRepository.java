package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.WebhookConfig;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * MongoDB repository for WebhookConfig
 */
@Repository
public interface WebhookConfigRepository extends MongoRepository<WebhookConfig, String> {
    
    Optional<WebhookConfig> findFirstByOrderByUpdatedAtDesc();
}

