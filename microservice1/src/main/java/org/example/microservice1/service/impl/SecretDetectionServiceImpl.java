package org.example.microservice1.service.impl;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.SecretPattern;
import org.example.microservice1.beans.Severity;
import org.example.microservice1.dao.SecretPatternDao;
import org.example.microservice1.service.facade.SecretPatternProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
/*

@Service
public class SecretDetectionServiceImpl {

    @Autowired
    private SecretPatternProvider secretPatternProvider;

    @Autowired
    private SecretPatternDao secretPatternDao;
    public List<SecretDetection> detectSecrets(String rawLog, ParsedLog parsedLog) {
        List<SecretDetection> detections = new ArrayList<>();

        if (rawLog == null || rawLog.isEmpty()) {
            return detections;
        }
        List<SecretPattern> secretPatterns = secretPatternDao.findByEnabledTrue();

        // Récupérer les patterns depuis la BD
        List<String> patterns = secretPatternProvider.getPatterns();
        if (patterns == null || patterns.isEmpty()) {
            System.out.println("⚠️ Aucun pattern de secret chargé depuis la BD");
            return detections;
        }

        String[] lines = rawLog.split("\n");
        int totalMatches = 0;
        final int MAX_MATCHES = 1000;

        for (int i = 0; i < lines.length && totalMatches < MAX_MATCHES; i++) {
            String line = lines[i];

            for (String regexPattern : patterns) {
                try {
                    Pattern pattern = Pattern.compile(regexPattern);
                    Matcher matcher = pattern.matcher(line);

                    while (matcher.find() && totalMatches < MAX_MATCHES) {
                        String matchedValue = matcher.group();

                        SecretDetection detection = SecretDetection.builder()
                                .parsedLog(parsedLog)
                                .secretType(determineSecretType(regexPattern))
                                .patternName(regexPattern)
                                .severity(calculateSeverity(regexPattern))
                                .lineNumber(i + 1)
                                .columnStart(matcher.start())
                                .columnEnd(matcher.end())
                                .matchedValue(maskSecret(matchedValue))
                                .contextLine(maskLine(line, regexPattern))
                                .contextBefore(i > 0 ? lines[i - 1] : null)
                                .contextAfter(i < lines.length - 1 ? lines[i + 1] : null)
                                .build();

                        detections.add(detection);
                        totalMatches++;
                    }
                } catch (Exception e) {
                    System.err.println("⚠️ Erreur avec le pattern: " + regexPattern + " - " + e.getMessage());
                }
            }
        }

        System.out.println("✅ Détection secrets terminée : " + detections.size() + " secrets trouvés");
        return detections;
    }

    private String determineSecretType(String pattern) {
        if (pattern.contains("AKIA")) return "AWS_ACCESS_KEY";
        if (pattern.contains("ghp_")) return "GITHUB_TOKEN";
        if (pattern.contains("gho_")) return "GITHUB_OAUTH";
        if (pattern.contains("glpat")) return "GITLAB_TOKEN";
        if (pattern.contains("AIza")) return "GOOGLE_API_KEY";
        if (pattern.contains("BEGIN PRIVATE KEY")) return "PRIVATE_KEY";
        if (pattern.contains("BEGIN RSA PRIVATE KEY")) return "RSA_PRIVATE_KEY";
        if (pattern.contains("slack.com")) return "SLACK_WEBHOOK";
        if (pattern.contains("bearer")) return "BEARER_TOKEN";
        if (pattern.contains("xox")) return "SLACK_TOKEN";
        if (pattern.contains("AccountKey")) return "AZURE_STORAGE_KEY";
        return "UNKNOWN";
    }

    private Severity calculateSeverity(String pattern) {
        if (pattern.contains("PRIVATE KEY") || pattern.contains("service_account")) {
            return Severity.CRITICAL;
        }
        if (pattern.contains("AKIA") || pattern.contains("ghp_") ||
                pattern.contains("glpat") || pattern.contains("AIza")) {
            return Severity.HIGH;
        }
        if (pattern.contains("bearer") || pattern.contains("slack")) {
            return Severity.HIGH;
        }
        return Severity.MEDIUM;
    }

    private String maskSecret(String secret) {
        if (secret == null || secret.length() <= 8) return "****";
        return secret.substring(0, 4) + "****" + secret.substring(secret.length() - 4);
    }

    private String maskLine(String line, String pattern) {
        try {
            return Pattern.compile(pattern).matcher(line).replaceAll("****REDACTED****");
        } catch (Exception e) {
            return line;
        }
    }
}
*/

