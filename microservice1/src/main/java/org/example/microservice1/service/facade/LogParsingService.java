package org.example.microservice1.service.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;

/**
 * Service responsable du parsing des logs bruts selon la plateforme (GitHub, GitLab, Jenkins, ...)
 */
public interface LogParsingService {
    ParsedLog parse(String rawLog);

    // Parse un log brut, retourne un ParsedLog structuré
    ParsedLog parseLog(String rawLog, LogPlatform platform);

    // parser et stocker directement le résultat
    int parseAndSave(String rawLog, LogPlatform platform, String keycloakId);

    // parser un log + détecter les secrets d'un coup
    ParsedLog parseLogWithSecrets(String rawLog, LogPlatform platform);
}
