package com.safeops.reportgenerator.service;

import com.safeops.reportgenerator.dto.ReportData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
<<<<<<< HEAD
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

=======
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.util.Matrix;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
>>>>>>> main
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
<<<<<<< HEAD
import java.util.ArrayList;
import java.util.List;
=======
import java.util.Base64;
>>>>>>> main

@Service
@RequiredArgsConstructor
@Slf4j
public class PDFReportGenerator {
    
    @Value("${report.storage.pdf}")
    private String storagePath;
    
    private final ChartService chartService;
    
    public String generate(ReportData reportData, String reportId) throws IOException {
        log.info("Generating PDF report: {}", reportId);
        
        // Ensure directory exists
        Path dir = Paths.get(storagePath);
        Files.createDirectories(dir);
        
        String fileName = "report_" + reportId + ".pdf";
        Path filePath = dir.resolve(fileName);
        
        try (PDDocument document = new PDDocument()) {
            int currentPage = 0;
            float pageWidth = PDRectangle.A4.getWidth();
            float pageHeight = PDRectangle.A4.getHeight();
            float margin = 50;
            float lineHeight = 18;
            
            // Page 1: Cover Page
            PDPage coverPage = new PDPage(PDRectangle.A4);
            document.addPage(coverPage);
            currentPage++;
            PDPageContentStream coverStream = new PDPageContentStream(document, coverPage);
            try {
                drawCoverPage(coverStream, reportData, reportId, pageWidth, pageHeight, margin);
            } finally {
                coverStream.close();
            }
            
            // Page 2: Table of Contents
            PDPage tocPage = new PDPage(PDRectangle.A4);
            document.addPage(tocPage);
            currentPage++;
            PDPageContentStream tocStream = new PDPageContentStream(document, tocPage);
            try {
                drawTableOfContents(tocStream, reportData, pageWidth, pageHeight, margin, lineHeight);
            } finally {
                tocStream.close();
            }
            
            // Page 3+: Main Content
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            currentPage++;
            PDPageContentStream contentStream = new PDPageContentStream(document, page);
            float yPosition = pageHeight - margin;
            
            try {
                // Section 1: Executive Summary
                yPosition = drawSectionHeader(contentStream, "1. Executive Summary", margin, yPosition, pageWidth, lineHeight);
                yPosition = drawExecutiveSummary(contentStream, reportData, margin, yPosition, lineHeight, pageWidth);
                
                // Check if we need a new page
                if (yPosition < 150) {
                    contentStream.close();
                    page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    currentPage++;
                    contentStream = new PDPageContentStream(document, page);
                    yPosition = pageHeight - margin;
                    drawHeader(contentStream, reportData.getProjectName(), pageWidth, pageHeight);
                    drawFooter(contentStream, currentPage, pageWidth);
                }
                
                // Section 2: Project Information
                yPosition = drawSectionHeader(contentStream, "2. Project Information", margin, yPosition, pageWidth, lineHeight);
                yPosition = drawProjectInfo(contentStream, reportData, margin, yPosition, lineHeight);
                
                // Check if we need a new page
                if (yPosition < 150) {
                    contentStream.close();
                    page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    currentPage++;
                    contentStream = new PDPageContentStream(document, page);
                    yPosition = pageHeight - margin;
                    drawHeader(contentStream, reportData.getProjectName(), pageWidth, pageHeight);
                    drawFooter(contentStream, currentPage, pageWidth);
                }
                
                // Section 3: Vulnerabilities
                yPosition = drawSectionHeader(contentStream, "3. Vulnerabilities Details", margin, yPosition, pageWidth, lineHeight);
<<<<<<< HEAD
                PDPageContentStream[] streamRef = {contentStream};
                int[] pageRef = {currentPage};
                yPosition = drawVulnerabilitiesTable(streamRef, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, pageRef);
                contentStream = streamRef[0];
                currentPage = pageRef[0];
=======
                yPosition = drawVulnerabilitiesTable(contentStream, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, currentPage);
>>>>>>> main
                
                // Section 4: Recommendations
                if (!reportData.getRecommendations().isEmpty()) {
                    if (yPosition < 200) {
                        contentStream.close();
                        page = new PDPage(PDRectangle.A4);
                        document.addPage(page);
                        currentPage++;
                        contentStream = new PDPageContentStream(document, page);
                        yPosition = pageHeight - margin;
                        drawHeader(contentStream, reportData.getProjectName(), pageWidth, pageHeight);
                        drawFooter(contentStream, currentPage, pageWidth);
                    }
                    yPosition = drawSectionHeader(contentStream, "4. Recommendations", margin, yPosition, pageWidth, lineHeight);
<<<<<<< HEAD
                    streamRef[0] = contentStream;
                    pageRef[0] = currentPage;
                    yPosition = drawRecommendations(streamRef, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, pageRef);
                    contentStream = streamRef[0];
                    currentPage = pageRef[0];
=======
                    yPosition = drawRecommendations(contentStream, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, currentPage);
>>>>>>> main
                }
                
                // Section 5: Pipeline Evolution History
                if (reportData.getPipelineHistory() != null && !reportData.getPipelineHistory().isEmpty()) {
                    if (yPosition < 200) {
                        contentStream.close();
                        page = new PDPage(PDRectangle.A4);
                        document.addPage(page);
                        currentPage++;
                        contentStream = new PDPageContentStream(document, page);
                        yPosition = pageHeight - margin;
                        drawHeader(contentStream, reportData.getProjectName(), pageWidth, pageHeight);
                        drawFooter(contentStream, currentPage, pageWidth);
                    }
                    yPosition = drawSectionHeader(contentStream, "5. Pipeline Evolution History", margin, yPosition, pageWidth, lineHeight);
<<<<<<< HEAD
                    streamRef[0] = contentStream;
                    pageRef[0] = currentPage;
                    drawPipelineHistory(streamRef, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, pageRef);
                    contentStream = streamRef[0];
                    currentPage = pageRef[0];
=======
                    drawPipelineHistory(contentStream, reportData, margin, yPosition, lineHeight, pageWidth, pageHeight, document, currentPage);
>>>>>>> main
                }
            } finally {
                contentStream.close();
            }
            
            document.save(filePath.toFile());
        }
        
        log.info("PDF report generated: {}", filePath);
        return filePath.toString();
    }
    