@Service
public class SecretDetectionServiceImpl {

    @Autowired
    private SecretPatternProvider secretPatternProvider;

    @Autowired
    private SecretPatternDao secretPatternDao;  // ✅ Ajoute ça

    public List<SecretDetection> detectSecrets(String rawLog, ParsedLog parsedLog) {
        List<SecretDetection> detections = new ArrayList<>();

        if (rawLog == null || rawLog.isEmpty()) {
            return detections;
        }

        // ✅ Charger tous les patterns depuis la BD (avec leur entité complète)
        List<SecretPattern> secretPatterns = secretPatternDao.findByEnabledTrue();

        if (secretPatterns == null || secretPatterns.isEmpty()) {
            System.out.println("⚠️ Aucun pattern de secret chargé depuis la BD");
            return detections;
        }

        String[] lines = rawLog.split("\n");
        int totalMatches = 0;
        final int MAX_MATCHES = 1000;

        for (int i = 0; i < lines.length && totalMatches < MAX_MATCHES; i++) {
            String line = lines[i];

            // ✅ Itérer sur les objets SecretPattern au lieu des String
            for (SecretPattern secretPattern : secretPatterns) {
                try {
                    Pattern pattern = Pattern.compile(secretPattern.getRegex());
                    Matcher matcher = pattern.matcher(line);

                    while (matcher.find() && totalMatches < MAX_MATCHES) {
                        String matchedValue = matcher.group();

                        SecretDetection detection = SecretDetection.builder()
                                .parsedLog(parsedLog)
                                .secretPattern(secretPattern)  // ✅ Lier l'entité complète
                                .patternName(secretPattern.getName())  // ✅ Utiliser le nom propre
                                .severity(secretPattern.getSeverity())  // ✅ Prendre severity du pattern
                                .secretType(determineSecretType(secretPattern.getName()))
                                .lineNumber(i + 1)
                                .columnStart(matcher.start())
                                .columnEnd(matcher.end())
                                .matchedValue(maskSecret(matchedValue))
                                .contextLine(maskLine(line, secretPattern.getRegex()))
                                .contextBefore(i > 0 ? lines[i - 1] : null)
                                .contextAfter(i < lines.length - 1 ? lines[i + 1] : null)
                                .build();

                        detections.add(detection);
                        totalMatches++;
                    }
                } catch (Exception e) {
                    System.err.println("⚠️ Erreur avec le pattern: " + secretPattern.getName() + " - " + e.getMessage());
                }
            }
        }

        System.out.println("✅ Détection secrets terminée : " + detections.size() + " secrets trouvés");
        return detections;
    }

    // ✅ Améliore cette méthode pour utiliser le nom du pattern
    private String determineSecretType(String patternName) {
        if (patternName.contains("AWS Access Key")) return "AWS_ACCESS_KEY";
        if (patternName.contains("GitHub")) return "GITHUB_TOKEN";
        if (patternName.contains("GitLab")) return "GITLAB_TOKEN";
        if (patternName.contains("Google") || patternName.contains("GCP")) return "GOOGLE_API_KEY";
        if (patternName.contains("Private Key")) return "PRIVATE_KEY";
        if (patternName.contains("Slack")) return "SLACK_TOKEN";
        if (patternName.contains("Azure")) return "AZURE_KEY";
        return patternName.toUpperCase().replace(" ", "_");
    }

    private Severity calculateSeverity(String pattern) {
        // ❌ Plus besoin, on prend severity depuis secretPattern.getSeverity()
        return Severity.MEDIUM;
    }

    private String maskSecret(String secret) {
        if (secret == null || secret.length() <= 8) return "****";
        return secret.substring(0, 4) + "****" + secret.substring(secret.length() - 4);
    }

    private String maskLine(String line, String pattern) {
        try {
            return Pattern.compile(pattern).matcher(line).replaceAll("****REDACTED****");
        } catch (Exception e) {
            return line;
        }
    }
}
