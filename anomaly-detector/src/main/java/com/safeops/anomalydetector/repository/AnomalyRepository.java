package com.safeops.anomalydetector.repository;

import com.safeops.anomalydetector.model.Anomaly;
import com.safeops.anomalydetector.model.AnomalySeverity;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface AnomalyRepository extends ReactiveMongoRepository<Anomaly, String> {
    
    Flux<Anomaly> findByProjectId(String projectId);
    
    Flux<Anomaly> findByLogId(String logId);
    
    Flux<Anomaly> findBySeverity(AnomalySeverity severity);
    
    Flux<Anomaly> findByIsResolvedFalse();
    
    Flux<Anomaly> findByProjectIdAndIsResolvedFalse(String projectId);
}

