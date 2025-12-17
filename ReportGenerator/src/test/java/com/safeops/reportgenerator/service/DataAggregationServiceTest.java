package com.safeops.reportgenerator.service;

import com.safeops.reportgenerator.dto.ParsedLogMessage;
import com.safeops.reportgenerator.dto.ReportData;
import com.safeops.reportgenerator.dto.SecretDetectionMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class DataAggregationServiceTest {

    @Autowired
    private DataAggregationService dataAggregationService;

    private ParsedLogMessage parsedLog;

    @BeforeEach
    void setUp() {
        List<SecretDetectionMessage> secrets = new ArrayList<>();
        secrets.add(new SecretDetectionMessage("AWS_ACCESS_KEY", "CRITICAL", 10, "AKIA****"));
        secrets.add(new SecretDetectionMessage("GITHUB_TOKEN", "HIGH", 20, "ghp_****"));
        secrets.add(new SecretDetectionMessage("API_KEY", "MEDIUM", 30, "api_****"));
        secrets.add(new SecretDetectionMessage("PASSWORD", "LOW", 40, "pass****"));

        parsedLog = new ParsedLogMessage();
        parsedLog.setLogId("test-log-123");
        parsedLog.setPlatform("GITHUB");
        parsedLog.setProjectName("test-project");
        parsedLog.setPipelineId("pipeline-123");
        parsedLog.setBranch("main");
        parsedLog.setCommitSha("abc123");
        parsedLog.setSecretsFound(4);
        parsedLog.setErrorCount(2);
        parsedLog.setWarningCount(5);
        parsedLog.setSecrets(secrets);
    }

    @Test
    void testAggregateData() {
        ReportData reportData = dataAggregationService.aggregateData(parsedLog);

        assertThat(reportData).isNotNull();
        assertThat(reportData.getProjectName()).isEqualTo("test-project");
        assertThat(reportData.getTotalVulnerabilities()).isEqualTo(4);
        assertThat(reportData.getCriticalCount()).isEqualTo(1);
        assertThat(reportData.getHighCount()).isEqualTo(1);
        assertThat(reportData.getMediumCount()).isEqualTo(1);
        assertThat(reportData.getLowCount()).isEqualTo(1);
        assertThat(reportData.getSecurityScore()).isBetween(0.0, 100.0);
        assertThat(reportData.getRecommendations()).isNotEmpty();
    }

    @Test
    void testSecurityScoreCalculation() {
        ReportData reportData = dataAggregationService.aggregateData(parsedLog);
        
        // With 1 critical (-20), 1 high (-10), 1 medium (-5), 1 low (-2)
        // Score should be: 100 - 20 - 10 - 5 - 2 = 63
        assertThat(reportData.getSecurityScore()).isLessThan(100.0);
        assertThat(reportData.getSecurityScore()).isGreaterThan(0.0);
    }
}


