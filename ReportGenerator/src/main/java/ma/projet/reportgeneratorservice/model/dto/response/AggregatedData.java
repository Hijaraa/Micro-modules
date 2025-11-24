package ma.projet.reportgeneratorservice.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ma.projet.reportgeneratorservice.model.external.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AggregatedData {
    private String projectId;
    private String projectName;
    private LogMetadata logMetadata;
    private VulnerabilityReport vulnerabilityReport;
    private FixSuggestions fixSuggestions;
    private AnomalyReport anomalyReport;
}