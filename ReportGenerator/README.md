# ReportGenerator Microservice

DevOps Security Report Generator - Generates comprehensive security reports in PDF, HTML, and SARIF formats.

## Features

- ✅ **Multi-format Reports**: PDF, HTML, and SARIF (2.1.0)
- ✅ **Automatic Generation**: Consumes parsed logs from RabbitMQ
- ✅ **Security Metrics**: Calculates security scores and vulnerability statistics
- ✅ **Charts & Visualizations**: Pie charts for vulnerability distribution
- ✅ **Recommendations**: Automated security recommendations
- ✅ **REST API**: GET `/api/reports/{id}` endpoint
- ✅ **PostgreSQL Storage**: Stores report metadata
- ✅ **GitHub/GitLab Integration**: SARIF format compatible with Code Scanning

## Technology Stack

- **Framework**: Spring Boot 3.5.7
- **Language**: Java 17
- **Database**: MySQL
- **Message Queue**: RabbitMQ
- **PDF Generation**: Apache PDFBox
- **HTML Generation**: Thymeleaf + Custom Templates
- **Charts**: JFreeChart
- **Migration**: Flyway

## Prerequisites

- Java 17+
- Maven 3.8+
- MySQL 8.0+ (or use Docker)
- RabbitMQ 3.12+

## Configuration

### Database Setup

**Option 1: Local MySQL**
```sql
CREATE DATABASE reportdb;
```

**Option 2: Docker MySQL**
```bash
docker-compose up -d mysql
```

**Note:** The database will be created automatically if it doesn't exist (see `createDatabaseIfNotExist=true` in connection URL).

### Application Properties

Key configuration in `application.properties`:

```properties
# Server
server.port=8085

# MySQL
spring.datasource.url=jdbc:mysql://localhost:3306/reportdb?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=

# RabbitMQ
spring.rabbitmq.host=localhost
spring.rabbitmq.port=5672
rabbitmq.queue.parsed=logs.parsed
rabbitmq.exchange.parsed=parsed.exchange
rabbitmq.routing-key.parsed=parsed.routing.key

# Report Storage
report.storage.pdf=./reports/pdf
report.storage.html=./reports/html
report.storage.sarif=./reports/sarif
```

## Building and Running

### Build

```bash
cd ReportGenerator
mvn clean install
```

### Run

```bash
mvn spring-boot:run
```

Or with specific profile:

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

## API Endpoints

### GET `/api/reports/{id}`
Retrieve a report by ID in the specified format.

**Parameters:**
- `id` (path): Report ID
- `format` (query, optional): `pdf` (default), `html`, or `sarif`

**Example:**
```bash
# Get PDF report
curl http://localhost:8085/api/reports/{reportId}?format=pdf

# Get HTML report
curl http://localhost:8085/api/reports/{reportId}?format=html

# Get SARIF report
curl http://localhost:8085/api/reports/{reportId}?format=sarif
```

### GET `/api/reports/project/{projectName}`
Get all reports for a specific project.

**Example:**
```bash
curl http://localhost:8085/api/reports/project/my-awesome-project
```

### GET `/api/reports/health`
Health check endpoint.

## Report Formats

### PDF Report
- Professional layout with cover page
- Executive summary with security score
- Vulnerability details table
- Recommendations section
- Generated using Apache PDFBox

### HTML Report
- Responsive design
- Interactive charts
- Sortable vulnerability tables
- Print-friendly CSS
- Dark mode support ready

### SARIF Report
- SARIF 2.1.0 compliant
- GitHub Code Scanning compatible
- GitLab Code Quality compatible
- Includes all vulnerability details
- Tool and rule metadata

## Integration Flow

```
1. microservice1 (LogParser) → RabbitMQ (logs.parsed queue)
2. ReportGenerator consumes message
3. Data aggregation from parsed log
4. Generate reports (PDF, HTML, SARIF)
5. Store metadata in PostgreSQL
6. Reports available via REST API
```

## Report Content

Each report includes:

- **Project Information**: Project name, platform, pipeline ID, branch, commit
- **Security Metrics**: 
  - Security score (0-100)
  - Total vulnerabilities
  - Count by severity (Critical, High, Medium, Low)
- **Vulnerability Details**:
  - Secret type
  - Severity level
  - Line number
  - Masked value
- **Charts**: Vulnerability distribution pie chart
- **Recommendations**: Automated security recommendations
- **Pipeline History**: Evolution tracking (can be extended)

## Security Score Calculation

The security score is calculated as:
- Base: 100 points
- Critical vulnerability: -20 points each
- High vulnerability: -10 points each
- Medium vulnerability: -5 points each
- Low vulnerability: -2 points each
- Minimum score: 0, Maximum score: 100

## Docker Support

To run with Docker:

```bash
# Build
docker build -t report-generator:latest .

# Run
docker run -d \
  --name report-generator \
  -p 8085:8085 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/reportdb \
  -e SPRING_RABBITMQ_HOST=rabbitmq \
  report-generator:latest
```

## Monitoring

### Actuator Endpoints

```bash
# Health
curl http://localhost:8085/actuator/health

# Metrics
curl http://localhost:8085/actuator/metrics
```

### Swagger UI

Access API documentation at:
```
http://localhost:8085/swagger-ui.html
```

## Troubleshooting

### Reports not generating
- Check RabbitMQ connection
- Verify queue name matches microservice1 configuration
- Check PostgreSQL connection
- Review logs for errors

### File storage issues
- Ensure `reports/` directory is writable
- Check disk space
- Verify storage paths in application.properties

## Development

### Project Structure

```
ReportGenerator/
├── src/main/java/com/safeops/reportgenerator/
│   ├── config/          # Configuration classes
│   ├── consumer/        # RabbitMQ consumers
│   ├── controller/       # REST controllers
│   ├── dto/             # Data transfer objects
│   ├── model/            # Entity models
│   ├── repository/       # JPA repositories
│   └── service/          # Business logic
└── src/main/resources/
    ├── db/migration/     # Flyway migrations
    └── templates/       # Thymeleaf templates
```

## License

Part of the SafeOps-LogMiner suite.

---

**Built with ❤️ by the SafeOps Team**


