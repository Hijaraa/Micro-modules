package org.example.microservice1.ws.dto;

import com.fasterxml.jackson.annotation.JsonBackReference;
import lombok.Data;
import org.example.microservice1.beans.Severity;
import java.time.Instant;
@Data
public class SecretDetectionDto {
    private Long id;
    @JsonBackReference
    private ParsedLogDto parsedLogDto;
    private SecretPatternDto secretPatternDto;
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
    private Boolean isResolved = false;
    private String falsePositiveReason;
    private Instant resolvedAt;
    private String resolvedBy;
    private String resolutionNote;
    private Instant createdAt;
}
