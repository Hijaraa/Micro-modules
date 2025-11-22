package ma.projet.reportgeneratorservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.dto.response.AggregatedData;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.*;
import org.openpdf.text.DocumentException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import org.xhtmlrenderer.pdf.ITextRenderer;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class PdfGenerationService {

    private final ChartService chartService;

    @Value("${report.storage.base-path:./reports}")
    private String basePath;

    public String generatePdfReport(AggregatedData data) {
        log.info("Starting PDF generation for project: {}", data.getProjectId());

        try {
            // Create directory
            Path reportDir = Paths.get(basePath, "pdf");
            Files.createDirectories(reportDir);

            // Generate filename
            String fileName = String.format("security-report-%s-%s.pdf",
                    data.getProjectId(),
                    LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
            );

            File outputFile = reportDir.resolve(fileName).toFile();

            // Generate charts
            byte[] chart1 = chartService.generateSeverityPieChart(data.getVulnerabilityReport().getSeverityCounts());
            byte[] chart2 = chartService.generateTopIssuesBarChart(data.getVulnerabilityReport().getTopIssues());

            // Create PDF
            try (PDDocument document = new PDDocument()) {

                // PAGE 1 - COVER
                addCoverPage(document, data);

                // PAGE 2 - SUMMARY
                addSummaryPage(document, data);

                // PAGE 3 - CHARTS
                addChartsPage(document, chart1, chart2);

                // PAGE 4 - VULNERABILITIES
                addVulnerabilitiesPage(document, data);

                // PAGE 5 - RECOMMENDATIONS
                addRecommendationsPage(document, data);

                document.save(outputFile);
                log.info("PDF generated successfully: {}", outputFile.getAbsolutePath());
            }

            return outputFile.getAbsolutePath();

        } catch (IOException e) {
            log.error("Error generating PDF", e);
            throw new RuntimeException("Failed to generate PDF", e);
        }
    }

    private void addCoverPage(PDDocument document, AggregatedData data) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            float y = 700;

            // Title
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 32);
            content.beginText();
            content.newLineAtOffset(100, y);
            content.showText("Security Report");
            content.endText();
            y -= 60;

            // Project name
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 18);
            content.beginText();
            content.newLineAtOffset(100, y);
            content.showText(data.getProjectName());
            content.endText();
            y -= 100;

            // Security Score
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 48);
            content.beginText();
            content.newLineAtOffset(250, y);
            content.showText(data.getVulnerabilityReport().getScore().toString());
            content.endText();
            y -= 30;

            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 14);
            content.beginText();
            content.newLineAtOffset(220, y);
            content.showText("Security Score (0-10)");
            content.endText();
            y -= 80;

            // Date
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
            content.beginText();
            content.newLineAtOffset(100, y);
            content.showText("Generated: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
            content.endText();
            y -= 20;

            content.beginText();
            content.newLineAtOffset(100, y);
            content.showText("Project ID: " + data.getProjectId());
            content.endText();
        }
    }

    private void addSummaryPage(PDDocument document, AggregatedData data) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            float y = 750;

            // Title
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Executive Summary");
            content.endText();
            y -= 50;

            // Metrics
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);

            String[] metrics = {
                    "Total Vulnerabilities: " + data.getVulnerabilityReport().getTotalVulnerabilities(),
                    "Critical Issues: " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("CRITICAL", 0),
                    "High Issues: " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("HIGH", 0),
                    "Medium Issues: " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("MEDIUM", 0),
                    "Low Issues: " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("LOW", 0),
                    "",
                    "Total Anomalies: " + data.getAnomalyReport().getTotalAnomalies(),
                    "Fixes Available: " + data.getFixSuggestions().getTotalFixesAvailable(),
                    "Auto-Fixable: " + data.getFixSuggestions().getAutoApplicable(),
                    "",
                    "Compliance Status:",
                    "- OWASP Top 10: " + (data.getVulnerabilityReport().getCompliance().getOwaspTop10().getCompliant() ? "PASS" : "FAIL"),
                    "- SLSA Level: " + data.getVulnerabilityReport().getCompliance().getSlsaLevel() + "/4",
                    "- CIS Benchmark: " + data.getVulnerabilityReport().getCompliance().getCisBenchmark().getScore() + "/100"
            };

            for (String metric : metrics) {
                content.beginText();
                content.newLineAtOffset(70, y);
                content.showText(metric);
                content.endText();
                y -= 25;
            }

            // Key findings
            y -= 30;
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Key Findings:");
            content.endText();
            y -= 30;

            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
            String[] findings = {
                    "- " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("CRITICAL", 0) + " critical security issues require immediate attention",
                    "- " + data.getFixSuggestions().getAutoApplicable() + " issues can be automatically fixed",
                    "- " + data.getAnomalyReport().getTotalAnomalies() + " behavioral anomalies detected",
                    "- Security score trend: " + data.getVulnerabilityReport().getTrend()
            };

            for (String finding : findings) {
                content.beginText();
                content.newLineAtOffset(70, y);
                content.showText(finding);
                content.endText();
                y -= 20;
            }
        }
    }

    private void addChartsPage(PDDocument document, byte[] chart1, byte[] chart2) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            float y = 750;

            // Title
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Visual Analysis");
            content.endText();

            // Chart 1
            if (chart1 != null && chart1.length > 0) {
                BufferedImage img1 = ImageIO.read(new ByteArrayInputStream(chart1));
                org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject pdImage1 =
                        org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory.createFromImage(document, img1);
                content.drawImage(pdImage1, 50, 450, 500, 250);
            }

            // Chart 2
            if (chart2 != null && chart2.length > 0) {
                BufferedImage img2 = ImageIO.read(new ByteArrayInputStream(chart2));
                org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject pdImage2 =
                        org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory.createFromImage(document, img2);
                content.drawImage(pdImage2, 50, 150, 500, 250);
            }
        }
    }

    private void addVulnerabilitiesPage(PDDocument document, AggregatedData data) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            float y = 750;

            // Title
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Top Security Issues");
            content.endText();
            y -= 50;

            // List top issues
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);

            int count = 0;
            for (var issue : data.getVulnerabilityReport().getTopIssues()) {
                if (count >= 10) break;

                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 12);
                content.beginText();
                content.newLineAtOffset(70, y);
                content.showText((count + 1) + ". " + formatRuleName(issue.getRule()));
                content.endText();
                y -= 20;

                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                content.beginText();
                content.newLineAtOffset(90, y);
                content.showText("Occurrences: " + issue.getCount());
                content.endText();
                y -= 30;

                count++;
            }
        }
    }

    private void addRecommendationsPage(PDDocument document, AggregatedData data) throws IOException {
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            float y = 750;

            // Title
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Recommendations");
            content.endText();
            y -= 50;

            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Immediate Actions (Critical Priority):");
            content.endText();
            y -= 30;

            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
            String[] actions = {
                    "1. Address all " + data.getVulnerabilityReport().getSeverityCounts().getOrDefault("CRITICAL", 0) + " critical vulnerabilities immediately",
                    "2. Apply " + data.getFixSuggestions().getAutoApplicable() + " automated security fixes",
                    "3. Investigate and resolve detected anomalies",
                    "4. Review and restrict workflow permissions",
                    "5. Rotate any exposed secrets immediately"
            };

            for (String action : actions) {
                content.beginText();
                content.newLineAtOffset(70, y);
                content.showText(action);
                content.endText();
                y -= 25;
            }

            y -= 30;
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText("Long-term Improvements:");
            content.endText();
            y -= 30;

            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
            String[] improvements = {
                    "- Implement continuous security monitoring",
                    "- Achieve SLSA Level 3 compliance",
                    "- Enable branch protection rules",
                    "- Set up automated dependency updates",
                    "- Conduct regular security audits"
            };

            for (String improvement : improvements) {
                content.beginText();
                content.newLineAtOffset(70, y);
                content.showText(improvement);
                content.endText();
                y -= 25;
            }

            // Footer
            y = 50;
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
            content.beginText();
            content.newLineAtOffset(200, y);
            content.showText("End of Report - Generated by Security Scanner");
            content.endText();
        }
    }

    private String formatRuleName(String ruleName) {
        // Replace underscores with spaces and convert the whole string to lowercase
        String lowerCaseName = ruleName.replace("_", " ").toLowerCase();

        // Use Pattern and Matcher to replace the first character of each word with uppercase
        Pattern pattern = Pattern.compile("\\b[a-z]");
        Matcher matcher = pattern.matcher(lowerCaseName);
        StringBuffer result = new StringBuffer();

        // Replace each match with its uppercase version
        while (matcher.find()) {
            matcher.appendReplacement(result, matcher.group().toUpperCase());
        }
        matcher.appendTail(result);

        return result.toString();
    }

}