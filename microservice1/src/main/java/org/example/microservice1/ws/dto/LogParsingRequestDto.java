package org.example.microservice1.ws.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LogParsingRequestDto {

    @NotBlank(message = "rawLog est requis")
    @Size(max = 10_000_000, message = "Le log ne peut pas dépasser 10MB")
    private String rawLog;

    @NotBlank(message = "platform est requis (GITHUB, GITLAB, JENKINS)")
    private String platform;

    private String logId;
    private String projectName;
    private String branch;
    private String commitSha;
    private String pipelineId;

}