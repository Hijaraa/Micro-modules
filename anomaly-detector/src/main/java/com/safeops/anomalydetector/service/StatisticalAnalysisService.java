package com.safeops.anomalydetector.service;

import com.safeops.anomalydetector.model.ParsedLog;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.math3.stat.descriptive.DescriptiveStatistics;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class StatisticalAnalysisService {
    
    private final MongoTemplate mongoTemplate;
    
    /**
     * Analyze statistical anomalies using historical data
     */
    public Mono<Map<String, Double>> analyzeStatisticalAnomalies(ParsedLog parsedLog) {
        return Mono.fromCallable(() -> {
            Map<String, Double> scores = new HashMap<>();
            
            // Get historical data for this project
            Query query = new Query(Criteria.where("projectId").is(parsedLog.getProjectId()));
            List<ParsedLog> historicalLogs = mongoTemplate.find(query, ParsedLog.class, "parsed_logs");
            
            if (historicalLogs.size() < 10) {
                // Not enough data for statistical analysis
                return scores;
            }
            
            // Analyze duration
            if (parsedLog.getDurationSeconds() != null) {
                double durationScore = analyzeFeature(
                        historicalLogs.stream()
                                .mapToDouble(log -> log.getDurationSeconds() != null ? 
                                        log.getDurationSeconds() : 0.0)
                                .toArray(),
                        parsedLog.getDurationSeconds()
                );
                scores.put("duration-statistical", durationScore);
            }
            
            // Analyze error count
            if (parsedLog.getErrorCount() != null) {
                double errorScore = analyzeFeature(
                        historicalLogs.stream()
                                .mapToInt(log -> log.getErrorCount() != null ? 
                                        log.getErrorCount() : 0)
                                .mapToDouble(i -> i)
                                .toArray(),
                        parsedLog.getErrorCount()
                );
                scores.put("error-count-statistical", errorScore);
            }
            
            // Analyze download size
            if (parsedLog.getDownloadSizeBytes() != null) {
                double downloadScore = analyzeFeature(
                        historicalLogs.stream()
                                .mapToLong(log -> log.getDownloadSizeBytes() != null ? 
                                        log.getDownloadSizeBytes() : 0L)
                                .mapToDouble(l -> l)
                                .toArray(),
                        parsedLog.getDownloadSizeBytes()
                );
                scores.put("download-size-statistical", downloadScore);
            }
            
            return scores;
        });
    }
    
    /**
     * Analyze a single feature using Z-score
     */
    private double analyzeFeature(double[] historicalValues, double currentValue) {
        DescriptiveStatistics stats = new DescriptiveStatistics(historicalValues);
        
        double mean = stats.getMean();
        double stdDev = stats.getStandardDeviation();
        
        if (stdDev == 0) {
            return 0.0; // No variation
        }
        
        // Calculate Z-score
        double zScore = Math.abs((currentValue - mean) / stdDev);
        
        // Convert Z-score to anomaly score (0.0 - 1.0)
        // Z-score > 3 is highly anomalous
        return Math.min(1.0, zScore / 3.0);
    }
}

