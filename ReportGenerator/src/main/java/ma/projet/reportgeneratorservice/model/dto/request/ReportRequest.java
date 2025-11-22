package ma.projet.reportgeneratorservice.model.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class ReportRequest {

    @NotBlank(message = "Project ID is required")
    private String projectId;

    @NotBlank(message = "Project name is required")
    private String projectName;

    @NotNull(message = "Report format is required")
    private ReportFormat format;

    private String logId;

    private List<String> emailRecipients;

    private boolean sendEmail = false;

    public enum ReportFormat {
        PDF, HTML, SARIF, ALL
    }
}