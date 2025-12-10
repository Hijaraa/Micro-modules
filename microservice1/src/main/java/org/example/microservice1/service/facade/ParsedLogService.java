package org.example.microservice1.service.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

// les donnees deja parsees/creees
public interface ParsedLogService {
    ParsedLog findByLogId(String logId);
    long deleteByLogId(String logId);
    List<ParsedLog> findAll();
    int save(ParsedLog parsedLog);

    Optional<ParsedLog> findById(Long id);

    @Transactional
    ParsedLog update(String logId, ParsedLog parsedLog);

    List<ParsedLog> findByKeycloakId(String keycloakId);

    List<ParsedLog> findByStatus(ParseStatus status);

    List<ParsedLog> findByCreatedAtBetween(Instant start, Instant end);

    List<ParsedLog> findByKeycloakIdAndStatusAndPlatform(String keycloakId, ParseStatus status, LogPlatform platform);
}

