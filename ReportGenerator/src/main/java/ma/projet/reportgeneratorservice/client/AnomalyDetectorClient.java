package ma.projet.reportgeneratorservice.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.external.AnomalyReport;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class AnomalyDetectorClient {

    private final WebClient anomalyDetectorWebClient;

    public AnomalyReport getAnomalies(String projectId) {
        log.info("Fetching anomalies for projectId: {}", projectId);

        try {
            return anomalyDetectorWebClient.get()
                    .uri("/anomalies/{projectId}", projectId)
                    .retrieve()
                    .bodyToMono(AnomalyReport.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception e) {
            log.error("Error fetching anomalies, using mock data", e);
            return getMockAnomalyReport(projectId);
        }
    }

    // Mock data
    private AnomalyReport getMockAnomalyReport(String projectId) {
        log.info("Using mock anomaly report");

        AnomalyReport report = new AnomalyReport();
        report.setProjectId(projectId);
        report.setAnalysisDate(LocalDateTime.now());
        report.setModelVersion("v2.3.1");
        report.setTotalAnomalies(5);

        List<AnomalyReport.Anomaly> anomalies = new ArrayList<>();

        // Anomaly 1: Duration anomaly
        AnomalyReport.Anomaly anom1 = new AnomalyReport.Anomaly();
        anom1.setAnomalyId("anom_001");
        anom1.setDetectionMethod("ISOLATION_FOREST");
        anom1.setSeverity("WARNING");
        anom1.setConfidence(0.87);
        anom1.setMetric("execution_duration");
        anom1.setExpectedValue(180.0);
        anom1.setActualValue(620.0);
        anom1.setDeviation(3.44);
        anom1.setDescription("Pipeline execution took 244% longer than average");
        anom1.setDetectedAt(LocalDateTime.now().minusHours(1));

        AnomalyReport.Context ctx1 = new AnomalyReport.Context();
        ctx1.setPipelineId("run_789");
        ctx1.setBranch("feature/new-api");
        ctx1.setTrigger("pull_request");
        anom1.setContext(ctx1);

        // Anomaly 2: Network anomaly
        AnomalyReport.Anomaly anom2 = new AnomalyReport.Anomaly();
        anom2.setAnomalyId("anom_002");
        anom2.setDetectionMethod("AUTOENCODER");
        anom2.setSeverity("CRITICAL");
        anom2.setConfidence(0.93);
        anom2.setMetric("network_calls");
        anom2.setDescription("Unusual external domain accessed: unknown-registry.xyz");
        anom2.setDetectedAt(LocalDateTime.now().minusMinutes(30));

        AnomalyReport.Context ctx2 = new AnomalyReport.Context();
        ctx2.setDomain("unknown-registry.xyz");
        ctx2.setFirstSeen(LocalDateTime.now().minusMinutes(30));
        ctx2.setAccessCount(12);
        anom2.setContext(ctx2);

        // Anomaly 3: Download size anomaly
        AnomalyReport.Anomaly anom3 = new AnomalyReport.Anomaly();
        anom3.setAnomalyId("anom_003");
        anom3.setDetectionMethod("STATISTICAL");
        anom3.setSeverity("WARNING");
        anom3.setConfidence(0.75);
        anom3.setMetric("download_size");
        anom3.setExpectedValue(320.0);
        anom3.setActualValue(1450.0);
        anom3.setDeviation(4.2);
        anom3.setDescription("Dependencies download size 353% larger than normal");
        anom3.setDetectedAt(LocalDateTime.now().minusMinutes(45));

        anomalies.add(anom1);
        anomalies.add(anom2);
        anomalies.add(anom3);

        report.setAnomalies(anomalies);

        // Behavioral insights
        AnomalyReport.BehavioralInsights insights = new AnomalyReport.BehavioralInsights();
        insights.setAvgDuration(180);
        insights.setAvgDownloadSize(320);
        insights.setTypicalExecutionTime("14:00-16:00 UTC");
        insights.setCommonBranches(Arrays.asList("main", "develop", "staging"));
        report.setBehavioralInsights(insights);

        // Alerts summary
        Map<String, Integer> alertsSummary = new HashMap<>();
        alertsSummary.put("INFO", 15);
        alertsSummary.put("WARNING", 3);
        alertsSummary.put("CRITICAL", 2);
        report.setAlertsSummary(alertsSummary);

        return report;
    }
}