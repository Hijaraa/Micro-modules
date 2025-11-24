package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.stereotype.Service;

@Service
public class GitLabLogParser {
    public ParsedLog parse(String rawLog) {
        ParsedLog log = new ParsedLog();
        log.setRawLog(rawLog);
        log.setPlatform(LogPlatform.GITLAB);

        String[] lines = rawLog.split("\n");
        log.setTotalLines(lines.length);

        int errorCount = 0, warningCount = 0, artifactCount = 0;
        StringBuilder jobs = new StringBuilder("[");
        boolean firstJob = true;
        StringBuilder artifacts = new StringBuilder("[");

        for (String line : lines) {
            if (line.toLowerCase().contains("error")) errorCount++;
            if (line.toLowerCase().contains("warn") || line.toLowerCase().contains("warning")) warningCount++;

            // Jobs : exemple avec section/job GitLab
            if (line.startsWith("section_start:") || line.toLowerCase().contains("job started")) {
                if (!firstJob) jobs.append(",");
                firstJob = false;
                jobs.append("{\"job\":\"").append(line.replace("section_start:", "").replace("job started", "").trim()).append("\"}");
            }

            // Artefacts
            if (line.toLowerCase().contains("artifact") || line.toLowerCase().contains("upload") || line.toLowerCase().contains("download")) {
                if (artifactCount > 0) artifacts.append(",");
                artifactCount++;
                artifacts.append("\"").append(line.trim()).append("\"");
            }
        }
        jobs.append("]");
        artifacts.append("]");

        String parsedJson = "{"
                + "\"jobs\":" + jobs
                + ", \"artifacts\":" + artifacts
                + ", \"totalErrors\":" + errorCount
                + ", \"totalWarnings\":" + warningCount
                + ", \"totalArtifacts\":" + artifactCount
                + "}";

        log.setParsedData(parsedJson);

        // Ex : durée fictive
        log.setParsingDurationMs(20L);

        return log;
    }
}


