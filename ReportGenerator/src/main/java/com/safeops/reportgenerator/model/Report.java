package com.safeops.reportgenerator.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "reports", indexes = {
    @Index(name = "idx_report_id", columnList = "report_id"),
    @Index(name = "idx_project_name", columnList = "project_name"),
    @Index(name = "idx_log_id", columnList = "log_id"),
    @Index(name = "idx_created_at", columnList = "created_at")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class Report {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "report_id", unique = true, nullable = false, length = 100)
    private String reportId;
    
    @Column(name = "project_name", nullable = false, length = 255)
    private String projectName;
    
    @Column(name = "log_id", length = 255)
    private String logId;
    
    @Column(length = 50)
    private String platform;
    
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private ReportFormat format;
    
    @Column(name = "file_path", columnDefinition = "TEXT")
    private String filePath;
    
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
    
    @Column(name = "security_score")
    private Double securityScore;
    
    @Column(name = "metrics_json", columnDefinition = "TEXT")
    private String metricsJson;
    
    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
    
    @LastModifiedDate
    @Column(name = "updated_at")
    private Instant updatedAt;
}


