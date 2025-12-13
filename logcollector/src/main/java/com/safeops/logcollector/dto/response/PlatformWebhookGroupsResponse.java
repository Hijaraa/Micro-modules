package com.safeops.logcollector.dto.response;

import com.safeops.logcollector.model.LogDocument;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for webhook events grouped by platform
 * Structure: Platform -> Trigger Groups -> Events
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlatformWebhookGroupsResponse {
    
    private LogDocument.Platform platform;
    private Integer totalGroups;  // Number of trigger groups in this platform
    private Integer totalEvents;   // Total number of events across all groups
    private List<WebhookEventGroupResponse> groups;  // Trigger groups for this platform
}



