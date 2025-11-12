package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.LogDocument;
import com.safeops.logcollector.model.WebhookEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for WebhookEvent
 */
@Repository
public interface WebhookEventRepository extends MongoRepository<WebhookEvent, String> {

    Optional<WebhookEvent> findByEventId(String eventId);
    List<WebhookEvent> findByProcessed(Boolean processed);
    List<WebhookEvent> findByPlatformAndProcessed(
            LogDocument.Platform platform,
            Boolean processed
    );

    List<WebhookEvent> findByReceivedAtBetween(LocalDateTime start, LocalDateTime end);
    Long countByPlatformAndProcessed(LogDocument.Platform platform, Boolean processed);
}
