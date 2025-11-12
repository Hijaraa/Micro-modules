package com.safeops.logcollector.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * Generic DTO for webhook payloads
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebhookPayload {

    private String eventType;
    private String action;
    private Map<String, Object> repository;
    private Map<String, Object> sender;
    private Map<String, Object> workflowRun;  // GitHub
    private Map<String, Object> pipeline;  // GitLab
    private Map<String, Object> build;  // Jenkins
}