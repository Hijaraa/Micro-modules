package org.example.microservice1.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.SecretDetection;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class StreamLogParser {

    private static final int MAX_LINE_LENGTH = 50_000;      // tronquer ligne trop longue pour éviter ReDoS
    private static final int MAX_MATCHES_PER_PATTERN = 1000;
    private static final int MAX_TOTAL_SECRET_MATCHES = 5_000;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    /**
     * Parse en streaming depuis un Reader. Retourne un ParsedLog complet.
     * secretRegexes : liste de regex (String) préchargées depuis config/DB; peut être vide.
     */
    public static ParsedLog parseFromReader(Reader reader,
                                            LogPlatform platform,
                                            List<String> secretRegexes) throws IOException {

        long startMs = System.currentTimeMillis();
        ParsedLog log = new ParsedLog();
        log.setPlatform(platform);
        log.setRawLog(null); // 3la wd memoire
        log.setParsingDurationMs(0L);

        // Précompiler patterns secrets (filtrer patterns invalides)
        List<Pattern> secretPatterns = new ArrayList<>();
        for (String r : Optional.ofNullable(secretRegexes).orElse(Collections.emptyList())) {
            try {
                secretPatterns.add(Pattern.compile(r));
            } catch (Exception e) {
            }
        }

        // Structure JSON construite proprement
        ObjectNode root = MAPPER.createObjectNode();
        ArrayNode stepsNode = MAPPER.createArrayNode();
        ArrayNode artifactsNode = MAPPER.createArrayNode();
        ArrayNode secretsNode = MAPPER.createArrayNode();

        int totalLines = 0;
        int errorCount = 0;
        int warningCount = 0;
        int artifactCount = 0;
        int totalSecretMatches = 0;

        // Compilations utiles par plateforme
        Pattern githubStepPattern = Pattern.compile("##\\[group\\](.*)|(?:^|\\b)job started:?\\s*(.*)", Pattern.CASE_INSENSITIVE);
        Pattern gitlabJobPattern = Pattern.compile("section_start:\\s*(.*)|(?:^|\\b)job started:?\\s*(.*)", Pattern.CASE_INSENSITIVE);
        Pattern jenkinsStagePattern = Pattern.compile("(?i)stage\\s*:?\\s*(.*)|(?i)started\\s*(.*)");

        try (BufferedReader br = new BufferedReader(reader)) {
            String rawLine;
            int lineNumber = 0;
            while ((rawLine = br.readLine()) != null) {
                lineNumber++;
                totalLines++;

                // tronquer si trop long pour protéger regex
                String line = rawLine.length() > MAX_LINE_LENGTH ? rawLine.substring(0, MAX_LINE_LENGTH) : rawLine;

                String lower = line.toLowerCase(Locale.ROOT);
                if (lower.contains("error")) errorCount++;
                if (lower.contains("warn") || lower.contains("warning")) warningCount++;

                // artifacts heuristique
                if (lower.contains("artifact") || lower.contains("upload") || lower.contains("download") || lower.contains("archived")) {
                    artifactCount++;
                    artifactsNode.add(line.trim());
                }

                // steps/jobs/stages selon plateforme
                Matcher m;
                switch (platform) {
                    case GITHUB:
                        m = githubStepPattern.matcher(line);
                        if (m.find()) {
                            String step = m.group(1) != null ? m.group(1).trim() : m.group(2) != null ? m.group(2).trim() : line.trim();
                            ObjectNode s = MAPPER.createObjectNode();
                            s.put("step", step);
                            s.put("line", lineNumber);
                            stepsNode.add(s);
                        }
                        break;
                    case GITLAB:
                        m = gitlabJobPattern.matcher(line);
                        if (m.find()) {
                            String job = m.group(1) != null ? m.group(1).trim() : m.group(2) != null ? m.group(2).trim() : line.trim();
                            ObjectNode s = MAPPER.createObjectNode();
                            s.put("job", job);
                            s.put("line", lineNumber);
                            stepsNode.add(s);
                        }
                        break;
                    case JENKINS:
                        m = jenkinsStagePattern.matcher(line);
                        if (m.find()) {
                            String stage = m.group(1) != null ? m.group(1).trim() : m.group(2) != null ? m.group(2).trim() : line.trim();
                            ObjectNode s = MAPPER.createObjectNode();
                            s.put("stage", stage);
                            s.put("line", lineNumber);
                            stepsNode.add(s);
                        }
                        break;
                }

                // Détection de secrets (itérer patterns précompilés)
                if (!secretPatterns.isEmpty() && totalSecretMatches < MAX_TOTAL_SECRET_MATCHES) {
                    for (Pattern p : secretPatterns) {
                        // limiter matches par pattern pour cette ligne / log
                        int matchesForPattern = 0;
                        try {
                            Matcher sm = p.matcher(line);
                            while (sm.find()) {
                                String match = sm.group();
                                if (match == null || match.isEmpty()) continue;

                                // construire SecretDetection : masked + hash + contexte réduit
                                String masked = maskSecret(match);
                                String hash = sha256Hex(match);

                                ObjectNode sd = MAPPER.createObjectNode();
                                sd.put("pattern", p.pattern());
                                sd.put("matchMasked", masked);
                                sd.put("matchHash", hash);
                                sd.put("line", lineNumber);
                                sd.put("context", snippetContext(line, 50));

                                secretsNode.add(sd);

                                totalSecretMatches++;
                                matchesForPattern++;
                                if (matchesForPattern >= MAX_MATCHES_PER_PATTERN) break;
                                if (totalSecretMatches >= MAX_TOTAL_SECRET_MATCHES) break;
                            }
                        } catch (Throwable t) {
                            // catch large regex failures per pattern (ne pas faire échouer le parsing)
                            break; // passe au pattern suivant
                        }
                        if (totalSecretMatches >= MAX_TOTAL_SECRET_MATCHES) break;
                    }
                }
            }
        }

        root.set("steps", stepsNode);
        root.set("artifacts", artifactsNode);
        root.set("secrets", secretsNode);
        root.put("totalErrors", errorCount);
        root.put("totalWarnings", warningCount);
        root.put("totalArtifacts", artifactCount);
        root.put("totalLines", totalLines);

        long duration = System.currentTimeMillis() - startMs;
        log.setParsingDurationMs(duration);
        log.setErrorCount(errorCount);
        log.setWarningCount(warningCount);
        log.setTotalLines(totalLines);
        log.setTotalArtifacts(artifactCount);

        log.setParsedData(MAPPER.writeValueAsString(root));

        log.setSecretsFound(secretsNode.size());
        log.setCompletedAt(Instant.now());
        log.setStatus(org.example.microservice1.beans.ParseStatus.COMPLETED);

        List<SecretDetection> detections = new ArrayList<>();
        for (int i = 0; i < secretsNode.size(); i++) {
            ObjectNode sd = (ObjectNode) secretsNode.get(i);
            SecretDetection detection = SecretDetection.builder()
                    .secretType(sd.has("pattern") ? sd.get("pattern").asText() : null)
                    .matchedValue(sd.has("matchMasked") ? sd.get("matchMasked").asText() : null)
                    .lineNumber(sd.has("line") ? sd.get("line").asInt() : null)
                    .contextLine(sd.has("context") ? sd.get("context").asText() : null)
                    .build();
            detections.add(detection);
        }
        log.setSecretDetections(detections);

        return log;
    }

    // Rétro-compatibilité : garder parse(String) en déléguant à parseFromReader
    public static ParsedLog parseFromString(String rawLog, LogPlatform platform, List<String> secretRegexes) throws IOException {
        try (StringReader sr = new StringReader(rawLog)) {
            return parseFromReader(sr, platform, secretRegexes);
        }
    }

    // Helpers
    private static String maskSecret(String s) {
        if (s == null) return null;
        int len = s.length();
        if (len <= 8) return "****";
        int keep = 4;
        return s.substring(0, keep) + "****" + s.substring(len - keep);
    }

    private static String snippetContext(String line, int radius) {
        if (line == null) return "";
        if (line.length() <= radius * 2) return line;
        return line.substring(0, radius) + "…"+ line.substring(line.length() - radius);
    }

    private static String sha256Hex(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }
}
