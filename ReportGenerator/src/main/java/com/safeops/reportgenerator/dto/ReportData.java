package com.safeops.reportgenerator.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportData {
    private String reportId;
    private String projectName;
    private String logId;
    private String platform;
    private String pipelineId;
    private String branch;
    private String commitSha;
    private String generatedAt;
    
    // Metrics
    private Integer totalVulnerabilities;
    private Integer criticalCount;
    private Integer highCount;
    private Integer mediumCount;
    private Integer lowCount;
    private Double securityScore;
    private Integer errorCount;
    private Integer warningCount;
    
    // Vulnerabilities
    private List<SecretDetectionMessage> vulnerabilities;
    
    // Charts data
    private Map<String, Object> chartData;
    
    // History data
    private List<Map<String, Object>> pipelineHistory;
    
    // Recommendations
    private List<String> recommendations;
}


