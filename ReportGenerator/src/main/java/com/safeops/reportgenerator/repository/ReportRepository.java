package com.safeops.reportgenerator.repository;

import com.safeops.reportgenerator.model.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
    Optional<Report> findByReportId(String reportId);
    List<Report> findByProjectNameOrderByCreatedAtDesc(String projectName);
    List<Report> findByLogId(String logId);
}


