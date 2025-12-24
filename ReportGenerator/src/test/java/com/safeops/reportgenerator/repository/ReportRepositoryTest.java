package com.safeops.reportgenerator.repository;

import com.safeops.reportgenerator.model.Report;
import com.safeops.reportgenerator.model.ReportFormat;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class ReportRepositoryTest {

    @Autowired
    private ReportRepository reportRepository;

    private Report testReport;

    @BeforeEach
    void setUp() {
        testReport = Report.builder()
            .reportId("test-report-123")
            .projectName("test-project")
            .logId("test-log-123")
            .platform("GITHUB")
            .format(ReportFormat.PDF)
            .filePath("/reports/pdf/report_test.pdf")
            .totalVulnerabilities(5)
            .criticalCount(1)
            .highCount(2)
            .mediumCount(1)
            .lowCount(1)
            .securityScore(75.5)
            .createdAt(Instant.now())
            .updatedAt(Instant.now())
            .build();
    }

    @Test
    void testSaveReport() {
        Report saved = reportRepository.save(testReport);
        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getReportId()).isEqualTo("test-report-123");
    }

    @Test
    void testFindByReportId() {
        reportRepository.save(testReport);
        Optional<Report> found = reportRepository.findByReportId("test-report-123");
        assertThat(found).isPresent();
        assertThat(found.get().getProjectName()).isEqualTo("test-project");
    }

    @Test
    void testFindByProjectName() {
        reportRepository.save(testReport);
        List<Report> reports = reportRepository.findByProjectNameOrderByCreatedAtDesc("test-project");
        assertThat(reports).hasSize(1);
        assertThat(reports.get(0).getReportId()).isEqualTo("test-report-123");
    }

    @Test
    void testFindByLogId() {
        reportRepository.save(testReport);
        List<Report> reports = reportRepository.findByLogId("test-log-123");
        assertThat(reports).hasSize(1);
        assertThat(reports.get(0).getLogId()).isEqualTo("test-log-123");
    }
}


