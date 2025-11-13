package org.example.microservice1.service.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;

import java.time.Instant;
import java.util.List;

public interface ParsedLogService {
    ParsedLog findByLogId(String logId);

    // Lister les logs par utilisateur
    List<ParsedLog> findByKeycloakId(String keycloakId);

    List<ParsedLog> findByStatus(ParseStatus status);

    // Lister un range par date de création
    List<ParsedLog> findByCreatedAtBetween(Instant start, Instant end);

    List<ParsedLog> findByKeycloakIdAndStatusAndPlatform(String keycloakId, ParseStatus status, LogPlatform platform);
}

