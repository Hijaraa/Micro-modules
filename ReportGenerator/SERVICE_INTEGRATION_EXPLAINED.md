# 🔗 ReportGenerator ↔ microservice1 Integration Explained

## Overview

The **ReportGenerator** service connects to **microservice1** (Log Parser) through **RabbitMQ** message queue. This is an asynchronous, decoupled architecture where microservice1 publishes parsed log data, and ReportGenerator consumes it to generate security reports.

---

## 📊 Architecture Flow

```
┌─────────────────┐         ┌──────────────┐         ┌──────────────────┐
│  microservice1  │  ────▶  │  RabbitMQ   │  ────▶  │ ReportGenerator  │
│  (Log Parser)   │ Publish │  (Message   │ Consume │  (Report Gen)    │
│                 │         │   Queue)     │         │                  │
└─────────────────┘         └──────────────┘         └──────────────────┘
     Port 8081                  Port 5672                Port 8085
```

---

## 🔌 Connection Setup

### 1. **RabbitMQ Configuration** (Both Services)

Both services connect to the same RabbitMQ instance:

**Configuration in `application.properties`:**
```properties
# RabbitMQ Connection
spring.rabbitmq.host=localhost
spring.rabbitmq.port=5672
spring.rabbitmq.username=guest
spring.rabbitmq.password=guest

# Queue & Exchange Names
rabbitmq.queue.parsed=logs.parsed
rabbitmq.exchange.parsed=parsed.exchange
rabbitmq.routing-key.parsed=parsed.routing.key
```

### 2. **RabbitMQ Infrastructure Setup**

**ReportGenerator** (`RabbitMQConfig.java`) creates:
- ✅ **Queue**: `logs.parsed` (durable, TTL: 24 hours, max: 10,000 messages)
- ✅ **Exchange**: `parsed.exchange` (Direct Exchange)
- ✅ **Binding**: Queue ↔ Exchange with routing key `parsed.routing.key`

**microservice1** (`RabbitConfig.java`) creates:
- ✅ Same queue, exchange, and binding
- ✅ Ensures infrastructure exists before publishing

---

## 📤 microservice1: Publishing Data

### **Publisher Service** (`RabbitMQPublisher.java`)

**Location**: `microservice1/src/main/java/org/example/microservice1/service/impl/RabbitMQPublisher.java`

**How it works:**

1. **Trigger**: After parsing logs, microservice1 calls:
   ```java
   rabbitMQPublisher.publishParsedLog(parsedLog);
   ```

2. **Message Building**: Converts `ParsedLog` entity to `ParsedLogMessage` DTO:
   ```java
   ParsedLogMessage message = new ParsedLogMessage();
   message.setId(parsedLog.getId());
   message.setLogId(parsedLog.getLogId());
   message.setPlatform(parsedLog.getPlatform().name());
   message.setStatus(parsedLog.getStatus().name());
   message.setErrorCount(parsedLog.getErrorCount());
   message.setWarningCount(parsedLog.getWarningCount());
   message.setSecretsFound(parsedLog.getSecretsFound());
   message.setSecrets(/* converted secret detections */);
   message.setProjectName(parsedLog.getProjectName());
   message.setPipelineId(parsedLog.getPipelineId());
   message.setBranch(parsedLog.getBranch());
   message.setCommitSha(parsedLog.getCommitSha());
   ```

3. **Publishing**: Sends to RabbitMQ:
   ```java
   rabbitTemplate.convertAndSend(exchange, routingKey, message);
   ```
   - **Exchange**: `parsed.exchange`
   - **Routing Key**: `parsed.routing.key`
   - **Message Format**: JSON (using `Jackson2JsonMessageConverter`)

---

## 📥 ReportGenerator: Consuming Data

### **Consumer Component** (`ParsedLogConsumer.java`)

**Location**: `ReportGenerator/src/main/java/com/safeops/reportgenerator/consumer/ParsedLogConsumer.java`

**How it works:**

1. **Listener Annotation**: Automatically listens to the queue:
   ```java
   @RabbitListener(queues = "${rabbitmq.queue.parsed}")
   public void consumeParsedLog(ParsedLogMessage message)
   ```

