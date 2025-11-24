package ma.projet.reportgeneratorservice.repository;

import ma.projet.reportgeneratorservice.model.entity.ReportSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReportScheduleRepository extends JpaRepository<ReportSchedule, Long> {

    Optional<ReportSchedule> findByScheduleId(String scheduleId);

    List<ReportSchedule> findByProjectId(String projectId);

    List<ReportSchedule> findByEnabledTrueAndNextRunBefore(LocalDateTime dateTime);
}