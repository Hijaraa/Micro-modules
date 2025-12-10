package org.example.microservice1.beans;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LogMessage {
    private String rawLog;
    private String platform; // "GITHUB", "GITLAB", "JENKINS"
    private String keycloakId;
    private String logId;
    private String projectName;
    private String branch;
    private String commitSha;
    private String pipelineId;

}
