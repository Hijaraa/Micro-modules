package org.example.microservice1.ws.dto;

import jakarta.persistence.*;
import lombok.Builder;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.Severity;
import org.springframework.data.annotation.CreatedDate;

import java.time.Instant;

public class SecretDetectionDto {

    private Long id;
    private ParsedLog parsedLog;
    private String secretType;
    private String patternName;
    private Severity severity;
    private Integer lineNumber;
    private Integer columnStart;
    private Integer columnEnd;
    private String matchedValue;
    private String contextBefore;
    private String contextLine;
    private String contextAfter;
    private String variableName;
    private String stepName;
    private Boolean isFalsePositive = false;
    private String markedBy;
    private Instant markedAt;
    private String falsePositiveReason;
    private Instant resolvedAt;
    private String resolvedBy;
    private String resolutionNote;
    private Instant createdAt;
}
