package ma.projet.reportgeneratorservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.client.*;
import ma.projet.reportgeneratorservice.model.dto.response.*;
import ma.projet.reportgeneratorservice.model.external.*;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataAggregationService {

    private final LogParserClient logParserClient;
    private final VulnDetectorClient vulnDetectorClient;
    private final FixSuggesterClient fixSuggesterClient;
    private final AnomalyDetectorClient anomalyDetectorClient;

    /**
     * Aggregate data from all microservices
     */
    public AggregatedData aggregateData(String projectId, String projectName, String logId) {
        log.info("Starting data aggregation for project: {}", projectId);

        try {
            // Parallel calls to all services for better performance
            CompletableFuture<LogMetadata> logMetadataFuture =
                    CompletableFuture.supplyAsync(() -> logParserClient.getMetadata(logId));

            CompletableFuture<VulnerabilityReport> vulnReportFuture =
                    CompletableFuture.supplyAsync(() -> vulnDetectorClient.getVulnerabilities(projectId));

            CompletableFuture<FixSuggestions> fixSuggestionsFuture =
                    CompletableFuture.supplyAsync(() -> fixSuggesterClient.getFixes(projectId));

            CompletableFuture<AnomalyReport> anomalyReportFuture =
                    CompletableFuture.supplyAsync(() -> anomalyDetectorClient.getAnomalies(projectId));

            // Wait for all futures to complete
            CompletableFuture.allOf(
                    logMetadataFuture,
                    vulnReportFuture,
                    fixSuggestionsFuture,
                    anomalyReportFuture
            ).join();

            // Build aggregated data
            AggregatedData aggregatedData = AggregatedData.builder()
                    .projectId(projectId)
                    .projectName(projectName)
                    .logMetadata(logMetadataFuture.get())
                    .vulnerabilityReport(vulnReportFuture.get())
                    .fixSuggestions(fixSuggestionsFuture.get())
                    .anomalyReport(anomalyReportFuture.get())
                    .build();

            log.info("Data aggregation completed successfully for project: {}", projectId);
            return aggregatedData;

        } catch (InterruptedException | ExecutionException e) {
            log.error("Error during data aggregation", e);
            throw new RuntimeException("Failed to aggregate data from services", e);
        }
    }

    /**
     * Sequential aggregation (fallback if parallel fails)
     */
    public AggregatedData aggregateDataSequential(String projectId, String projectName, String logId) {
        log.info("Starting sequential data aggregation for project: {}", projectId);

        LogMetadata logMetadata = logParserClient.getMetadata(logId);
        VulnerabilityReport vulnReport = vulnDetectorClient.getVulnerabilities(projectId);
        FixSuggestions fixSuggestions = fixSuggesterClient.getFixes(projectId);
        AnomalyReport anomalyReport = anomalyDetectorClient.getAnomalies(projectId);

        return AggregatedData.builder()
                .projectId(projectId)
                .projectName(projectName)
                .logMetadata(logMetadata)
                .vulnerabilityReport(vulnReport)
                .fixSuggestions(fixSuggestions)
                .anomalyReport(anomalyReport)
                .build();
    }
}