package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.springframework.stereotype.Service;

@Service
public class JenkinsLogParser {
    public ParsedLog parse(String rawLog) {
        ParsedLog log = new ParsedLog();
        log.setRawLog(rawLog);
        log.setPlatform(LogPlatform.JENKINS);

        String[] lines = rawLog.split("\n");
        log.setTotalLines(lines.length);

        int errorCount = 0, warningCount = 0, artifactCount = 0;
        StringBuilder stages = new StringBuilder("[");
        boolean firstStage = true;
        StringBuilder artifacts = new StringBuilder("[");

        for (String line : lines) {
            if (line.toLowerCase().contains("error")) errorCount++;
            if (line.toLowerCase().contains("warn") || line.toLowerCase().contains("warning")) warningCount++;

            // Extraction des étapes/stages/tâches Jenkins
            if (line.toLowerCase().startsWith("stage :") || line.toLowerCase().contains("started")) {
                if (!firstStage) stages.append(",");
                firstStage = false;
                stages.append("{\"stage\":\"").append(line.replace("Stage :", "").replace("started", "").trim()).append("\"}");
            }

            // Artefacts
            if (line.toLowerCase().contains("artifact") || line.toLowerCase().contains("archived")) {
                if (artifactCount > 0) artifacts.append(",");
                artifactCount++;
                artifacts.append("\"").append(line.trim()).append("\"");
            }
        }
        stages.append("]");
        artifacts.append("]");

        String parsedJson = "{"
                + "\"stages\":" + stages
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


