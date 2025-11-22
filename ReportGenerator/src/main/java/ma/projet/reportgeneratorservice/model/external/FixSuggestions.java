package ma.projet.reportgeneratorservice.model.external;

import lombok.Data;

import java.util.List;

@Data
public class FixSuggestions {
    private String projectId;
    private Integer totalFixesAvailable;
    private Integer autoApplicable;
    private Integer manualReview;
    private List<Fix> fixes;

    @Data
    public static class Fix {
        private String fixId;
        private String vulnerabilityId;
        private String ruleId;
        private String fixType;
        private Double confidence;
        private Diff diff;
        private PrDetails prDetails;
        private String recommendation;
        private List<String> steps;
    }

    @Data
    public static class Diff {
        private String filePath;
        private String before;
        private String after;
        private String unifiedDiff;
    }

    @Data
    public static class PrDetails {
        private String branchName;
        private String title;
        private String description;
        private List<String> labels;
    }
}