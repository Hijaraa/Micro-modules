package org.example.microservice1.ws.dto;

import lombok.Data;
import org.example.microservice1.beans.Severity;

import java.time.Instant;
@Data
public class SecretPatternDto {
    private Long id;
    private String name;
    private String regex;
    private Boolean enabled;
    private Severity severity;
    private String example;
    private String createdBy;
    private Instant createdAt;
}