2. **Automatic Deserialization**: 
   - RabbitMQ receives JSON message
   - `Jackson2JsonMessageConverter` converts JSON → `ParsedLogMessage` object
   - Method receives fully populated DTO

3. **Async Processing**: Triggers report generation:
   ```java
   reportService.generateReportAsync(message)
       .thenAccept(report -> log.info("✅ Report generated: {}", report.getReportId()))
       .exceptionally(ex -> {
           log.error("❌ Failed: {}", ex.getMessage());
           return null;
       });
   ```

---

## 📋 Message Data Structure

### **ParsedLogMessage DTO**

**Location**: `ReportGenerator/src/main/java/com/safeops/reportgenerator/dto/ParsedLogMessage.java`

```java
public class ParsedLogMessage {
    private Long id;                    // Database ID from microservice1
    private String logId;               // Unique log identifier
    private String platform;            // GITHUB, GITLAB, JENKINS
    private String status;              // COMPLETED, FAILED, etc.
    private Integer errorCount;         // Number of errors
    private Integer warningCount;       // Number of warnings
    private Integer secretsFound;        // Total secrets detected
    private String parsedData;          // Additional parsed data (JSON string)
    private List<SecretDetectionMessage> secrets;  // List of detected secrets
    private String pipelineId;          // CI/CD pipeline identifier
    private String projectName;         // Project name
    private String branch;              // Git branch
    private String commitSha;           // Git commit SHA
}
```

### **SecretDetectionMessage DTO**

```java
public class SecretDetectionMessage {
    private String secretType;    // AWS_ACCESS_KEY, GITHUB_TOKEN, etc.
    private String severity;      // CRITICAL, HIGH, MEDIUM, LOW
    private Integer lineNumber;   // Line number in log
    private String matchedValue;  // Masked/partial value
}
```

---

## 🔄 Data Processing Flow

### **Step-by-Step Processing**

1. **Message Reception** (`ParsedLogConsumer`)
   ```
   📥 RabbitMQ message arrives
   ↓
   🔄 JSON → ParsedLogMessage (automatic conversion)
   ↓
   📝 Log: "Received parsed log from microservice1"
   ```

2. **Data Aggregation** (`DataAggregationService`)
   ```
   📊 Count vulnerabilities by severity:
   - CRITICAL count
   - HIGH count
   - MEDIUM count
   - LOW count
   
   🧮 Calculate security score:
   - Base: 100 points
   - Critical: -20 each
   - High: -10 each
   - Medium: -5 each
   - Low: -2 each
   
   📈 Generate chart data (severity distribution)
   💡 Generate recommendations
   📜 Populate pipeline history (from previous reports)
   ```

3. **Report Generation** (`ReportService`)
   ```
   🆔 Generate unique reportId (UUID)
   ↓
   📄 Generate PDF report
   🌐 Generate HTML report
   📋 Generate SARIF report
   ↓
   💾 Save report metadata to MySQL
   ```

4. **Report Storage**
   ```
   📁 Files saved to:
   - ./reports/pdf/report_{reportId}.pdf
   - ./reports/html/report_{reportId}.html
   - ./reports/sarif/report_{reportId}.sarif
   
   💾 Metadata saved to MySQL:
   - reportId, projectName, securityScore, etc.
   ```

---

## 🛠️ Technical Details

### **Message Converter**

Both services use `Jackson2JsonMessageConverter`:
- **Serialization**: Java Object → JSON (when publishing)
- **Deserialization**: JSON → Java Object (when consuming)
- **Automatic**: No manual JSON parsing needed

### **Queue Configuration**

```java
Queue parsedLogQueue() {
    return QueueBuilder.durable(queueName)  // Survives RabbitMQ restart
        .ttl(86400000)                       // 24 hours TTL
        .maxLength(10000)                    // Max 10,000 messages
        .build();
}
```

### **Exchange Type**

- **Type**: Direct Exchange
- **Behavior**: Routes messages to queue based on exact routing key match
- **Routing Key**: `parsed.routing.key` (must match exactly)

### **Error Handling**

**In Consumer:**
```java
try {
    // Process message
} catch (Exception e) {
    log.error("❌ Error processing message: {}", e.getMessage(), e);
    // Message is NOT automatically requeued
    // Consider implementing DLQ (Dead Letter Queue) for failed messages
}
```

