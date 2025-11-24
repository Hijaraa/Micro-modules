package ma.projet.reportgeneratorservice.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.external.*;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class LogParserClient {

    private final WebClient logParserWebClient;

    public LogMetadata getMetadata(String logId) {
        log.info("Fetching log metadata for logId: {}", logId);

        try {
            return logParserWebClient.get()
                    .uri("/metadata/{logId}", logId)
                    .retrieve()
                    .bodyToMono(LogMetadata.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception e) {
            log.error("Error fetching log metadata, using mock data", e);
            return getMockLogMetadata(logId);
        }
    }

    // Mock data for development/testing
    private LogMetadata getMockLogMetadata(String logId) {
        log.info("Using mock log metadata");

        LogMetadata metadata = new LogMetadata();
        metadata.setLogId(logId);
        metadata.setProjectId("project-123");
        metadata.setPlatform("GitHub Actions");
        metadata.setRepository("org/security-scanner");
        metadata.setExecutionDate(LocalDateTime.now().minusHours(2));
        metadata.setDuration(325);
        metadata.setStatus("SUCCESS");

        // Metadata details
        LogMetadata.Metadata metaDetails = new LogMetadata.Metadata();
        metaDetails.setStepsCount(8);
        metaDetails.setTotalDownloadSizeMB(450.5);
        metaDetails.setUrlsCalled(Arrays.asList(
                "https://api.github.com",
                "https://registry.npmjs.org",
                "https://maven.central.org"
        ));

        Map<String, Integer> deps = new HashMap<>();
        deps.put("npm", 127);
        deps.put("maven", 15);
        deps.put("pip", 0);
        metaDetails.setDependenciesDownloaded(deps);

        metaDetails.setEnvironmentVariables(Arrays.asList(
                "NODE_ENV", "CI", "GITHUB_TOKEN", "AWS_REGION"
        ));
        metaDetails.setErrorCount(0);
        metaDetails.setWarningCount(3);

        metadata.setMetadata(metaDetails);

        // Secret detections
        LogMetadata.SecretDetection secret1 = new LogMetadata.SecretDetection();
        secret1.setSecretType("AWS_ACCESS_KEY");
        secret1.setSeverity("CRITICAL");
        secret1.setLineNumber(145);
        secret1.setContext("Setting up AWS credentials for deployment...");
        secret1.setPattern("AKIA***");

        LogMetadata.SecretDetection secret2 = new LogMetadata.SecretDetection();
        secret2.setSecretType("GENERIC_API_KEY");
        secret2.setSeverity("HIGH");
        secret2.setLineNumber(289);
        secret2.setContext("curl -H 'Authorization: Bearer...'");
        secret2.setPattern("api_key=***");

        metadata.setSecretsDetected(Arrays.asList(secret1, secret2));

        return metadata;
    }
}