    private void drawCoverPage(PDPageContentStream stream, ReportData reportData, String reportId, 
                               float pageWidth, float pageHeight, float margin) throws IOException {
        // Background box
        stream.setNonStrokingColor(0.2f, 0.2f, 0.3f);
        stream.addRect(0, 0, pageWidth, pageHeight);
        stream.fill();
        
        // Title
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 32);
        float titleWidth = getTextWidth("DevOps Security Report", new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 32);
        stream.newLineAtOffset((pageWidth - titleWidth) / 2, pageHeight - 200);
        stream.showText("DevOps Security Report");
        stream.endText();
        
        // Subtitle
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 16);
        float subtitleWidth = getTextWidth("Security Analysis Report", new PDType1Font(Standard14Fonts.FontName.HELVETICA), 16);
        stream.newLineAtOffset((pageWidth - subtitleWidth) / 2, pageHeight - 250);
        stream.showText("Security Analysis Report");
        stream.endText();
        
        // Project name box
        stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
        float boxY = pageHeight - 400;
        stream.addRect(margin, boxY - 40, pageWidth - 2 * margin, 80);
        stream.fill();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
        float projectWidth = getTextWidth(reportData.getProjectName(), new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 24);
        stream.newLineAtOffset((pageWidth - projectWidth) / 2, boxY);
        stream.showText(reportData.getProjectName());
        stream.endText();
        
        // Report ID
        stream.setNonStrokingColor(0.7f, 0.7f, 0.7f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
        stream.newLineAtOffset(margin, 100);
        stream.showText("Report ID: " + reportId);
        stream.endText();
        
        // Date
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy"));
        float dateWidth = getTextWidth("Generated: " + date, new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
        stream.newLineAtOffset(pageWidth - margin - dateWidth, 100);
        stream.showText("Generated: " + date);
        stream.endText();
    }
    
    private void drawTableOfContents(PDPageContentStream stream, ReportData reportData, 
                                    float pageWidth, float pageHeight, float margin, float lineHeight) throws IOException {
        drawHeader(stream, reportData.getProjectName(), pageWidth, pageHeight);
        
        float yPos = pageHeight - margin - 60;
        
        // Title
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 20);
        stream.newLineAtOffset(margin, yPos);
        stream.showText("Table of Contents");
        stream.endText();
        yPos -= 40;
        
        // TOC entries
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
        yPos = addText(stream, "1. Executive Summary ......................... 3", margin + 20, yPos, lineHeight);
        yPos = addText(stream, "2. Project Information ....................... 4", margin + 20, yPos, lineHeight);
        yPos = addText(stream, "3. Vulnerabilities Details ................... 5", margin + 20, yPos, lineHeight);
        if (!reportData.getRecommendations().isEmpty()) {
            yPos = addText(stream, "4. Recommendations .......................... 6", margin + 20, yPos, lineHeight);
        }
        if (reportData.getPipelineHistory() != null && !reportData.getPipelineHistory().isEmpty()) {
            yPos = addText(stream, "5. Pipeline Evolution History ............... 7", margin + 20, yPos, lineHeight);
        }
        
        drawFooter(stream, 2, pageWidth);
    }
    
    private void drawHeader(PDPageContentStream stream, String projectName, float pageWidth, float pageHeight) throws IOException {
        float margin = 50f;
        // Header line
        stream.setStrokingColor(0.3f, 0.4f, 0.6f);
        stream.setLineWidth(2);
        stream.moveTo(margin, pageHeight - 30);
        stream.lineTo(pageWidth - margin, pageHeight - 30);
        stream.stroke();
        
        // Project name
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(margin, pageHeight - 25);
        stream.showText(projectName);
        stream.endText();
        
        // Report title
        float titleWidth = getTextWidth("DevOps Security Report", new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
        stream.newLineAtOffset(pageWidth - margin - titleWidth, pageHeight - 25);
        stream.showText("DevOps Security Report");
        stream.endText();
    }
    
    private void drawFooter(PDPageContentStream stream, int pageNumber, float pageWidth) throws IOException {
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
        stream.setNonStrokingColor(0.5f, 0.5f, 0.5f);
        float pageText = getTextWidth("Page " + pageNumber, new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
        stream.newLineAtOffset((pageWidth - pageText) / 2, 30);
        stream.showText("Page " + pageNumber);
        stream.endText();
    }
    
    private float drawSectionHeader(PDPageContentStream stream, String title, float margin, float yPos, 
                                   float pageWidth, float lineHeight) throws IOException {
        yPos -= 20;
        
        // Section number background
        stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
        stream.addRect(margin, yPos - 15, 5, 20);
        stream.fill();
        
        // Section title
        stream.setNonStrokingColor(0f, 0f, 0f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 16);
        stream.newLineAtOffset(margin + 10, yPos);
        stream.showText(title);
        stream.endText();
        
        // Underline
        stream.setStrokingColor(0.3f, 0.4f, 0.6f);
        stream.setLineWidth(1);
        stream.moveTo(margin, yPos - 5);
        stream.lineTo(pageWidth - margin, yPos - 5);
        stream.stroke();
        
        return yPos - 30;
    }
    
    private float drawExecutiveSummary(PDPageContentStream stream, ReportData reportData, float margin, 
                                       float yPos, float lineHeight, float pageWidth) throws IOException {
        // Security Score Box
        float boxWidth = (pageWidth - 3 * margin) / 2;
        float boxHeight = 80;
        
        // Score box
        stream.setNonStrokingColor(0.95f, 0.95f, 0.95f);
        stream.addRect(margin, yPos - boxHeight, boxWidth, boxHeight);
        stream.fill();
        stream.setStrokingColor(0.3f, 0.4f, 0.6f);
        stream.setLineWidth(1);
        stream.addRect(margin, yPos - boxHeight, boxWidth, boxHeight);
        stream.stroke();
        
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.setNonStrokingColor(0.3f, 0.3f, 0.3f);
        stream.newLineAtOffset(margin + 10, yPos - 20);
        stream.showText("Security Score");
        stream.endText();
        
        // Color based on score
        double score = reportData.getSecurityScore();
        if (score >= 80) {
            stream.setNonStrokingColor(0.2f, 0.7f, 0.3f); // Green
        } else if (score >= 60) {
            stream.setNonStrokingColor(0.9f, 0.7f, 0.1f); // Yellow
        } else if (score >= 40) {
            stream.setNonStrokingColor(0.9f, 0.5f, 0.1f); // Orange
        } else {
            stream.setNonStrokingColor(0.9f, 0.2f, 0.2f); // Red
        }
        
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 28);
        String scoreText = String.format("%.1f", score);
        float scoreWidth = getTextWidth(scoreText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 28);
        stream.newLineAtOffset(margin + (boxWidth - scoreWidth) / 2, yPos - 55);
        stream.showText(scoreText);
        stream.endText();
        
        // Vulnerabilities box
        float vulnBoxX = margin + boxWidth + margin;
        stream.setNonStrokingColor(0.95f, 0.95f, 0.95f);
        stream.addRect(vulnBoxX, yPos - boxHeight, boxWidth, boxHeight);
        stream.fill();
        stream.setStrokingColor(0.3f, 0.4f, 0.6f);
        stream.addRect(vulnBoxX, yPos - boxHeight, boxWidth, boxHeight);
        stream.stroke();
        
        stream.setNonStrokingColor(0f, 0f, 0f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(vulnBoxX + 10, yPos - 20);
        stream.showText("Total Vulnerabilities");
        stream.endText();
        
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 28);
        String vulnText = String.valueOf(reportData.getTotalVulnerabilities());
        float vulnWidth = getTextWidth(vulnText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 28);
        stream.newLineAtOffset(vulnBoxX + (boxWidth - vulnWidth) / 2, yPos - 55);
        stream.showText(vulnText);
        stream.endText();
        
        yPos -= boxHeight + 20;
        
        // Severity breakdown
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 12);
        yPos = addText(stream, "Severity Breakdown:", margin, yPos, lineHeight);
        
        float severityBoxWidth = (pageWidth - 3 * margin) / 4;
        float severityBoxHeight = 50;
        float severityY = yPos - severityBoxHeight;
        
        // Critical
        stream.setNonStrokingColor(0.9f, 0.2f, 0.2f);
        stream.addRect(margin, severityY, severityBoxWidth, severityBoxHeight);
        stream.fill();
        stream.setStrokingColor(0.7f, 0.1f, 0.1f);
        stream.addRect(margin, severityY, severityBoxWidth, severityBoxHeight);
        stream.stroke();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(margin + 5, severityY + 30);
        stream.showText("CRITICAL");
        stream.endText();
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        String criticalText = String.valueOf(reportData.getCriticalCount());
        float criticalWidth = getTextWidth(criticalText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        stream.newLineAtOffset(margin + (severityBoxWidth - criticalWidth) / 2, severityY + 10);
        stream.showText(criticalText);
        stream.endText();
        
        // High
        float highX = margin + severityBoxWidth + margin / 2;
        stream.setNonStrokingColor(0.9f, 0.5f, 0.1f);
        stream.addRect(highX, severityY, severityBoxWidth, severityBoxHeight);
        stream.fill();
        stream.setStrokingColor(0.7f, 0.3f, 0.1f);
        stream.addRect(highX, severityY, severityBoxWidth, severityBoxHeight);
        stream.stroke();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(highX + 5, severityY + 30);
        stream.showText("HIGH");
        stream.endText();
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        String highText = String.valueOf(reportData.getHighCount());
        float highTextWidth = getTextWidth(highText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        stream.newLineAtOffset(highX + (severityBoxWidth - highTextWidth) / 2, severityY + 10);
        stream.showText(highText);
        stream.endText();
        
        // Medium
        float mediumX = highX + severityBoxWidth + margin / 2;
        stream.setNonStrokingColor(0.9f, 0.7f, 0.1f);
        stream.addRect(mediumX, severityY, severityBoxWidth, severityBoxHeight);
        stream.fill();
        stream.setStrokingColor(0.7f, 0.5f, 0.1f);
        stream.addRect(mediumX, severityY, severityBoxWidth, severityBoxHeight);
        stream.stroke();
        
        stream.setNonStrokingColor(0f, 0f, 0f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(mediumX + 5, severityY + 30);
        stream.showText("MEDIUM");
        stream.endText();
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        String mediumText = String.valueOf(reportData.getMediumCount());
        float mediumTextWidth = getTextWidth(mediumText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        stream.newLineAtOffset(mediumX + (severityBoxWidth - mediumTextWidth) / 2, severityY + 10);
        stream.showText(mediumText);
        stream.endText();
        
        // Low
        float lowX = mediumX + severityBoxWidth + margin / 2;
        stream.setNonStrokingColor(0.2f, 0.7f, 0.3f);
        stream.addRect(lowX, severityY, severityBoxWidth, severityBoxHeight);
        stream.fill();
        stream.setStrokingColor(0.1f, 0.5f, 0.2f);
        stream.addRect(lowX, severityY, severityBoxWidth, severityBoxHeight);
        stream.stroke();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(lowX + 5, severityY + 30);
        stream.showText("LOW");
        stream.endText();
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        String lowText = String.valueOf(reportData.getLowCount());
        float lowTextWidth = getTextWidth(lowText, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18);
        stream.newLineAtOffset(lowX + (severityBoxWidth - lowTextWidth) / 2, severityY + 10);
        stream.showText(lowText);
        stream.endText();
        
        return severityY - 20;
    }
    
    private float drawProjectInfo(PDPageContentStream stream, ReportData reportData, float margin, 
                                 float yPos, float lineHeight) throws IOException {
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
        
        yPos = addText(stream, "Project Name: " + reportData.getProjectName(), margin + 20, yPos, lineHeight);
        yPos = addText(stream, "Platform: " + (reportData.getPlatform() != null ? reportData.getPlatform() : "N/A"), margin + 20, yPos, lineHeight);
        yPos = addText(stream, "Pipeline ID: " + (reportData.getPipelineId() != null ? reportData.getPipelineId() : "N/A"), margin + 20, yPos, lineHeight);
        yPos = addText(stream, "Branch: " + (reportData.getBranch() != null ? reportData.getBranch() : "N/A"), margin + 20, yPos, lineHeight);
        yPos = addText(stream, "Commit SHA: " + (reportData.getCommitSha() != null ? reportData.getCommitSha() : "N/A"), margin + 20, yPos, lineHeight);
        yPos = addText(stream, "Generated: " + (reportData.getGeneratedAt() != null ? reportData.getGeneratedAt() : "N/A"), margin + 20, yPos, lineHeight);
        
        return yPos;
    }
    
<<<<<<< HEAD
    private float drawVulnerabilitiesTable(PDPageContentStream[] streamRef, ReportData reportData, float margin, 
                                           float yPos, float lineHeight, float pageWidth, float pageHeight,
                                           PDDocument document, int[] pageRef) throws IOException {
        PDPageContentStream stream = streamRef[0];
        int currentPage = pageRef[0];
        
=======
    private float drawVulnerabilitiesTable(PDPageContentStream stream, ReportData reportData, float margin, 
                                           float yPos, float lineHeight, float pageWidth, float pageHeight,
                                           PDDocument document, int currentPage) throws IOException {
>>>>>>> main
        if (reportData.getVulnerabilities() == null || reportData.getVulnerabilities().isEmpty()) {
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
            yPos = addText(stream, "No vulnerabilities detected.", margin + 20, yPos, lineHeight);
            return yPos;
        }
        
        float tableWidth = pageWidth - 2 * margin;
        float colWidth = tableWidth / 4;
        float rowHeight = 25;
        float headerY = yPos;
        
        // Table header
        stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
        stream.addRect(margin, headerY - rowHeight, tableWidth, rowHeight);
        stream.fill();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        stream.newLineAtOffset(margin + 5, headerY - 18);
        stream.showText("Type");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Severity");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Line");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Value (Masked)");
        stream.endText();
        
        yPos = headerY - rowHeight;
        
        // Table rows
        stream.setNonStrokingColor(0f, 0f, 0f);
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
        
        int rowCount = 0;
        for (var vuln : reportData.getVulnerabilities()) {
            if (yPos < 100) {
                stream.close();
                PDPage newPage = new PDPage(PDRectangle.A4);
                document.addPage(newPage);
                currentPage++;
                stream = new PDPageContentStream(document, newPage);
<<<<<<< HEAD
                streamRef[0] = stream; // Update reference
                pageRef[0] = currentPage; // Update page number
=======
>>>>>>> main
                drawHeader(stream, reportData.getProjectName(), pageWidth, pageHeight);
                drawFooter(stream, currentPage, pageWidth);
                yPos = pageHeight - margin - 60;
                
                // Redraw header
                stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
                stream.addRect(margin, yPos - rowHeight, tableWidth, rowHeight);
                stream.fill();
                
                stream.setNonStrokingColor(1f, 1f, 1f);
                stream.beginText();
                stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
                stream.newLineAtOffset(margin + 5, yPos - 18);
                stream.showText("Type");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Severity");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Line");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Value (Masked)");
                stream.endText();
                yPos -= rowHeight;
            }
            
            // Row background (alternating)
            if (rowCount % 2 == 0) {
                stream.setNonStrokingColor(0.95f, 0.95f, 0.95f);
                stream.addRect(margin, yPos - rowHeight, tableWidth, rowHeight);
                stream.fill();
            }
            
            // Row border
            stream.setStrokingColor(0.8f, 0.8f, 0.8f);
            stream.setLineWidth(0.5f);
            stream.moveTo(margin, yPos);
            stream.lineTo(margin + tableWidth, yPos);
            stream.stroke();
            
            stream.setNonStrokingColor(0f, 0f, 0f);
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
            stream.newLineAtOffset(margin + 5, yPos - 18);
            
            // Type
            String type = vuln.getSecretType() != null ? vuln.getSecretType() : "N/A";
            if (type.length() > 20) type = type.substring(0, 17) + "...";
            stream.showText(type);
            
            // Severity with color
            String severity = vuln.getSeverity() != null ? vuln.getSeverity() : "N/A";
            stream.newLineAtOffset(colWidth, 0);
            if (severity.equals("CRITICAL")) {
                stream.setNonStrokingColor(0.9f, 0.2f, 0.2f);
            } else if (severity.equals("HIGH")) {
                stream.setNonStrokingColor(0.9f, 0.5f, 0.1f);
            } else if (severity.equals("MEDIUM")) {
                stream.setNonStrokingColor(0.9f, 0.7f, 0.1f);
            } else {
                stream.setNonStrokingColor(0.2f, 0.7f, 0.3f);
            }
            stream.showText(severity);
            stream.setNonStrokingColor(0f, 0f, 0f);
            
            // Line number
            stream.newLineAtOffset(colWidth, 0);
            stream.showText(String.valueOf(vuln.getLineNumber() != null ? vuln.getLineNumber() : 0));
            
            // Masked value
            stream.newLineAtOffset(colWidth, 0);
            String masked = maskValue(vuln.getMatchedValue());
            if (masked.length() > 25) masked = masked.substring(0, 22) + "...";
            stream.showText(masked);
            stream.endText();
            
            yPos -= rowHeight;
            rowCount++;
        }
        
        return yPos;
    }
    
<<<<<<< HEAD
    private float drawRecommendations(PDPageContentStream[] streamRef, ReportData reportData, float margin, 
                                     float yPos, float lineHeight, float pageWidth, float pageHeight,
                                     PDDocument document, int[] pageRef) throws IOException {
        PDPageContentStream stream = streamRef[0];
        int currentPage = pageRef[0];
        
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
        
        int recNum = 1;
        float boxMargin = 20f;
        float textMargin = 10f;
        float boxWidth = pageWidth - 2 * margin - 2 * boxMargin;
        float fontSize = 10f;
        PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        
        for (String recommendation : reportData.getRecommendations()) {
            String fullText = recNum + ". " + recommendation;
            
            // Calculate how many lines we need
            List<String> lines = wrapText(fullText, font, fontSize, boxWidth - 2 * textMargin);
            float calculatedBoxHeight = (lines.size() * lineHeight) + (2 * textMargin);
            
            // Check if we need a new page
            if (yPos - calculatedBoxHeight < 100) {
=======
    private float drawRecommendations(PDPageContentStream stream, ReportData reportData, float margin, 
                                     float yPos, float lineHeight, float pageWidth, float pageHeight,
                                     PDDocument document, int currentPage) throws IOException {
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
        
        int recNum = 1;
        for (String recommendation : reportData.getRecommendations()) {
            if (yPos < 100) {
>>>>>>> main
                stream.close();
                PDPage newPage = new PDPage(PDRectangle.A4);
                document.addPage(newPage);
                currentPage++;
                stream = new PDPageContentStream(document, newPage);
<<<<<<< HEAD
                streamRef[0] = stream; // Update reference
                pageRef[0] = currentPage; // Update page number
=======
>>>>>>> main
                drawHeader(stream, reportData.getProjectName(), pageWidth, pageHeight);
                drawFooter(stream, currentPage, pageWidth);
                yPos = pageHeight - margin - 60;
            }
            
<<<<<<< HEAD
            // Draw recommendation box with calculated height
            stream.setNonStrokingColor(1f, 1f, 0.9f);
            stream.addRect(margin + boxMargin, yPos - calculatedBoxHeight, boxWidth, calculatedBoxHeight);
            stream.fill();
            stream.setStrokingColor(0.9f, 0.7f, 0.1f);
            stream.setLineWidth(1);
            stream.addRect(margin + boxMargin, yPos - calculatedBoxHeight, boxWidth, calculatedBoxHeight);
            stream.stroke();
            
            // Draw text with wrapping
            stream.setNonStrokingColor(0f, 0f, 0f);
            stream.setFont(font, fontSize);
            float textY = yPos - textMargin - lineHeight;
            
            for (String line : lines) {
                stream.beginText();
                stream.newLineAtOffset(margin + boxMargin + textMargin, textY);
                stream.showText(line);
                stream.endText();
                textY -= lineHeight;
            }
            
            yPos -= calculatedBoxHeight + 10;
=======
            // Recommendation box
            stream.setNonStrokingColor(1f, 1f, 0.9f);
            float boxHeight = Math.min(60, lineHeight * 3);
            stream.addRect(margin + 20, yPos - boxHeight, pageWidth - 2 * margin - 40, boxHeight);
            stream.fill();
            stream.setStrokingColor(0.9f, 0.7f, 0.1f);
            stream.setLineWidth(1);
            stream.addRect(margin + 20, yPos - boxHeight, pageWidth - 2 * margin - 40, boxHeight);
            stream.stroke();
            
            stream.setNonStrokingColor(0f, 0f, 0f);
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
            stream.newLineAtOffset(margin + 30, yPos - 20);
            stream.showText(recNum + ". " + recommendation);
            stream.endText();
            
            yPos -= boxHeight + 10;
>>>>>>> main
            recNum++;
        }
        
        return yPos;
    }
    
<<<<<<< HEAD
    private void drawPipelineHistory(PDPageContentStream[] streamRef, ReportData reportData, float margin, 
                                    float yPos, float lineHeight, float pageWidth, float pageHeight,
                                    PDDocument document, int[] pageRef) throws IOException {
        PDPageContentStream stream = streamRef[0];
        int currentPage = pageRef[0];
        
=======
    private void drawPipelineHistory(PDPageContentStream stream, ReportData reportData, float margin, 
                                    float yPos, float lineHeight, float pageWidth, float pageHeight,
                                    PDDocument document, int currentPage) throws IOException {
>>>>>>> main
        float tableWidth = pageWidth - 2 * margin;
        float colWidth = tableWidth / 7;
        float rowHeight = 20;
        
        // Table header
        stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
        stream.addRect(margin, yPos - rowHeight, tableWidth, rowHeight);
        stream.fill();
        
        stream.setNonStrokingColor(1f, 1f, 1f);
        stream.beginText();
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 9);
        stream.newLineAtOffset(margin + 5, yPos - 15);
        stream.showText("Date");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Score");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Total");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Critical");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("High");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Medium");
        stream.newLineAtOffset(colWidth, 0);
        stream.showText("Low");
        stream.endText();
        
        yPos -= rowHeight;
        
        // History entries (limit to 10)
        stream.setNonStrokingColor(0f, 0f, 0f);
        stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
        
        int count = 0;
        for (var entry : reportData.getPipelineHistory()) {
            if (count >= 10) break;
            if (yPos < 80) {
                stream.close();
                PDPage newPage = new PDPage(PDRectangle.A4);
                document.addPage(newPage);
                currentPage++;
                stream = new PDPageContentStream(document, newPage);
<<<<<<< HEAD
                streamRef[0] = stream; // Update reference
                pageRef[0] = currentPage; // Update page number
                drawHeader(stream, reportData.getProjectName(), pageWidth, pageHeight);
                drawFooter(stream, currentPage, pageWidth);
                yPos = pageHeight - margin - 60;
                
                // Redraw table header
                stream.setNonStrokingColor(0.3f, 0.4f, 0.6f);
                stream.addRect(margin, yPos - rowHeight, tableWidth, rowHeight);
                stream.fill();
                
                stream.setNonStrokingColor(1f, 1f, 1f);
                stream.beginText();
                stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 9);
                stream.newLineAtOffset(margin + 5, yPos - 15);
                stream.showText("Date");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Score");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Total");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Critical");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("High");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Medium");
                stream.newLineAtOffset(colWidth, 0);
                stream.showText("Low");
                stream.endText();
                yPos -= rowHeight;
=======
                drawHeader(stream, reportData.getProjectName(), pageWidth, pageHeight);
                drawFooter(stream, currentPage, pageWidth);
                yPos = pageHeight - margin - 60;
>>>>>>> main
            }
            
            String date = entry.get("createdAt") != null ? 
                entry.get("createdAt").toString().substring(0, Math.min(10, entry.get("createdAt").toString().length())) : "N/A";
            Double score = entry.get("securityScore") != null ? (Double) entry.get("securityScore") : 0.0;
            Integer vulns = entry.get("totalVulnerabilities") != null ? (Integer) entry.get("totalVulnerabilities") : 0;
            Integer critical = entry.get("criticalCount") != null ? (Integer) entry.get("criticalCount") : 0;
            Integer high = entry.get("highCount") != null ? (Integer) entry.get("highCount") : 0;
            Integer medium = entry.get("mediumCount") != null ? (Integer) entry.get("mediumCount") : 0;
            Integer low = entry.get("lowCount") != null ? (Integer) entry.get("lowCount") : 0;
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 5, yPos - 12);
            stream.showText(date);
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + colWidth + 5, yPos - 12);
            stream.showText(String.format("%.1f", score));
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 2 * colWidth + 5, yPos - 12);
            stream.showText(String.valueOf(vulns));
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 3 * colWidth + 5, yPos - 12);
            stream.showText(String.valueOf(critical));
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 4 * colWidth + 5, yPos - 12);
            stream.showText(String.valueOf(high));
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 5 * colWidth + 5, yPos - 12);
            stream.showText(String.valueOf(medium));
            stream.endText();
            
            stream.beginText();
            stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 8);
            stream.newLineAtOffset(margin + 6 * colWidth + 5, yPos - 12);
            stream.showText(String.valueOf(low));
            stream.endText();
            
            yPos -= rowHeight;
            count++;
        }
    }
    
    private String maskValue(String value) {
        if (value == null || value.length() <= 8) {
            return "***";
        }
        return value.substring(0, 4) + "****" + value.substring(value.length() - 4);
    }
    
    private float getTextWidth(String text, PDType1Font font, float fontSize) {
        try {
            return font.getStringWidth(text) / 1000 * fontSize;
        } catch (Exception e) {
            return text.length() * fontSize * 0.6f; // Approximation
        }
    }
    
    private float addText(PDPageContentStream contentStream, String text, float x, float y, float lineHeight) throws IOException {
        contentStream.beginText();
        contentStream.newLineAtOffset(x, y);
        contentStream.showText(text);
        contentStream.endText();
        return y - lineHeight;
    }
<<<<<<< HEAD
    
    /**
     * Wraps text to fit within the specified width
     */
    private List<String> wrapText(String text, PDType1Font font, float fontSize, float maxWidth) {
        List<String> lines = new ArrayList<>();
        if (text == null || text.isEmpty()) {
            return lines;
        }
        
        String[] words = text.split(" ");
        StringBuilder currentLine = new StringBuilder();
        
        for (String word : words) {
            String testLine = currentLine.length() > 0 ? currentLine + " " + word : word;
            float testWidth = getTextWidth(testLine, font, fontSize);
            
            if (testWidth <= maxWidth) {
                currentLine.append(currentLine.length() > 0 ? " " : "").append(word);
            } else {
                if (currentLine.length() > 0) {
                    lines.add(currentLine.toString());
                    currentLine = new StringBuilder(word);
                } else {
                    // Word is too long, split it
                    lines.add(word);
                }
            }
        }
        
        if (currentLine.length() > 0) {
            lines.add(currentLine.toString());
        }
        
        return lines.isEmpty() ? List.of(text) : lines;
    }
=======
>>>>>>> main
}


