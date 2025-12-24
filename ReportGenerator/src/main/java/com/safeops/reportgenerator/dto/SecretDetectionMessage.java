package com.safeops.reportgenerator.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class SecretDetectionMessage {
    private String secretType;
    private String severity;
    private Integer lineNumber;
    private String matchedValue;
}


