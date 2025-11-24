package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.stereotype.Service;

/*
* Extraction d’étapes/jobs via mots-clés (##[group], job started)

Comptage et enregistrement d’erreurs et de warnings (tous types/cas)

Extraction de tous les artefacts/upload/download trouvés dans le log

Construction d’un JSON structuré dans le champ parsedData (utilisable en front ou autres microservices)
* */
@Service
public class GitHubLogParser {
    public ParsedLog parse(String rawLog) {
        ParsedLog log = new ParsedLog();
        log.setRawLog(rawLog);
        log.setPlatform(LogPlatform.GITHUB);

        String[] lines = rawLog.split("\n");
        log.setTotalLines(lines.length);

        int errorCount = 0, warningCount = 0, artifactCount = 0;
        StringBuilder jobs = new StringBuilder("[");
        boolean firstJob = true;
        StringBuilder artifacts = new StringBuilder("[");

        for (String line : lines) {
            // Erreurs et warnings
            if (line.toLowerCase().contains("error")) errorCount++;
            if (line.toLowerCase().contains("warn") || line.toLowerCase().contains("warning")) warningCount++;

            // Étapes/jobs via group ou job start
            if (line.startsWith("##[group]") || line.toLowerCase().contains("job started")) {
                if (!firstJob) jobs.append(",");
                firstJob = false;
                jobs.append("{\"step\":\"").append(line.replace("##[group]", "").replace("job started", "").trim()).append("\"}");
            }

            // Artefacts téléchargés ou générés
            if (line.toLowerCase().contains("artifact") || line.toLowerCase().contains("upload") || line.toLowerCase().contains("download")) {
                if (artifactCount > 0) artifacts.append(",");
                artifactCount++;
                artifacts.append("\"").append(line.trim()).append("\"");
            }
        }
        jobs.append("]");
        artifacts.append("]");

        log.setErrorCount(errorCount);
        log.setWarningCount(warningCount);

        // Mettre tout dans "parsedData" comme JSON global
        String parsedJson = "{"
                + "\"steps\":" + jobs
                + ", \"artifacts\":" + artifacts
                + ", \"totalErrors\":" + errorCount
                + ", \"totalWarnings\":" + warningCount
                + ", \"totalArtifacts\":" + artifactCount
                + "}";

        log.setParsedData(parsedJson);
        log.setParsingDurationMs(20L);

        return log;
    }
}


