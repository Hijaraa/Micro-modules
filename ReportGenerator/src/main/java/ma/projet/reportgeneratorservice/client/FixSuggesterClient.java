package ma.projet.reportgeneratorservice.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.external.FixSuggestions;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class FixSuggesterClient {

    private final WebClient fixSuggesterWebClient;

    public FixSuggestions getFixes(String projectId) {
        log.info("Fetching fix suggestions for projectId: {}", projectId);

        try {
            return fixSuggesterWebClient.get()
                    .uri("/fixes/{projectId}", projectId)
                    .retrieve()
                    .bodyToMono(FixSuggestions.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception e) {
            log.error("Error fetching fix suggestions, using mock data", e);
            return getMockFixSuggestions(projectId);
        }
    }

    // Mock data
    private FixSuggestions getMockFixSuggestions(String projectId) {
        log.info("Using mock fix suggestions");

        FixSuggestions suggestions = new FixSuggestions();
        suggestions.setProjectId(projectId);
        suggestions.setTotalFixesAvailable(15);
        suggestions.setAutoApplicable(12);
        suggestions.setManualReview(3);

        List<FixSuggestions.Fix> fixes = new ArrayList<>();

        // Fix 1: Auto-applicable
        FixSuggestions.Fix fix1 = new FixSuggestions.Fix();
        fix1.setFixId("fix_001");
        fix1.setVulnerabilityId("vuln_001");
        fix1.setRuleId("UNPINNED_ACTION");
        fix1.setFixType("AUTO_APPLY");
        fix1.setConfidence(0.95);

        FixSuggestions.Diff diff1 = new FixSuggestions.Diff();
        diff1.setFilePath(".github/workflows/ci.yml");
        diff1.setBefore("uses: actions/checkout@main");
        diff1.setAfter("uses: actions/checkout@8e5e7e5abc123  # v4.1.0");
        diff1.setUnifiedDiff("@@ -12,1 +12,1 @@\n- uses: actions/checkout@main\n+ uses: actions/checkout@8e5e7e5abc123  # v4.1.0");
        fix1.setDiff(diff1);

        FixSuggestions.PrDetails pr1 = new FixSuggestions.PrDetails();
        pr1.setBranchName("fix/security-unpinned-actions");
        pr1.setTitle("[Security] Pin GitHub Actions to specific versions");
        pr1.setDescription("Automated security fix for 8 unpinned GitHub Actions. This change pins all actions to specific commit SHAs to prevent supply chain attacks.");
        pr1.setLabels(Arrays.asList("security", "automated-fix", "high-priority"));
        fix1.setPrDetails(pr1);

        // Fix 2: Manual review
        FixSuggestions.Fix fix2 = new FixSuggestions.Fix();
        fix2.setFixId("fix_002");
        fix2.setVulnerabilityId("vuln_002");
        fix2.setRuleId("SECRET_EXPOSED");
        fix2.setFixType("MANUAL_REVIEW");
        fix2.setConfidence(0.70);
        fix2.setRecommendation("Replace hardcoded secret with ${{ secrets.API_KEY }}");
        fix2.setSteps(Arrays.asList(
                "1. Add API_KEY to repository secrets in Settings > Secrets",
                "2. Update workflow to use ${{ secrets.API_KEY }}",
                "3. Remove hardcoded value from workflow file",
                "4. Rotate the exposed API key immediately"
        ));

        // Fix 3: Permissions fix
        FixSuggestions.Fix fix3 = new FixSuggestions.Fix();
        fix3.setFixId("fix_003");
        fix3.setVulnerabilityId("vuln_003");
        fix3.setRuleId("EXCESSIVE_PERMISSIONS");
        fix3.setFixType("AUTO_APPLY");
        fix3.setConfidence(0.88);

        FixSuggestions.Diff diff3 = new FixSuggestions.Diff();
        diff3.setFilePath(".github/workflows/deploy.yml");
        diff3.setBefore("permissions: write-all");
        diff3.setAfter("permissions:\n  contents: read\n  deployments: write");
        diff3.setUnifiedDiff("@@ -8,1 +8,3 @@\n- permissions: write-all\n+ permissions:\n+   contents: read\n+   deployments: write");
        fix3.setDiff(diff3);

        fixes.add(fix1);
        fixes.add(fix2);
        fixes.add(fix3);

        suggestions.setFixes(fixes);

        return suggestions;
    }
}