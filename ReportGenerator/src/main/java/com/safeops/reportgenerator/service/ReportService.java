package com.safeops.reportgenerator.service;

import com.safeops.reportgenerator.dto.ParsedLogMessage;
import com.safeops.reportgenerator.dto.ReportData;
import com.safeops.reportgenerator.model.Report;
import com.safeops.reportgenerator.model.ReportFormat;
import com.safeops.reportgenerator.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {
    
    private final ReportRepository reportRepository;
    private final PDFReportGenerator pdfGenerator;
    private final HTMLReportGenerator htmlGenerator;
    private final SARIFReportGenerator sarifGenerator;
    private final DataAggregationService dataAggregationService;
    
    @Async
    @Transactional
    public CompletableFuture<Report> generateReportAsync(ParsedLogMessage parsedLog) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                log.info("🔄 Async report generation started for project: {}", parsedLog.getProjectName());
                
                // Aggregate data
                ReportData reportData = dataAggregationService.aggregateData(parsedLog);
                String reportId = UUID.randomUUID().toString();
                reportData.setReportId(reportId);
                
                // Generate reports in all formats
                String pdfPath = pdfGenerator.generate(reportData, reportId);
                String htmlPath = htmlGenerator.generate(reportData, reportId);
                String sarifPath = sarifGenerator.generate(reportData, reportId);
                
                // Save report metadata
                Report report = Report.builder()
                    .reportId(reportId)
                    .projectName(parsedLog.getProjectName())
                    .logId(parsedLog.getLogId())
                    .platform(parsedLog.getPlatform())
                    .format(ReportFormat.PDF) // Primary format
                    .filePath(pdfPath)
                    .totalVulnerabilities(parsedLog.getSecretsFound())
                    .criticalCount((int) parsedLog.getSecrets().stream()
                        .filter(s -> "CRITICAL".equalsIgnoreCase(s.getSeverity())).count())
                    .highCount((int) parsedLog.getSecrets().stream()
                        .filter(s -> "HIGH".equalsIgnoreCase(s.getSeverity())).count())
                    .mediumCount((int) parsedLog.getSecrets().stream()
                        .filter(s -> "MEDIUM".equalsIgnoreCase(s.getSeverity())).count())
                    .lowCount((int) parsedLog.getSecrets().stream()
                        .filter(s -> "LOW".equalsIgnoreCase(s.getSeverity())).count())
                    .securityScore(reportData.getSecurityScore())
                    .build();
                
                report = reportRepository.save(report);
                log.info("✅ Async report generation completed for project: {}, reportId: {}", 
                    parsedLog.getProjectName(), reportId);
                return report;
                
            } catch (Exception e) {
                log.error("❌ Error generating report: {}", e.getMessage(), e);
                throw new RuntimeException("Report generation failed", e);
            }
        });
    }
    
    public Report getReportById(String reportId) {
        return reportRepository.findByReportId(reportId)
            .orElseThrow(() -> new RuntimeException("Report not found: " + reportId));
    }
    
    public java.util.List<Report> getReportsByProject(String projectName) {
        return reportRepository.findByProjectNameOrderByCreatedAtDesc(projectName);
    }
}


