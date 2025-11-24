package ma.projet.reportgeneratorservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.dto.request.ReportRequest;
import ma.projet.reportgeneratorservice.model.dto.response.*;
import ma.projet.reportgeneratorservice.model.entity.Report;
import ma.projet.reportgeneratorservice.repository.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReportService {

    private final DataAggregationService aggregationService;
    private final PdfGenerationService pdfGenerationService;
    private final ReportRepository reportRepository;
    private final EmailService emailService;

    /**
     * Generate a new report
     */
    @Transactional
    public ReportResponse generateReport(ReportRequest request) {
        log.info("Generating report for project: {}", request.getProjectId());

        String reportId = UUID.randomUUID().toString();

        try {
            // Step 1: Aggregate data from all services
            AggregatedData aggregatedData = aggregationService.aggregateData(
                    request.getProjectId(),
                    request.getProjectName(),
                    request.getLogId()
            );

            // Step 2: Generate PDF
            String filePath = null;
            if (request.getFormat() == ReportRequest.ReportFormat.PDF ||
                    request.getFormat() == ReportRequest.ReportFormat.ALL) {
                filePath = pdfGenerationService.generatePdfReport(aggregatedData);
            }

            // Step 3: Calculate file size
            Long fileSizeKb = null;
            if (filePath != null) {
                File file = new File(filePath);
                fileSizeKb = file.length() / 1024;
            }

            // Step 4: Save report metadata to database
            Report report = Report.builder()
                    .reportId(reportId)
                    .projectId(request.getProjectId())
                    .projectName(request.getProjectName())
                    .scanDate(LocalDateTime.now())
                    .reportType("SECURITY_SCAN")
                    .format(request.getFormat().name())
                    .securityScore(aggregatedData.getVulnerabilityReport().getScore())
                    .totalVulnerabilities(aggregatedData.getVulnerabilityReport().getTotalVulnerabilities())
                    .criticalCount(aggregatedData.getVulnerabilityReport().getSeverityCounts().get("CRITICAL"))
                    .highCount(aggregatedData.getVulnerabilityReport().getSeverityCounts().get("HIGH"))
                    .mediumCount(aggregatedData.getVulnerabilityReport().getSeverityCounts().get("MEDIUM"))
                    .lowCount(aggregatedData.getVulnerabilityReport().getSeverityCounts().get("LOW"))
                    .totalAnomalies(aggregatedData.getAnomalyReport().getTotalAnomalies())
                    .fixesAvailable(aggregatedData.getFixSuggestions().getTotalFixesAvailable())
                    .status("COMPLETED")
                    .filePath(filePath)
                    .fileSizeKb(fileSizeKb)
                    .build();

            reportRepository.save(report);

            // Step 5: Send email if requested
            if (request.isSendEmail() && request.getEmailRecipients() != null) {
                emailService.sendReportEmail(
                        request.getEmailRecipients(),
                        report,
                        filePath
                );
            }

            log.info("Report generated successfully: {}", reportId);

            return buildReportResponse(report);

        } catch (Exception e) {
            log.error("Error generating report", e);

            // Save failed report
            Report failedReport = Report.builder()
                    .reportId(reportId)
                    .projectId(request.getProjectId())
                    .projectName(request.getProjectName())
                    .scanDate(LocalDateTime.now())
                    .reportType("SECURITY_SCAN")
                    .format(request.getFormat().name())
                    .status("FAILED")
                    .build();

            reportRepository.save(failedReport);

            throw new RuntimeException("Failed to generate report", e);
        }
    }

    /**
     * Get report by ID
     */
    public Report getReportById(String reportId) {
        return reportRepository.findByReportId(reportId)
                .orElseThrow(() -> new RuntimeException("Report not found: " + reportId));
    }

    /**
     * Get report history for a project
     */
    public List<ReportResponse> getReportHistory(String projectId) {
        return reportRepository.findByProjectIdOrderByScanDateDesc(projectId)
                .stream()
                .map(this::buildReportResponse)
                .collect(Collectors.toList());
    }

    /**
     * Build response DTO from entity
     */
    private ReportResponse buildReportResponse(Report report) {
        return ReportResponse.builder()
                .reportId(report.getReportId())
                .projectId(report.getProjectId())
                .projectName(report.getProjectName())
                .format(report.getFormat())
                .status(report.getStatus())
                .securityScore(report.getSecurityScore())
                .totalVulnerabilities(report.getTotalVulnerabilities())
                .totalAnomalies(report.getTotalAnomalies())
                .fixesAvailable(report.getFixesAvailable())
                .downloadUrl("/api/reports/" + report.getReportId() + "/pdf")
                .createdAt(report.getCreatedAt())
                .build();
    }
}