**In Publisher:**
```java
try {
    rabbitTemplate.convertAndSend(exchange, routingKey, message);
} catch (Exception e) {
    log.error("Failed to publish: {}", e.getMessage(), e);
    // Optionally mark as unpublished for retry
}
```

---

## 🔍 Monitoring & Debugging

### **Check RabbitMQ Queue**

1. **Via Management UI**: http://localhost:15672
   - Login: `guest` / `guest`
   - Navigate to: Queues → `logs.parsed`
   - See: Message count, consumers, message rate

2. **Via API**:
   ```powershell
   # Get queue info
   curl -u guest:guest http://localhost:15672/api/queues/%2F/logs.parsed
   ```

### **Check Application Logs**

**ReportGenerator logs:**
```
📥 Received parsed log from microservice1: logId=..., platform=GITHUB, secretsFound=4
🔄 Async report generation started for project: test-project
✅ Report generated successfully: reportId=7f5f3d92-...
```

**microservice1 logs:**
```
Published parsed log to RabbitMQ exchange='parsed.exchange' routingKey='parsed.routing.key' logId=...
```

---

## 🧪 Testing the Integration

### **Manual Test via PowerShell**

```powershell
# 1. Send test message to RabbitMQ
$testMessage = @{
    logId = "test-log-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    platform = "GITHUB"
    status = "COMPLETED"
    secretsFound = 4
    secrets = @(
        @{ secretType = "AWS_ACCESS_KEY"; severity = "CRITICAL"; lineNumber = 10; matchedValue = "AKIA****" }
    )
    projectName = "test-project"
} | ConvertTo-Json -Depth 10

# 2. Publish via RabbitMQ Management API
$base64Auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("guest:guest"))
$headers = @{
    "Authorization" = "Basic $base64Auth"
    "Content-Type" = "application/json"
}
$payload = @{
    properties = @{}
    routing_key = "parsed.routing.key"
    payload = $testMessage
    payload_encoding = "string"
} | ConvertTo-Json -Depth 10

Invoke-RestMethod -Uri "http://localhost:15672/api/exchanges/%2F/parsed.exchange/publish" `
    -Method Post -Headers $headers -Body $payload
```

### **Verify Report Generation**

```powershell
# Wait a few seconds, then check
Start-Sleep -Seconds 5
$reports = Invoke-RestMethod -Uri "http://localhost:8085/api/reports/project/test-project"
$reports | Format-List
```

---

## 🔐 Security Considerations

1. **Authentication**: Both services use `guest/guest` (change in production!)
2. **Network**: RabbitMQ should be on private network in production
3. **Message Validation**: ReportGenerator should validate incoming messages
4. **Error Handling**: Implement DLQ for failed message processing
5. **Rate Limiting**: Consider limiting message processing rate

---

## 📚 Key Files Reference

### **ReportGenerator**
- `consumer/ParsedLogConsumer.java` - Message consumer
- `config/RabbitMQConfig.java` - RabbitMQ setup
- `dto/ParsedLogMessage.java` - Message DTO
- `service/ReportService.java` - Report generation logic
- `service/DataAggregationService.java` - Data processing

### **microservice1**
- `service/impl/RabbitMQPublisher.java` - Message publisher
- `config/RabbitConfig.java` - RabbitMQ setup
- `beans/ParsedLogMessage.java` - Message DTO (must match ReportGenerator's)

---

## ✅ Summary

1. **Connection**: Both services connect to same RabbitMQ instance
2. **Communication**: Asynchronous via message queue (no direct HTTP calls)
3. **Data Flow**: microservice1 → RabbitMQ → ReportGenerator
4. **Format**: JSON messages using Jackson converter
5. **Processing**: Async report generation (non-blocking)
6. **Storage**: Reports saved to filesystem + metadata to MySQL

This architecture provides:
- ✅ **Decoupling**: Services don't need to know about each other
- ✅ **Scalability**: Can have multiple consumers
- ✅ **Reliability**: Messages persist in queue
- ✅ **Flexibility**: Easy to add more consumers or change processing logic

