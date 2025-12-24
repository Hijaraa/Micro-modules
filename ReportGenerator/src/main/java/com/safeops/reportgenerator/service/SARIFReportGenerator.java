package com.safeops.reportgenerator.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.safeops.reportgenerator.dto.ReportData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
@Slf4j
public class SARIFReportGenerator {
    
    @Value("${report.storage.sarif}")
    private String storagePath;
    
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    public String generate(ReportData reportData, String reportId) throws IOException {
        log.info("Generating SARIF report: {}", reportId);
        
        // Ensure directory exists
        Path dir = Paths.get(storagePath);
        Files.createDirectories(dir);
        
        String fileName = "report_" + reportId + ".sarif";
        Path filePath = dir.resolve(fileName);
        
        ObjectNode sarif = objectMapper.createObjectNode();
        sarif.put("version", "2.1.0");
        sarif.put("$schema", "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json");
        
        ArrayNode runs = objectMapper.createArrayNode();
        ObjectNode run = objectMapper.createObjectNode();
        
        // Tool information
        ObjectNode tool = objectMapper.createObjectNode();
        ObjectNode driver = objectMapper.createObjectNode();
        driver.put("name", "CI/CD Security Scanner");
        driver.put("version", "1.0.0");
        driver.put("informationUri", "https://safeops.com");
        
        // Rules
        ArrayNode rules = objectMapper.createArrayNode();
        if (reportData.getVulnerabilities() != null) {
            reportData.getVulnerabilities().stream()
                .map(v -> v.getSecretType())
                .distinct()
                .forEach(secretType -> {
                    ObjectNode rule = objectMapper.createObjectNode();
                    rule.put("id", "SECRET_" + secretType);
                    rule.put("name", "Secret Detection: " + secretType);
                    rule.put("shortDescription", objectMapper.createObjectNode()
                        .put("text", "Detected " + secretType + " secret in CI/CD logs"));
                    rule.put("fullDescription", objectMapper.createObjectNode()
                        .put("text", "A " + secretType + " secret was detected in the pipeline logs. " +
                            "This should be removed and the secret should be rotated immediately."));
                    rule.put("defaultConfiguration", objectMapper.createObjectNode()
                        .put("level", "error"));
                    rules.add(rule);
                });
        }
        driver.set("rules", rules);
        tool.set("driver", driver);
        run.set("tool", tool);
        
        // Results
        ArrayNode results = objectMapper.createArrayNode();
        if (reportData.getVulnerabilities() != null) {
            for (var vuln : reportData.getVulnerabilities()) {
                ObjectNode result = objectMapper.createObjectNode();
                result.put("ruleId", "SECRET_" + vuln.getSecretType());
                result.put("level", mapSeverityToLevel(vuln.getSeverity()));
                result.put("message", objectMapper.createObjectNode()
                    .put("text", "Secret detected: " + vuln.getSecretType()));
                
                // Locations
                ArrayNode locations = objectMapper.createArrayNode();
                ObjectNode location = objectMapper.createObjectNode();
                ObjectNode physicalLocation = objectMapper.createObjectNode();
                physicalLocation.put("artifactLocation", objectMapper.createObjectNode()
                    .put("uri", reportData.getPipelineId()));
                if (vuln.getLineNumber() != null) {
                    physicalLocation.set("region", objectMapper.createObjectNode()
                        .put("startLine", vuln.getLineNumber()));
                }
                location.set("physicalLocation", physicalLocation);
                locations.add(location);
                result.set("locations", locations);
                
                results.add(result);
            }
        }
        run.set("results", results);
        
        runs.add(run);
        sarif.set("runs", runs);
        
        // Write to file
        objectMapper.writerWithDefaultPrettyPrinter().writeValue(filePath.toFile(), sarif);
        
        log.info("SARIF report generated: {}", filePath);
        return filePath.toString();
    }
    
    private String mapSeverityToLevel(String severity) {
        if (severity == null) return "warning";
        return switch (severity.toUpperCase()) {
            case "CRITICAL" -> "error";
            case "HIGH" -> "error";
            case "MEDIUM" -> "warning";
            case "LOW" -> "note";
            default -> "warning";
        };
    }
}


