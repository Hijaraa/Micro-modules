package com.safeops.reportgenerator.service;

import com.safeops.reportgenerator.dto.ParsedLogMessage;
import com.safeops.reportgenerator.dto.ReportData;
import com.safeops.reportgenerator.dto.SecretDetectionMessage;
import com.safeops.reportgenerator.model.Report;
import com.safeops.reportgenerator.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DataAggregationService {
    
    private final ReportRepository reportRepository;
    
    public ReportData aggregateData(ParsedLogMessage parsedLog) {
        log.info("Aggregating data for logId: {}", parsedLog.getLogId());
        
        // Count vulnerabilities by severity
        long criticalCount = parsedLog.getSecrets().stream()
            .filter(s -> "CRITICAL".equalsIgnoreCase(s.getSeverity())).count();
        long highCount = parsedLog.getSecrets().stream()
            .filter(s -> "HIGH".equalsIgnoreCase(s.getSeverity())).count();
        long mediumCount = parsedLog.getSecrets().stream()
            .filter(s -> "MEDIUM".equalsIgnoreCase(s.getSeverity())).count();
        long lowCount = parsedLog.getSecrets().stream()
            .filter(s -> "LOW".equalsIgnoreCase(s.getSeverity())).count();
        
        // Calculate security score
        double securityScore = calculateSecurityScore(
            parsedLog.getSecretsFound(),
            (int) criticalCount,
            (int) highCount,
            (int) mediumCount,
            (int) lowCount
        );
        
        // Prepare chart data
        Map<String, Object> chartData = new HashMap<>();
        chartData.put("severityDistribution", Map.of(
            "CRITICAL", criticalCount,
            "HIGH", highCount,
            "MEDIUM", mediumCount,
            "LOW", lowCount
        ));
        
        // Generate recommendations
        List<String> recommendations = generateRecommendations(
            parsedLog.getSecrets(),
            (int) criticalCount,
            (int) highCount
        );
        
        // Populate pipeline history from previous reports
        List<Map<String, Object>> pipelineHistory = populatePipelineHistory(parsedLog.getProjectName());
        
        return ReportData.builder()
            .projectName(parsedLog.getProjectName())
            .logId(parsedLog.getLogId())
            .platform(parsedLog.getPlatform())
            .pipelineId(parsedLog.getPipelineId())
            .branch(parsedLog.getBranch())
            .commitSha(parsedLog.getCommitSha())
            .generatedAt(Instant.now().toString())
            .totalVulnerabilities(parsedLog.getSecretsFound())
            .criticalCount((int) criticalCount)
            .highCount((int) highCount)
            .mediumCount((int) mediumCount)
            .lowCount((int) lowCount)
            .securityScore(securityScore)
            .errorCount(parsedLog.getErrorCount())
            .warningCount(parsedLog.getWarningCount())
            .vulnerabilities(parsedLog.getSecrets())
            .chartData(chartData)
            .pipelineHistory(pipelineHistory)
            .recommendations(recommendations)
            .build();
    }
    
    private List<Map<String, Object>> populatePipelineHistory(String projectName) {
        try {
            List<Report> previousReports = reportRepository
                .findByProjectNameOrderByCreatedAtDesc(projectName);
            
            // Limit to last 10 reports for history
            List<Report> recentReports = previousReports.stream()
                .limit(10)
                .collect(Collectors.toList());
            
            List<Map<String, Object>> history = new ArrayList<>();
            for (Report report : recentReports) {
                Map<String, Object> historyEntry = new HashMap<>();
                historyEntry.put("reportId", report.getReportId());
                historyEntry.put("pipelineId", report.getLogId()); // Using logId as pipeline identifier
                historyEntry.put("securityScore", report.getSecurityScore() != null ? report.getSecurityScore() : 0.0);
                historyEntry.put("totalVulnerabilities", report.getTotalVulnerabilities() != null ? report.getTotalVulnerabilities() : 0);
                historyEntry.put("criticalCount", report.getCriticalCount() != null ? report.getCriticalCount() : 0);
                historyEntry.put("highCount", report.getHighCount() != null ? report.getHighCount() : 0);
                historyEntry.put("mediumCount", report.getMediumCount() != null ? report.getMediumCount() : 0);
                historyEntry.put("lowCount", report.getLowCount() != null ? report.getLowCount() : 0);
                historyEntry.put("createdAt", report.getCreatedAt() != null ? report.getCreatedAt().toString() : "");
                historyEntry.put("branch", report.getPlatform()); // Using platform as branch placeholder
                history.add(historyEntry);
            }
            
            log.info("Populated pipeline history with {} entries for project: {}", history.size(), projectName);
            return history;
        } catch (Exception e) {
            log.warn("Failed to populate pipeline history: {}", e.getMessage());
            return new ArrayList<>();
        }
    }
    
    private double calculateSecurityScore(int total, int critical, int high, int medium, int low) {
        if (total == 0) return 100.0;
        
        double score = 100.0;
        score -= critical * 20.0;
        score -= high * 10.0;
        score -= medium * 5.0;
        score -= low * 2.0;
        
        return Math.max(0.0, Math.min(100.0, score));
    }
    
    private List<String> generateRecommendations(List<SecretDetectionMessage> secrets, 
                                                   int criticalCount, int highCount) {
        List<String> recommendations = new ArrayList<>();
        
        if (criticalCount > 0) {
            recommendations.add("URGENT: " + criticalCount + " critical vulnerabilities detected. " +
                "Immediately rotate all exposed secrets and review access logs.");
        }
        
        if (highCount > 0) {
            recommendations.add("HIGH PRIORITY: " + highCount + " high-severity issues found. " +
                "Review and remediate within 24 hours.");
        }
        
        // Group by secret type for specific recommendations
        Map<String, Long> secretTypeCount = secrets.stream()
            .collect(Collectors.groupingBy(
                SecretDetectionMessage::getSecretType,
                Collectors.counting()
            ));
        
        secretTypeCount.forEach((type, count) -> {
            if (count > 0) {
                recommendations.add("Found " + count + " " + type + " secret(s). " +
                    "Ensure proper secret management using environment variables or secret managers.");
            }
        });
        
        if (recommendations.isEmpty()) {
            recommendations.add("No critical issues detected. Continue monitoring for security best practices.");
        }
        
        return recommendations;
    }
}


