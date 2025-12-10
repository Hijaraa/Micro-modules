package org.example.microservice1.service.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;

/**
 * Service responsable du parsing des logs bruts selon la plateforme (GitHub, GitLab, Jenkins, ...)
 */
public interface LogParsingService {
    ParsedLog parse(String rawLog);

    ParsedLog parseLog(String rawLog, LogPlatform platform);

    // parser et stocker directement le résultat
    ParsedLog parseAndSave(String rawLog,
                           LogPlatform platform,
                           String keycloakId,
                           String pipelineId,
                           String projectName,
                           String branch,
                           String commitSha);

    // parser un log + détecter les secrets d'un coup
    ParsedLog parseLogWithSecrets(String rawLog,
                                  LogPlatform platform,
                                  String pipelineId,
                                  String projectName,
                                  String branch,
                                  String commitSha);
}
