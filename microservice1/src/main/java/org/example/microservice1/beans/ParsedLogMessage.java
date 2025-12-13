package org.example.microservice1.beans;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ParsedLogMessage {
    private Long id;
    private String logId;
    private String platform;
    private String status;
    private Integer errorCount;
    private Integer warningCount;
    private Integer secretsFound;
    private String parsedData;
    private List<SecretDetectionMessage> secrets;
    private String pipelineId;
    private String projectName;
    private String branch;
    private String commitSha;

}
