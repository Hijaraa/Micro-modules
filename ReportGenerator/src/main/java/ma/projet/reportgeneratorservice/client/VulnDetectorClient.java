package ma.projet.reportgeneratorservice.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.external.VulnerabilityReport;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class VulnDetectorClient {

    private final WebClient vulnDetectorWebClient;

    public VulnerabilityReport getVulnerabilities(String projectId) {
        log.info("Fetching vulnerabilities for projectId: {}", projectId);

        try {
            return vulnDetectorWebClient.get()
                    .uri("/project/{projectId}", projectId)
                    .retrieve()
                    .bodyToMono(VulnerabilityReport.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception e) {
            log.error("Error fetching vulnerabilities, using mock data", e);
            return getMockVulnerabilityReport(projectId);
        }
    }

    // Mock data
    private VulnerabilityReport getMockVulnerabilityReport(String projectId) {
        log.info("Using mock vulnerability report");

        VulnerabilityReport report = new VulnerabilityReport();
        report.setProjectId(projectId);
        report.setScanDate(LocalDateTime.now());
        report.setScore(new BigDecimal("6.5"));
        report.setPreviousScore(new BigDecimal("5.8"));
        report.setTrend("WORSENING");
        report.setTotalVulnerabilities(23);

        // Severity counts
        Map<String, Integer> severityCounts = new HashMap<>();
        severityCounts.put("CRITICAL", 2);
        severityCounts.put("HIGH", 7);
        severityCounts.put("MEDIUM", 10);
        severityCounts.put("LOW", 4);
        report.setSeverityCounts(severityCounts);

        // Compliance
        VulnerabilityReport.Compliance compliance = new VulnerabilityReport.Compliance();

        VulnerabilityReport.OwaspTop10 owasp = new VulnerabilityReport.OwaspTop10();
        owasp.setCompliant(false);
        owasp.setIssuesCount(5);
        owasp.setCategories(Arrays.asList("CICD-SEC-1", "CICD-SEC-4", "CICD-SEC-7"));
        compliance.setOwaspTop10(owasp);

        compliance.setSlsaLevel(2);

        VulnerabilityReport.CisBenchmark cis = new VulnerabilityReport.CisBenchmark();
        cis.setCompliant(true);
        cis.setScore(85);
        compliance.setCisBenchmark(cis);

        report.setCompliance(compliance);

        // Vulnerabilities
        List<VulnerabilityReport.Vulnerability> vulns = new ArrayList<>();

        VulnerabilityReport.Vulnerability vuln1 = new VulnerabilityReport.Vulnerability();
        vuln1.setId("vuln_001");
        vuln1.setRuleId("UNPINNED_ACTION");
        vuln1.setName("Unpinned GitHub Action");
        vuln1.setDescription("Action 'actions/checkout' not pinned to specific SHA");
        vuln1.setSeverity("HIGH");
        vuln1.setLineNumber(12);
        vuln1.setFilePath(".github/workflows/ci.yml");
        vuln1.setContext("uses: actions/checkout@main");
        vuln1.setOwaspMapping("CICD-SEC-4");
        vuln1.setSlsaLevel(2);
        vuln1.setRemediation("Pin to SHA: actions/checkout@8e5e7e5abc123...");
        vuln1.setDetectedAt(LocalDateTime.now());

        VulnerabilityReport.Vulnerability vuln2 = new VulnerabilityReport.Vulnerability();
        vuln2.setId("vuln_002");
        vuln2.setRuleId("SECRET_EXPOSED");
        vuln2.setName("Secret Exposed in Logs");
        vuln2.setDescription("Hardcoded API key found in workflow logs");
        vuln2.setSeverity("CRITICAL");
        vuln2.setLineNumber(145);
        vuln2.setContext("export API_KEY=sk_live_...");
        vuln2.setOwaspMapping("CICD-SEC-1");
        vuln2.setRemediation("Use GitHub Secrets instead of hardcoded values");
        vuln2.setDetectedAt(LocalDateTime.now());

        VulnerabilityReport.Vulnerability vuln3 = new VulnerabilityReport.Vulnerability();
        vuln3.setId("vuln_003");
        vuln3.setRuleId("EXCESSIVE_PERMISSIONS");
        vuln3.setName("Excessive Workflow Permissions");
        vuln3.setDescription("Workflow has write-all permissions");
        vuln3.setSeverity("HIGH");
        vuln3.setLineNumber(8);
        vuln3.setFilePath(".github/workflows/deploy.yml");
        vuln3.setContext("permissions: write-all");
        vuln3.setOwaspMapping("CICD-SEC-3");
        vuln3.setRemediation("Use least privilege: specify only required permissions");
        vuln3.setDetectedAt(LocalDateTime.now());

        vulns.add(vuln1);
        vulns.add(vuln2);
        vulns.add(vuln3);

        report.setVulnerabilities(vulns);

        // Top issues
        List<VulnerabilityReport.TopIssue> topIssues = new ArrayList<>();
        topIssues.add(createTopIssue("UNPINNED_ACTION", 8));
        topIssues.add(createTopIssue("EXCESSIVE_PERMISSIONS", 5));
        topIssues.add(createTopIssue("SECRET_EXPOSED", 2));
        topIssues.add(createTopIssue("UNVALIDATED_INPUT", 4));
        topIssues.add(createTopIssue("INSECURE_PROTOCOL", 4));

        report.setTopIssues(topIssues);

        return report;
    }

    private VulnerabilityReport.TopIssue createTopIssue(String rule, Integer count) {
        VulnerabilityReport.TopIssue issue = new VulnerabilityReport.TopIssue();
        issue.setRule(rule);
        issue.setCount(count);
        return issue;
    }
}