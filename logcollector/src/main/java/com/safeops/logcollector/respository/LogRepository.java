package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.LogDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for LogDocument
 */
@Repository
public interface LogRepository extends MongoRepository<LogDocument, String> {

    Optional<LogDocument> findByLogId(String logId);
    List<LogDocument> findByRepository(String repository);
    List<LogDocument> findByPlatform(LogDocument.Platform platform);
    List<LogDocument> findByStatus(LogDocument.LogStatus status);
    List<LogDocument> findByProcessed(Boolean processed);
    Page<LogDocument> findByRepositoryAndStatus(
            String repository,
            LogDocument.LogStatus status,
            Pageable pageable
    );

    @Query("{ 'createdAt': { $gte: ?0, $lte: ?1 } }")
    List<LogDocument> findByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("{ 'repository': ?0, 'platform': ?1, 'createdAt': { $gte: ?2 } }")
    List<LogDocument> findRecentLogs(
            String repository,
            LogDocument.Platform platform,
            LocalDateTime since
    );

    Long countByPlatformAndStatus(LogDocument.Platform platform, LogDocument.LogStatus status);
}
