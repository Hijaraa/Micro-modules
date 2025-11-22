package ma.projet.reportgeneratorservice.repository;

import ma.projet.reportgeneratorservice.model.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    Optional<Report> findByReportId(String reportId);

    List<Report> findByProjectIdOrderByScanDateDesc(String projectId);

    List<Report> findByProjectIdAndScanDateBetween(
            String projectId,
            LocalDateTime startDate,
            LocalDateTime endDate
    );

    @Query("SELECT r FROM Report r WHERE r.projectId = ?1 ORDER BY r.scanDate DESC")
    List<Report> findRecentReportsByProject(String projectId);

    @Query("SELECT COUNT(r) FROM Report r WHERE r.projectId = ?1")
    Long countByProjectId(String projectId);

    @Query("SELECT r FROM Report r WHERE r.status = 'COMPLETED' AND r.scanDate >= ?1")
    List<Report> findCompletedReportsSince(LocalDateTime since);
}