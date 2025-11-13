package org.example.microservice1.dao;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ParsedLogDao extends JpaRepository<ParsedLog, Long> {
    ParsedLog findByLogId(String logId);

    // Lister les logs par utilisateur
    List<ParsedLog> findByKeycloakId(String keycloakId);

    List<ParsedLog> findByStatus(ParseStatus status);

    // Lister un range par date de création
    List<ParsedLog> findByCreatedAtBetween(Instant start, Instant end);

    // Recherche multi-critères (ex: pour dashboard)
    List<ParsedLog> findByKeycloakIdAndStatusAndPlatform(
            String keycloakId, ParseStatus status, LogPlatform platform
    );
}
