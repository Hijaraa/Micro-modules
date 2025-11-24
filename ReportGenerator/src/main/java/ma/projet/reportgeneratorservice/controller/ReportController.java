package ma.projet.reportgeneratorservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.dto.request.ReportRequest;
import ma.projet.reportgeneratorservice.model.dto.response.ReportResponse;
import ma.projet.reportgeneratorservice.model.entity.Report;
import ma.projet.reportgeneratorservice.service.ReportService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    /**
     * Generate a new report
     * POST /api/reports/generate
     */
    @PostMapping("/generate")
    public ResponseEntity<ReportResponse> generateReport(@Valid @RequestBody ReportRequest request) {
        log.info("Received report generation request for project: {}", request.getProjectId());

        try {
            ReportResponse response = reportService.generateReport(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            log.error("Error generating report", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Download PDF report
     * GET /api/reports/{reportId}/pdf
     */
    @GetMapping("/{reportId}/pdf")
    public ResponseEntity<Resource> downloadPdfReport(@PathVariable String reportId) {
        log.info("Download request for report: {}", reportId);

        try {
            Report report = reportService.getReportById(reportId);

            if (report.getFilePath() == null) {
                return ResponseEntity.notFound().build();
            }

            File file = new File(report.getFilePath());
            if (!file.exists()) {
                return ResponseEntity.notFound().build();
            }

            Resource resource = new FileSystemResource(file);

            String filename = "security-report-" + report.getProjectId() + ".pdf";

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .body(resource);

        } catch (Exception e) {
            log.error("Error downloading report", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Get report metadata
     * GET /api/reports/{reportId}
     */
    @GetMapping("/{reportId}")
    public ResponseEntity<Report> getReport(@PathVariable String reportId) {
        try {
            Report report = reportService.getReportById(reportId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Get report history for a project
     * GET /api/reports/history/{projectId}
     */
    @GetMapping("/history/{projectId}")
    public ResponseEntity<List<ReportResponse>> getReportHistory(@PathVariable String projectId) {
        try {
            List<ReportResponse> history = reportService.getReportHistory(projectId);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            log.error("Error fetching report history", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Health check endpoint
     * GET /api/reports/health
     */
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("Report Generator Service is running");
    }
}