package com.safeops.anomalydetector.consumer;

import com.safeops.anomalydetector.model.ParsedLog;
import com.safeops.anomalydetector.service.AnomalyDetectionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AnomalyDetectionConsumer {
    
    private final AnomalyDetectionService detectionService;
    
    @RabbitListener(queues = "${rabbitmq.queues.parsed-logs:logs.parsed}")
    public void consumeParsedLog(ParsedLog parsedLog) {
        log.info("Received parsed log for anomaly detection: {}", parsedLog.getLogId());
        
        detectionService.detectAnomalies(parsedLog)
                .subscribe(
                        result -> {
                            if (result.getHasAnomalies()) {
                                log.warn("Anomalies detected for logId: {}. Count: {}, Score: {}", 
                                        result.getLogId(), 
                                        result.getAnomalyCount(),
                                        result.getOverallAnomalyScore());
                            } else {
                                log.debug("No anomalies detected for logId: {}", result.getLogId());
                            }
                        },
                        error -> log.error("Error detecting anomalies for logId: {}", 
                                parsedLog.getLogId(), error)
                );
    }
}

