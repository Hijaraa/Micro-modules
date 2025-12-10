package org.example.microservice1.service.impl;

import org.example.microservice1.beans.*;
import org.example.microservice1.service.facade.LogParsingService;
import org.example.microservice1.service.facade.ParsedLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class LogParsingServiceImpl implements LogParsingService {

    @Autowired private GitHubLogParser githubParser;
    @Autowired private GitLabLogParser gitlabParser;
    @Autowired private JenkinsLogParser jenkinsParser;
    @Autowired private ParsedLogService parsedLogService;
    @Autowired private SecretDetectionServiceImpl secretDetectionService;

    @Override
    public ParsedLog parse(String rawLog) {
        return githubParser.parse(rawLog);
    }

    @Override
    public ParsedLog parseLog(String rawLog, LogPlatform platform) {
        if (rawLog == null || rawLog.isBlank())
            throw new IllegalArgumentException("Raw log cannot be empty");
        if (platform == null)
            throw new IllegalArgumentException("Platform must be specified");

        return switch (platform) {
            case GITHUB -> githubParser.parse(rawLog);
            case GITLAB -> gitlabParser.parse(rawLog);
            case JENKINS -> jenkinsParser.parse(rawLog);
        };
    }

    @Override
    @Transactional
    public ParsedLog parseAndSave(String rawLog,
                                  LogPlatform platform,
                                  String keycloakId,
                                  String pipelineId,
                                  String projectName,
                                  String branch,
                                  String commitSha) {

        ParsedLog parsedLog = parseLog(rawLog, platform);

        parsedLog.setKeycloakId(keycloakId);
        parsedLog.setPipelineId(pipelineId);
        parsedLog.setProjectName(projectName);
        parsedLog.setBranch(branch);
        parsedLog.setCommitSha(commitSha);
        parsedLog.setRawLog(rawLog);
        parsedLog.setLogId(platform.name().toLowerCase() + "-" +
                pipelineId + "-" + UUID.randomUUID().toString().substring(0, 6));
        parsedLog.setStatus(ParseStatus.COMPLETED);
        parsedLog.setCompletedAt(Instant.now());

        parsedLogService.save(parsedLog);
        return parsedLog;
    }

   /* @Override
    @Transactional
    public ParsedLog parseLogWithSecrets(String rawLog,
                                         LogPlatform platform,
                                         String pipelineId,
                                         String projectName,
                                         String branch,
                                         String commitSha) {

        ParsedLog parsedLog = parseLog(rawLog, platform);

        List<SecretDetection> secrets = secretDetectionService.detectSecrets(rawLog, parsedLog);
        parsedLog.setSecretsFound(secrets.size());
        parsedLog.setSecretDetections(secrets);

        parsedLog.setPipelineId(pipelineId);
        parsedLog.setProjectName(projectName);
        parsedLog.setBranch(branch);
        parsedLog.setCommitSha(commitSha);
        parsedLog.setStatus(ParseStatus.COMPLETED);
        parsedLog.setCompletedAt(Instant.now());

        parsedLogService.save(parsedLog);
        return parsedLog;
    }
    */

    @Override
    @Transactional
    public ParsedLog parseLogWithSecrets(String rawLog,
                                         LogPlatform platform,
                                         String pipelineId,
                                         String projectName,
                                         String branch,
                                         String commitSha) {

        // Parser le log (sans secrets pour l'instant)
        ParsedLog parsedLog = parseLog(rawLog, platform);

        // Définir métadonnées
        parsedLog.setPipelineId(pipelineId);
        parsedLog.setProjectName(projectName);
        parsedLog.setBranch(branch);
        parsedLog.setCommitSha(commitSha);
        parsedLog.setRawLog(rawLog);

        // Détecter les secrets avec SecretDetectionServiceImpl
        List<SecretDetection> secrets = secretDetectionService.detectSecrets(rawLog, parsedLog);

        // Lier les secrets au ParsedLog
        for (SecretDetection secret : secrets) {
            secret.setParsedLog(parsedLog);
        }

        parsedLog.setSecretsFound(secrets.size());
        parsedLog.setSecretDetections(secrets);
        parsedLog.setStatus(ParseStatus.COMPLETED);
        parsedLog.setCompletedAt(Instant.now());

        System.out.println(" ParsedLog créé avec " + secrets.size() + " secrets détectés");

        return parsedLog;
    }


}
