package com.safeops.reportgenerator.service;

import com.safeops.reportgenerator.dto.ReportData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class HTMLReportGenerator {
    
    @Value("${report.storage.html}")
    private String storagePath;
    
    private final ChartService chartService;
    
    public String generate(ReportData reportData, String reportId) throws IOException {
        log.info("Generating HTML report: {}", reportId);
        
        // Ensure directory exists
        Path dir = Paths.get(storagePath);
        Files.createDirectories(dir);
        
        String fileName = "report_" + reportId + ".html";
        Path filePath = dir.resolve(fileName);
        
        // Generate chart
        String chartBase64 = "";
        try {
            if (reportData.getChartData() != null && reportData.getChartData().containsKey("severityDistribution")) {
                @SuppressWarnings("unchecked")
                Map<String, Long> distribution = (Map<String, Long>) reportData.getChartData().get("severityDistribution");
                if (distribution != null && !distribution.isEmpty()) {
                    chartBase64 = chartService.generatePieChartBase64("Vulnerability Distribution", distribution);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to generate chart for HTML report: {}", e.getMessage());
            // Continue without chart
        }
        
        String html = generateHTMLContent(reportData, chartBase64);
        Files.writeString(filePath, html);
        
        log.info("HTML report generated: {}", filePath);
        return filePath.toString();
    }
    
    private String generateHTMLContent(ReportData reportData, String chartBase64) {
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>DevOps Security Report - %s</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
                    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
                    h1 { color: #2c3e50; border-bottom: 3px solid #3498db; padding-bottom: 10px; }
                    h2 { color: #34495e; margin-top: 30px; }
                    .summary { background: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0; }
                    .metric { display: inline-block; margin: 10px 20px; }
                    .metric-value { font-size: 24px; font-weight: bold; color: #3498db; }
                    .critical { color: #e74c3c; }
                    .high { color: #e67e22; }
                    .medium { color: #f39c12; }
                    .low { color: #27ae60; }
                    table { width: 100%%; border-collapse: collapse; margin: 20px 0; }
                    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
                    th { background-color: #3498db; color: white; }
                    tr:hover { background-color: #f5f5f5; }
                    .recommendation { background: #fff3cd; border-left: 4px solid #ffc107; padding: 10px; margin: 10px 0; }
                    .chart-container { text-align: center; margin: 30px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>🔒 DevOps Security Report</h1>
                    
                    <div class="summary">
                        <h2>Project Information</h2>
                        <p><strong>Project:</strong> %s</p>
                        <p><strong>Platform:</strong> %s</p>
                        <p><strong>Pipeline ID:</strong> %s</p>
                        <p><strong>Branch:</strong> %s</p>
                        <p><strong>Commit:</strong> %s</p>
                        <p><strong>Generated:</strong> %s</p>
                    </div>
                    
                    <h2>Executive Summary</h2>
                    <div class="summary">
                        <div class="metric">
                            <div>Security Score</div>
                            <div class="metric-value">%.2f</div>
                        </div>
                        <div class="metric">
                            <div>Total Vulnerabilities</div>
                            <div class="metric-value">%d</div>
                        </div>
                        <div class="metric">
                            <div class="critical">Critical</div>
                            <div class="metric-value critical">%d</div>
                        </div>
                        <div class="metric">
                            <div class="high">High</div>
                            <div class="metric-value high">%d</div>
                        </div>
                        <div class="metric">
                            <div class="medium">Medium</div>
                            <div class="metric-value medium">%d</div>
                        </div>
                        <div class="metric">
                            <div class="low">Low</div>
                            <div class="metric-value low">%d</div>
                        </div>
                    </div>
                    
                    %s
                    
                    <h2>Vulnerabilities</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Type</th>
                                <th>Severity</th>
                                <th>Line</th>
                                <th>Value (Masked)</th>
                            </tr>
                        </thead>
                        <tbody>
                            %s
                        </tbody>
                    </table>
                    
                    <h2>Recommendations</h2>
                    %s
                    
                    %s
                </div>
            </body>
            </html>
            """.formatted(
                reportData.getProjectName(),
                reportData.getProjectName(),
                reportData.getPlatform(),
                reportData.getPipelineId(),
                reportData.getBranch(),
                reportData.getCommitSha(),
                reportData.getGeneratedAt(),
                reportData.getSecurityScore(),
                reportData.getTotalVulnerabilities(),
                reportData.getCriticalCount(),
                reportData.getHighCount(),
                reportData.getMediumCount(),
                reportData.getLowCount(),
                generateChartSection(chartBase64),
                generateVulnerabilitiesTable(reportData),
                generateRecommendations(reportData),
                generatePipelineHistorySection(reportData)
            );
    }
    
    private String generateVulnerabilitiesTable(ReportData reportData) {
        if (reportData.getVulnerabilities() == null || reportData.getVulnerabilities().isEmpty()) {
            return "<tr><td colspan='4'>No vulnerabilities detected</td></tr>";
        }
        
        StringBuilder sb = new StringBuilder();
        for (var vuln : reportData.getVulnerabilities()) {
            String severityClass = vuln.getSeverity().toLowerCase();
            sb.append(String.format(
                "<tr><td>%s</td><td class='%s'>%s</td><td>%d</td><td>%s</td></tr>",
                vuln.getSecretType(),
                severityClass,
                vuln.getSeverity(),
                vuln.getLineNumber() != null ? vuln.getLineNumber() : 0,
                maskValue(vuln.getMatchedValue())
            ));
        }
        return sb.toString();
    }
    
    private String generateRecommendations(ReportData reportData) {
        if (reportData.getRecommendations() == null || reportData.getRecommendations().isEmpty()) {
            return "<p>No specific recommendations at this time.</p>";
        }
        
        StringBuilder sb = new StringBuilder();
        for (String rec : reportData.getRecommendations()) {
            sb.append(String.format("<div class='recommendation'>%s</div>", rec));
        }
        return sb.toString();
    }
    
    private String maskValue(String value) {
        if (value == null || value.length() <= 8) {
            return "***";
        }
        return value.substring(0, 4) + "****" + value.substring(value.length() - 4);
    }
    
    private String generateChartSection(String chartBase64) {
        if (chartBase64 == null || chartBase64.isEmpty()) {
            return "<div class=\"chart-container\"><h2>Vulnerability Distribution</h2><p>Chart not available</p></div>";
        }
        return String.format(
            "<div class=\"chart-container\"><h2>Vulnerability Distribution</h2><img src=\"data:image/png;base64,%s\" alt=\"Vulnerability Chart\" /></div>",
            chartBase64
        );
    }
    
    private String generatePipelineHistorySection(ReportData reportData) {
        if (reportData.getPipelineHistory() == null || reportData.getPipelineHistory().isEmpty()) {
            return "<h2>Pipeline Evolution History</h2><p>No previous pipeline runs found for this project.</p>";
        }
        
        StringBuilder sb = new StringBuilder();
        sb.append("<h2>Pipeline Evolution History</h2>");
        
        // Generate evolution chart
        try {
            Map<String, Double> scoreHistory = new java.util.HashMap<>();
            int index = 0;
            for (var entry : reportData.getPipelineHistory()) {
                Double score = entry.get("securityScore") != null ? 
                    (Double) entry.get("securityScore") : 0.0;
                scoreHistory.put("Run " + (reportData.getPipelineHistory().size() - index), score);
                index++;
            }
            
            // Reverse to show chronological order (oldest first)
            Map<String, Double> reversedHistory = new java.util.LinkedHashMap<>();
            List<String> keys = new java.util.ArrayList<>(scoreHistory.keySet());
            java.util.Collections.reverse(keys);
            for (String key : keys) {
                reversedHistory.put(key, scoreHistory.get(key));
            }
            
            String evolutionChart = chartService.generateLineChartBase64(
                "Security Score Evolution", 
                "Pipeline Run", 
                "Security Score", 
                reversedHistory
            );
            
            if (evolutionChart != null && !evolutionChart.isEmpty()) {
                sb.append(String.format(
                    "<div class=\"chart-container\"><h3>Security Score Over Time</h3><img src=\"data:image/png;base64,%s\" alt=\"Evolution Chart\" /></div>",
                    evolutionChart
                ));
            }
        } catch (Exception e) {
            log.warn("Failed to generate evolution chart: {}", e.getMessage());
        }
        
        // History table
        sb.append("<table>");
        sb.append("<thead><tr><th>Date</th><th>Security Score</th><th>Total Vulnerabilities</th><th>Critical</th><th>High</th><th>Medium</th><th>Low</th></tr></thead>");
        sb.append("<tbody>");
        
        for (var entry : reportData.getPipelineHistory()) {
            String date = entry.get("createdAt") != null ? 
                entry.get("createdAt").toString().substring(0, Math.min(19, entry.get("createdAt").toString().length())) : "N/A";
            Double score = entry.get("securityScore") != null ? 
                (Double) entry.get("securityScore") : 0.0;
            Integer vulns = entry.get("totalVulnerabilities") != null ? 
                (Integer) entry.get("totalVulnerabilities") : 0;
            Integer critical = entry.get("criticalCount") != null ? 
                (Integer) entry.get("criticalCount") : 0;
            Integer high = entry.get("highCount") != null ? 
                (Integer) entry.get("highCount") : 0;
            Integer medium = entry.get("mediumCount") != null ? 
                (Integer) entry.get("mediumCount") : 0;
            Integer low = entry.get("lowCount") != null ? 
                (Integer) entry.get("lowCount") : 0;
            
            String scoreClass = score >= 80 ? "low" : score >= 60 ? "medium" : score >= 40 ? "high" : "critical";
            
            sb.append(String.format(
                "<tr><td>%s</td><td class='%s'>%.2f</td><td>%d</td><td class='critical'>%d</td><td class='high'>%d</td><td class='medium'>%d</td><td class='low'>%d</td></tr>",
                date, scoreClass, score, vulns, critical, high, medium, low
            ));
        }
        
        sb.append("</tbody></table>");
        return sb.toString();
    }
}


