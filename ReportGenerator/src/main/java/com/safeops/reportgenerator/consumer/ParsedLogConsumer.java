package com.safeops.reportgenerator.consumer;

import com.safeops.reportgenerator.dto.ParsedLogMessage;
import com.safeops.reportgenerator.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ParsedLogConsumer {
    
    private final ReportService reportService;
    
    @RabbitListener(queues = "${rabbitmq.queue.parsed}")
    public void consumeParsedLog(ParsedLogMessage message) {
        try {
            log.info("📥 Received parsed log from microservice1: logId={}, platform={}, secretsFound={}",
                message.getLogId(), message.getPlatform(), message.getSecretsFound());
            
            reportService.generateReportAsync(message)
                .thenAccept(report -> 
                    log.info("✅ Report generated successfully: reportId={}", report.getReportId())
                )
                .exceptionally(ex -> {
                    log.error("❌ Failed to generate report: {}", ex.getMessage());
                    return null;
                });
                
        } catch (Exception e) {
            log.error("❌ Error processing parsed log message: {}", e.getMessage(), e);
        }
    }
}


