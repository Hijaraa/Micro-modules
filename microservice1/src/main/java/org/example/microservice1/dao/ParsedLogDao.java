package org.example.microservice1.dao;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface ParsedLogDao extends JpaRepository<ParsedLog, Long> {
    ParsedLog findByLogId(String logId);
    int deleteByLogId(String logId);
    //List<ParsedLog> findAll();
    //ParsedLog save(ParsedLog parsedLog);
    //ParsedLog update(int logId,ParsedLog parsedLog);
    // Lister les logs par utilisateur
    List<ParsedLog> findByKeycloakId(String keycloakId);

    List<ParsedLog> findByStatus(ParseStatus status);

    // Lister un range par date de création
    List<ParsedLog> findByCreatedAtBetween(Instant start, Instant end);

    List<ParsedLog> findByKeycloakIdAndStatusAndPlatform(String keycloakId, ParseStatus status, LogPlatform platform);
}
