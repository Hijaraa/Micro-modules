package ma.projet.reportgeneratorservice.model.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "report_schedules")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "schedule_id", unique = true, nullable = false)
    private String scheduleId;

    @Column(name = "project_id", nullable = false)
    private String projectId;

    @Column(name = "cron_expression", nullable = false)
    private String cronExpression;

    @Column(name = "report_format", nullable = false)
    private String reportFormat;

    @Column(name = "email_recipients")
    private String[] emailRecipients;

    @Column(name = "enabled")
    private Boolean enabled = true;

    @Column(name = "last_run")
    private LocalDateTime lastRun;

    @Column(name = "next_run")
    private LocalDateTime nextRun;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}