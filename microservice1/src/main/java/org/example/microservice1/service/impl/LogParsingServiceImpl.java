package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.LogParsingService;
import org.example.microservice1.service.facade.ParsedLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class LogParsingServiceImpl implements LogParsingService {

    @Autowired private GitHubLogParser githubParser;
    @Autowired private GitLabLogParser gitlabParser;
    @Autowired private JenkinsLogParser jenkinsParser;
    @Autowired private ParsedLogService parsedLogService; // pour sauver le résultat

    // Methode simple : parser avec détection automatique du type (exemple GITHUB par défaut)
    @Override
    public ParsedLog parse(String rawLog) {
        // Tu peux améliorer la détection ici, pour l'exemple c'est GITHUB
        return githubParser.parse(rawLog);
    }

    // Parse le log selon la plateforme choisie
    @Override
    public ParsedLog parseLog(String rawLog, LogPlatform platform) {
        switch (platform) {
            case GITHUB:  return githubParser.parse(rawLog);
            case GITLAB:  return gitlabParser.parse(rawLog);
            case JENKINS: return jenkinsParser.parse(rawLog);
            default: throw new IllegalArgumentException("Format de log inconnu");
        }
    }

    // Parse puis sauvegarde directement le log avec l'ID utilisateur
    @Override
    public int parseAndSave(String rawLog, LogPlatform platform, String keycloakId) {
        ParsedLog parsedLog = parseLog(rawLog, platform);
        parsedLog.setKeycloakId(keycloakId);
        return parsedLogService.save(parsedLog);
    }

    // Parse, détecte les secrets et enrichit ParsedLog avec eux (mock simple ici)
    @Override
    public ParsedLog parseLogWithSecrets(String rawLog, LogPlatform platform) {
        ParsedLog parsedLog = parseLog(rawLog, platform);
        // Si tu as un vrai service de détection tu pourrais faire :
        // List<SecretDetection> secrets = secretDetectionService.detectSecrets(rawLog, platform);
        // parsedLog.setSecretsFound(secrets.size());
        // parsedLog.setSecretDetections(secrets);
        // Pour la démo, tu laisses comme ça
        return parsedLog;
    }
}
