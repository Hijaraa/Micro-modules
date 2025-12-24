package com.safeops.reportgenerator.controller;

import com.safeops.reportgenerator.model.Report;
import com.safeops.reportgenerator.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Report API", description = "API for managing and retrieving security reports")
public class ReportController {
    
    private final ReportService reportService;
    
    @GetMapping("/{id}")
    @Operation(summary = "Get report by ID", description = "Retrieve a report in the specified format (PDF, HTML, or SARIF)")
    public ResponseEntity<Resource> getReport(
            @PathVariable String id,
            @RequestParam(required = false, defaultValue = "pdf") String format) {
        try {
            Report report = reportService.getReportById(id);
            
            // Determine file path based on format
            Path filePath;
            String basePath = report.getFilePath();
            
            if ("html".equalsIgnoreCase(format)) {
                // Replace pdf directory with html and extension
                if (basePath.contains("/pdf/")) {
                    filePath = Paths.get(basePath.replace("/pdf/", "/html/").replace(".pdf", ".html"));
                } else if (basePath.contains("\\pdf\\")) {
                    filePath = Paths.get(basePath.replace("\\pdf\\", "\\html\\").replace(".pdf", ".html"));
                } else {
                    // Fallback: construct path from report ID
                    filePath = Paths.get("./reports/html/report_" + id + ".html");
                }
            } else if ("sarif".equalsIgnoreCase(format)) {
                // Replace pdf directory with sarif and extension
                if (basePath.contains("/pdf/")) {
                    filePath = Paths.get(basePath.replace("/pdf/", "/sarif/").replace(".pdf", ".sarif"));
                } else if (basePath.contains("\\pdf\\")) {
                    filePath = Paths.get(basePath.replace("\\pdf\\", "\\sarif\\").replace(".pdf", ".sarif"));
                } else {
                    // Fallback: construct path from report ID
                    filePath = Paths.get("./reports/sarif/report_" + id + ".sarif");
                }
            } else {
                // PDF format - use stored path
                filePath = Paths.get(basePath);
            }
            
            if (!Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }
            
            Resource resource = new FileSystemResource(filePath);
            String contentType = switch (format.toLowerCase()) {
                case "html" -> "text/html; charset=UTF-8";
                case "sarif" -> "application/json; charset=UTF-8";
                default -> "application/pdf";
            };
            
            return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, 
                    "attachment; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
                
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    @GetMapping("/project/{projectName}")
    @Operation(summary = "Get reports by project name", description = "Retrieve all reports for a specific project")
    public ResponseEntity<List<Report>> getReportsByProject(@PathVariable String projectName) {
        try {
            List<Report> reports = reportService.getReportsByProject(projectName);
            return ResponseEntity.ok(reports);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Check if the report generator service is healthy")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Report Generator Service is running");
    }
}


