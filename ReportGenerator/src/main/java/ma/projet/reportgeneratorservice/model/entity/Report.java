package ma.projet.reportgeneratorservice.model.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "reports")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_id", unique = true, nullable = false)
    private String reportId;

    @Column(name = "project_id", nullable = false)
    private String projectId;

    @Column(name = "project_name")
    private String projectName;

    @Column(name = "scan_date", nullable = false)
    private LocalDateTime scanDate;

    @Column(name = "report_type", nullable = false)
    private String reportType;

    @Column(name = "format", nullable = false)
    private String format;

    @Column(name = "security_score", precision = 3, scale = 1)
    private BigDecimal securityScore;

    @Column(name = "total_vulnerabilities")
    private Integer totalVulnerabilities;

    @Column(name = "critical_count")
    private Integer criticalCount;

    @Column(name = "high_count")
    private Integer highCount;

    @Column(name = "medium_count")
    private Integer mediumCount;

    @Column(name = "low_count")
    private Integer lowCount;

    @Column(name = "total_anomalies")
    private Integer totalAnomalies;

    @Column(name = "fixes_available")
    private Integer fixesAvailable;

    @Column(name = "status")
    private String status;

    @Column(name = "file_path")
    private String filePath;

    @Column(name = "file_size_kb")
    private Long fileSizeKb;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}