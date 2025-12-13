# 🎯 SafeOps LogCollector

[See Use Case Diagram Description](./USE_CASES.md) — Simple actors and use cases overview with an optional PlantUML diagram.

**CI/CD Log Collection Microservice** - Automatically collects logs from GitHub Actions, GitLab CI, and Jenkins.

## 🚀 Features

- ✅ **Multi-Platform Support**: GitHub Actions, GitLab CI, Jenkins
- ✅ **Webhook Integration**: Real-time log collection via webhooks
- ✅ **API Collection**: Pull logs on-demand via REST API
- ✅ **Async Processing**: RabbitMQ message queue for scalability
- ✅ **Resilience**: Circuit breaker, retry logic, fallback mechanisms
- ✅ **MongoDB Storage**: Fast NoSQL storage for raw logs
- ✅ **Comprehensive API**: RESTful endpoints for all operations
- ✅ **Production Ready**: Docker support, health checks, metrics

## 📋 Prerequisites

- Java 17+
- Maven 3.8+
- Docker & Docker Compose
- MongoDB 7.0+
- RabbitMQ 3.12+
- Redis 7.2+ (optional)

## 🔧 Configuration

### Environment Variables
```bash
# MongoDB
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_DATABASE=safeops_logs
MONGODB_USERNAME=admin
MONGODB_PASSWORD=admin123

# RabbitMQ
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USERNAME=guest
RABBITMQ_PASSWORD=guest

# GitHub
GITHUB_TOKEN=your_github_token
GITHUB_WEBHOOK_SECRET=your_webhook_secret

# GitLab
GITLAB_TOKEN=your_gitlab_token
GITLAB_WEBHOOK_SECRET=your_webhook_secret

# Jenkins
JENKINS_URL=http://localhost:8080
JENKINS_USERNAME=admin
JENKINS_TOKEN=your_jenkins_token
```

## 🏃 Quick Start

### 1. Start Infrastructure
```bash
cd docker
docker-compose up -d
```

### 2. Build Application
```bash
mvn clean install
```

### 3. Run Application
```bash
mvn spring-boot:run
```

Or with specific profile:
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

### 4. Verify
```bash
# Health check
curl http://localhost:8081/actuator/health

# Test endpoint
curl http://localhost:8081/api/logs/stats
```

## 📡 API Endpoints

### Log Management
```http
POST   /api/logs/upload                     # Upload log manually
GET    /api/logs/{id}                       # Get log by ID
GET    /api/logs/external/{logId}           # Get by external ID
GET    /api/logs/repository/{repository}    # Get logs by repo
GET    /api/logs/platform/{platform}        # Get logs by platform
DELETE /api/logs/{id}                       # Delete log
GET    /api/logs/stats                      # Get statistics
```

### GitHub Integration
```http
POST /api/logs/github/{owner}/{repo}/{runId}        # Collect specific run
POST /api/logs/github/{owner}/{repo}/recent         # Collect recent runs
```

### GitLab Integration
```http
POST /api/logs/gitlab/{projectId}/{pipelineId}      # Collect specific pipeline
POST /api/logs/gitlab/{projectId}/recent            # Collect recent pipelines
```

### Jenkins Integration
```http
POST /api/logs/jenkins/{jobName}/{buildNumber}      # Collect specific build
POST /api/logs/jenkins/{jobName}/recent             # Collect recent builds
GET  /api/logs/jenkins/jobs                         # List all jobs
```

### Webhooks
```http
POST /webhooks/github      # Receive GitHub webhooks
POST /webhooks/gitlab      # Receive GitLab webhooks
POST /webhooks/jenkins     # Receive Jenkins webhooks
GET  /webhooks/health      # Webhook health check
POST /webhooks/retry       # Retry failed webhooks
```

## 🔗 Webhook Configuration

### GitHub

1. Go to repository settings → Webhooks
2. Add webhook:
    - **Payload URL**: `http://your-server/webhooks/github`
    - **Content type**: `application/json`
    - **Secret**: Your webhook secret
    - **Events**: Workflow runs, Workflow jobs

### GitLab

1. Go to project settings → Webhooks
2. Add webhook:
    - **URL**: `http://your-server/webhooks/gitlab`
    - **Secret token**: Your webhook secret
    - **Triggers**: Pipeline events, Job events

### Jenkins

1. Install "Generic Webhook Trigger" plugin
2. Configure job:
    - **Post-build action**: "Send Webhook"
    - **URL**: `http://your-server/webhooks/jenkins`

## 📊 Monitoring

### Actuator Endpoints
```bash
# Health
http://localhost:8081/actuator/health

# Metrics
http://localhost:8081/actuator/metrics

# Prometheus
http://localhost:8081/actuator/prometheus

# Info
http://localhost:8081/actuator/info
```

## 🐳 Docker Deployment

### Build Image
```bash
docker build -t safeops-logcollector:latest .
```

### Run Container
```bash
docker run -d \
  --name logcollector \
  -p 8081:8081 \
  -e MONGODB_HOST=mongodb \
  -e RABBITMQ_HOST=rabbitmq \
  -e GITHUB_TOKEN=your_token \
  safeops-logcollector:latest
```

## 🧪 Testing

### Run Tests
```bash
mvn test
```

### Integration Tests
```bash
mvn verify
```

### Manual Testing
```bash
# Upload a test log
curl -X POST http://localhost:8081/api/logs/upload \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "GITHUB_ACTIONS",
    "repository": "test/repo",
    "rawLog": "Test log content",
    "status": "SUCCESS"
  }'
```

## 📝 Architecture
```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   GitHub     │────▶│ LogCollector │────▶│   MongoDB    │
│   Actions    │     │   Service    │     │              │
└──────────────┘     └──────────────┘     └──────────────┘
                            │
┌──────────────┐            │              ┌──────────────┐
│   GitLab     │────────────┤              │  RabbitMQ    │
│     CI       │            │              │   Queues     │
└──────────────┘            │              └──────────────┘
                            │                      │
┌──────────────┐            │                      ▼
│   Jenkins    │────────────┘              ┌──────────────┐
│              │                           │  LogParser   │
└──────────────┘                           │  (Service 2) │
                                           └──────────────┘
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is part of the SafeOps-LogMiner suite.

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

**Built with ❤️ by the SafeOps Team**