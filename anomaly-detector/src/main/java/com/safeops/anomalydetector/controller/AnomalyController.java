package com.safeops.anomalydetector.controller;

import com.safeops.anomalydetector.model.Anomaly;
import com.safeops.anomalydetector.model.AnomalySeverity;
import com.safeops.anomalydetector.model.DetectionResult;
import com.safeops.anomalydetector.model.ParsedLog;
import com.safeops.anomalydetector.repository.AnomalyRepository;
import com.safeops.anomalydetector.service.AnomalyDetectionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/anomalies")
@RequiredArgsConstructor
@Tag(name = "Anomaly Detection", description = "API for anomaly detection in CI/CD logs")
public class AnomalyController {
    
    private final AnomalyDetectionService detectionService;
    private final AnomalyRepository anomalyRepository;
    
    @PostMapping("/detect")
    @Operation(summary = "Detect anomalies in a parsed log")
    public Mono<ResponseEntity<DetectionResult>> detectAnomalies(@RequestBody ParsedLog parsedLog) {
        return detectionService.detectAnomalies(parsedLog)
                .map(ResponseEntity::ok)
                .onErrorResume(error -> {
                    error.printStackTrace();
                    return Mono.just(ResponseEntity.internalServerError().build());
                });
    }
    
    @GetMapping("/{id}")
    @Operation(summary = "Get anomaly by ID")
    public Mono<ResponseEntity<Anomaly>> getAnomaly(@PathVariable String id) {
        return anomalyRepository.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }
    
    @GetMapping("/project/{projectId}")
    @Operation(summary = "Get all anomalies for a project")
    public Flux<Anomaly> getAnomaliesByProject(@PathVariable String projectId) {
        return anomalyRepository.findByProjectId(projectId);
    }
    
    @GetMapping("/log/{logId}")
    @Operation(summary = "Get all anomalies for a log")
    public Flux<Anomaly> getAnomaliesByLog(@PathVariable String logId) {
        return anomalyRepository.findByLogId(logId);
    }
    
    @GetMapping("/severity/{severity}")
    @Operation(summary = "Get anomalies by severity")
    public Flux<Anomaly> getAnomaliesBySeverity(@PathVariable AnomalySeverity severity) {
        return anomalyRepository.findBySeverity(severity);
    }
    
    @GetMapping("/unresolved")
    @Operation(summary = "Get all unresolved anomalies")
    public Flux<Anomaly> getUnresolvedAnomalies() {
        return anomalyRepository.findByIsResolvedFalse();
    }
    
    @GetMapping("/project/{projectId}/unresolved")
    @Operation(summary = "Get unresolved anomalies for a project")
    public Flux<Anomaly> getUnresolvedAnomaliesByProject(@PathVariable String projectId) {
        return anomalyRepository.findByProjectIdAndIsResolvedFalse(projectId);
    }
    
    @PutMapping("/{id}/resolve")
    @Operation(summary = "Mark an anomaly as resolved")
    public Mono<ResponseEntity<Anomaly>> resolveAnomaly(@PathVariable String id) {
        return anomalyRepository.findById(id)
                .flatMap(anomaly -> {
                    anomaly.setIsResolved(true);
                    return anomalyRepository.save(anomaly);
                })
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }
}

