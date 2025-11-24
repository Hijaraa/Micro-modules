package ma.projet.reportgeneratorservice.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private String reportId;
    private String projectId;
    private String projectName;
    private String format;
    private String status;
    private BigDecimal securityScore;
    private Integer totalVulnerabilities;
    private Integer totalAnomalies;
    private Integer fixesAvailable;
    private String downloadUrl;
    private LocalDateTime createdAt;
}