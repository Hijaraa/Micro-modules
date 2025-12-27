# VulnDetector Microservice

A comprehensive security scanning microservice for analyzing CI/CD logs and detecting security vulnerabilities in build pipelines, GitHub Actions workflows, and deployment scripts.

## Overview

VulnDetector is a FastAPI-based microservice that scans CI/CD logs for security vulnerabilities using a rules-based engine. It detects common security issues such as:

- Hardcoded secrets (AWS keys, GitHub tokens)
- Unpinned GitHub Actions
- Excessive permissions
- Dangerous execution patterns
- And more...

## Architecture

The service follows a clean architecture pattern:

```
vuln-detector/
├── src/
│   ├── main.py              # FastAPI application and endpoints
│   ├── core/                # Core configuration and database setup
│   ├── models/              # SQLAlchemy database models
│   ├── schemas/             # Pydantic validation schemas
│   └── services/            # Business logic (rules engine)
├── scripts/                 # Database initialization scripts
├── tests/                   # Test files
└── requirements.txt         # Python dependencies
```

## Features

- **Rule-based Scanning**: Configurable regex-based security rules stored in database
- **Severity Scoring**: Automatic risk assessment with 0-10 scoring system
- **OWASP Mapping**: Rules mapped to OWASP CI/CD Security Top 10
- **SLSA Compliance**: Support for SLSA level tracking
- **RESTful API**: Clean REST endpoints for scanning and querying
- **MySQL Integration**: Persistent storage for rules, scans, and vulnerabilities

## Prerequisites

- Python 3.11 or higher
- MySQL 8.0 or higher
- pip (Python package manager)

## Setup Instructions

### 1. Install MySQL

Ensure MySQL 8.0+ is installed and running on your system.

```bash
# Create database and user
mysql -u root -p

CREATE DATABASE vulndetector;
CREATE USER 'safeops'@'localhost' IDENTIFIED BY 'safeops123';
GRANT ALL PRIVILEGES ON vulndetector.* TO 'safeops'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 2. Create Python Virtual Environment

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment

Copy the example environment file and update if needed:

```bash
# .env file is already created with default values
# Edit .env if you need to change database connection details
```

### 5. Initialize Database

Run the initialization script to create tables and seed security rules:

```bash
python scripts/init_db.py
```

This will:
- Drop existing tables (if any)
- Create all required tables
- Seed 5 default security rules

## Running the Service

### Development Mode

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload
```

### Production Mode

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8001 --workers 4
```

The service will be available at: `http://localhost:8001`

## API Documentation

Once the service is running, interactive API documentation is available at:
- Swagger UI: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`

## API Endpoints

### POST /scan

Scan CI/CD log content for security vulnerabilities.

**Request Body:**
```json
{
  "logId": "log-001",
  "projectId": "project-abc",
  "logContent": "your log content here..."
}
```

**Response:**
```json
{
  "scanId": 1,
  "logId": "log-001",
  "score": 6.0,
  "riskLevel": "MEDIUM",
  "totalVulnerabilities": 2,
  "criticalCount": 1,
  "highCount": 1,
  "mediumCount": 0,
  "lowCount": 0,
  "vulnerabilities": [
    {
      "id": 1,
      "ruleName": "AWS_ACCESS_KEY",
      "severity": "CRITICAL",
      "lineNumber": 5,
      "matchedContent": "AKIAIOSFODNN7EXAMPLE",
      "context": "3: ...\n4: ...\n5: AKIAIOSFODNN7EXAMPLE\n6: ...",
      "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles."
    }
  ],
  "scanDate": "2024-01-15T10:30:00"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8001/scan" \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "test-log-001",
    "projectId": "my-project",
    "logContent": "permissions:\n  write-all\nuses: actions/checkout@main"
  }'
```

### GET /rules

Get all security rules configured in the system.

**Response:**
```json
[
  {
    "id": 1,
    "name": "AWS_ACCESS_KEY",
    "description": "Detects hardcoded AWS access keys in CI/CD workflows",
    "severity": "CRITICAL",
    "category": "SECRETS",
    "pattern": "(AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}",
    "owasp_mapping": "CICD-SEC-1",
    "slsa_level": 2,
    "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
    "enabled": true,
    "created_at": "2024-01-15T10:00:00",
    "updated_at": "2024-01-15T10:00:00"
  }
]
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8001/rules"
```

### GET /vulnerabilities/{log_id}

Get all vulnerabilities detected for a specific log ID.

**cURL Example:**
```bash
curl -X GET "http://localhost:8001/vulnerabilities/test-log-001"
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "vuln-detector"
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8001/health"
```

## Testing Examples

### Test with GitHub Actions Workflow

```bash
curl -X POST "http://localhost:8001/scan" \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "github-actions-001",
    "projectId": "my-repo",
    "logContent": "name: CI\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    permissions:\n      write-all\n    steps:\n      - uses: actions/checkout@main\n      - run: curl https://example.com/script.sh | bash"
  }'
```

### Test with AWS Credentials

```bash
curl -X POST "http://localhost:8001/scan" \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "aws-test-001",
    "projectId": "aws-project",
    "logContent": "export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE\nexport AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
  }'
```

## Scoring System

The service uses a scoring system (0-10) to assess security risk:

- **Starting Score**: 10.0
- **CRITICAL** vulnerability: -2.0 points
- **HIGH** vulnerability: -1.0 points
- **MEDIUM** vulnerability: -0.5 points
- **LOW** vulnerability: -0.2 points

**Risk Levels:**
- **LOW**: Score ≥ 8.0
- **MEDIUM**: Score ≥ 6.0
- **HIGH**: Score ≥ 4.0
- **CRITICAL**: Score < 4.0

## Default Security Rules

The service comes pre-configured with 5 security rules:

1. **AWS_ACCESS_KEY** (CRITICAL) - Detects hardcoded AWS access keys
2. **GITHUB_TOKEN** (CRITICAL) - Detects exposed GitHub tokens
3. **UNPINNED_ACTION** (HIGH) - Detects unpinned GitHub Actions
4. **WRITE_ALL_PERMISSIONS** (CRITICAL) - Detects excessive permissions
5. **CURL_PIPE_BASH** (CRITICAL) - Detects dangerous curl|bash patterns

## Database Schema

### Tables

- **rules**: Security rules configuration
- **vulnerabilities**: Detected vulnerabilities
- **scans**: Scan results and metadata

See model files in `src/models/` for detailed schema definitions.

## Development

### Running Tests

```bash
pytest tests/
```

### Code Structure

- `src/core/`: Configuration and database setup
- `src/models/`: SQLAlchemy ORM models
- `src/schemas/`: Pydantic validation schemas
- `src/services/`: Business logic and rules engine
- `src/main.py`: FastAPI application and routes

## Troubleshooting

### Database Connection Issues

- Verify MySQL is running: `mysql -u safeops -p`
- Check database exists: `SHOW DATABASES;`
- Verify credentials in `.env` file

### Port Already in Use

If port 8001 is already in use, change `API_PORT` in `.env` file.

### Import Errors

Ensure you're in the project root directory and virtual environment is activated.

## License

This project is part of the SafeOps LogMiner system.

