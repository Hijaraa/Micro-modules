package org.example.microservice1.ws.dto;

import jakarta.persistence.*;
import lombok.Builder;
import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.SecretDetection;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class ParsedLogDto {
    private Long id;

    private String logId;

    private String keycloakId;

    private LogPlatform platform;

    private String projectName;

    private String pipelineId;

    private String branch;

    private String commitSha;

    private ParseStatus status = ParseStatus.PENDING;

    private String errorMessage;

    private String parsedData;

    private String rawLog;
    private Integer totalLines;

    private Long parsingDurationMs;


    private Integer errorCount = 0;

    private Integer warningCount = 0;


    private Integer executionDurationSeconds;

    private Integer secretsFound = 0;

    private List<SecretDetection> secretDetections = new ArrayList<>();


    private Boolean isAutomatic = true;

    private Boolean isPublished = false;

    private Instant createdAt;

    private Instant updatedAt;

    private Instant completedAt;


}

