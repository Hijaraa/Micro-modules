# FixSuggester Microservice

An automated fix generation microservice that provides security remediation suggestions for vulnerabilities detected by the VulnDetector service.

## Overview

FixSuggester is a FastAPI-based microservice that generates automated code fixes for security vulnerabilities found in CI/CD logs. It uses Jinja2 templates to create context-aware fixes based on the type of vulnerability detected.

## Architecture

The service follows a template-based architecture:

```
fix-suggester/
├── src/
│   ├── main.py              # FastAPI application and endpoints
│   ├── core/                # Configuration
│   ├── services/            # Fix generation logic
│   └── templates/           # Jinja2 fix templates
│       └── fixes/           # Rule-specific templates
├── tests/                   # Test files
└── requirements.txt         # Python dependencies
```

## Features

- **Template-based Fix Generation**: Jinja2 templates for each vulnerability type
- **Context-aware Fixes**: Analyzes vulnerability context to generate appropriate fixes
- **Multiple Fix Types**: Supports fixes for secrets, permissions, actions, and execution patterns
- **Diff Generation**: Provides before/after code with diff output
- **Integration with VulnDetector**: Works seamlessly with the VulnDetector microservice

## Prerequisites

- Python 3.11 or higher
- VulnDetector microservice running (optional, for full integration)
- pip (Python package manager)

## Setup Instructions

### 1. Create Python Virtual Environment

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment

Create a `.env` file in the project root:

```bash
VULN_DETECTOR_URL=http://localhost:8001
API_PORT=8002
```

Or copy from `.env.example`:

```bash
cp .env.example .env
```

## Running the Service

### Development Mode

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8002 --reload
```

### Production Mode

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8002 --workers 4
```

The service will be available at: `http://localhost:8002`

## API Documentation

Once the service is running, interactive API documentation is available at:
- Swagger UI: `http://localhost:8002/docs`
- ReDoc: `http://localhost:8002/redoc`

## API Endpoints

### POST /fix

Generate fix from vulnerability data provided in request body.

**Request Body:**
```json
{
  "id": 1,
  "ruleName": "AWS_ACCESS_KEY",
  "matchedContent": "aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
  "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
  "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
  "lineNumber": 5,
  "severity": "CRITICAL"
}
```

**Response:**
```json
{
  "originalCode": "aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
  "fixedCode": "aws_access_key_id = ${{ secrets.AWS_ACCESS_KEY_ID }}",
  "diff": "- aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"\n+ aws_access_key_id = ${{ secrets.AWS_ACCESS_KEY_ID }}",
  "explanation": "AWS access keys should never be hardcoded in CI/CD workflows. Use GitHub Secrets or AWS IAM roles for secure credential management.",
  "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
  "ruleName": "AWS_ACCESS_KEY"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8002/fix" \
  -H "Content-Type: application/json" \
  -d '{
    "id": 1,
    "ruleName": "AWS_ACCESS_KEY",
    "matchedContent": "aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
    "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
    "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
    "lineNumber": 5,
    "severity": "CRITICAL"
  }'
```

### POST /fix/{vuln_id}

Generate fix for vulnerability by ID (requires VulnDetector integration).

**Note:** This endpoint currently requires vulnerability data to be passed or VulnDetector API enhancement.

**cURL Example:**
```bash
curl -X POST "http://localhost:8002/fix/1"
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "fix-suggester"
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8002/health"
```

### GET /

Root endpoint with service information.

**Response:**
```json
{
  "service": "FixSuggester",
  "version": "1.0.0",
  "description": "Automated fix generator for security vulnerabilities",
  "endpoints": {
    "POST /fix/{vuln_id}": "Generate fix for vulnerability by ID",
    "POST /fix": "Generate fix from vulnerability data",
    "GET /health": "Health check"
  }
}
```

## Supported Fix Types

### 1. AWS Access Key Fix

**Template:** `aws_access_key.j2`

Replaces hardcoded AWS access keys with GitHub Secrets references.

**Example:**
- **Before:** `aws_access_key_id = "AKIAIOSFODNN7EXAMPLE"`
- **After:** `aws_access_key_id = ${{ secrets.AWS_ACCESS_KEY_ID }}`

### 2. GitHub Token Fix

**Template:** `github_token.j2`

Replaces hardcoded GitHub tokens with the built-in `GITHUB_TOKEN` secret.

**Example:**
- **Before:** `token: ghp_abc123def456...`
- **After:** `token: ${{ secrets.GITHUB_TOKEN }}`

### 3. Unpinned Action Fix

**Template:** `unpinned_action.j2`

Pins GitHub Actions to full commit SHA instead of branch/tag references.

**Example:**
- **Before:** `uses: actions/checkout@main`
- **After:** `uses: actions/checkout@8e5e7e5ab8b370d6c329ec480221332ada57f0ab`

### 4. Write-All Permissions Fix

**Template:** `write_all_permissions.j2`

Replaces `write-all` permissions with minimal required scopes.

**Example:**
- **Before:**
  ```yaml
  permissions: write-all
  ```
- **After:**
  ```yaml
  permissions:
    contents: read
    pull-requests: write
    issues: write
  ```

### 5. Curl Pipe Bash Fix

**Template:** `curl_pipe_bash.j2`

Replaces dangerous `curl | bash` patterns with secure download-verify-execute pattern.

**Example:**
- **Before:** `curl -sSL https://example.com/install.sh | bash`
- **After:**
  ```bash
  curl -sSL -o install.sh https://example.com/install.sh
  sha256sum -c install.sh.sha256
  bash install.sh
  ```

## Integration with VulnDetector

FixSuggester is designed to work with the VulnDetector microservice:

1. **VulnDetector** scans CI/CD logs and detects vulnerabilities
2. **FixSuggester** generates automated fixes for detected vulnerabilities
3. Users can apply fixes directly or review them before implementation

### Workflow Example

```bash
# 1. Scan log with VulnDetector
curl -X POST "http://localhost:8001/scan" \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "log-001",
    "projectId": "my-project",
    "logContent": "aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\""
  }'

# 2. Get vulnerabilities
curl -X GET "http://localhost:8001/vulnerabilities/log-001"

# 3. Generate fix for each vulnerability
curl -X POST "http://localhost:8002/fix" \
  -H "Content-Type: application/json" \
  -d '{
    "id": 1,
    "ruleName": "AWS_ACCESS_KEY",
    "matchedContent": "aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
    "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
    "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
    "lineNumber": 5,
    "severity": "CRITICAL"
  }'
```

## Template Development

Templates are located in `src/templates/fixes/` and use Jinja2 syntax.

### Template Variables

Available variables in templates:
- `original_code`: The original code line
- `matched_content`: The matched vulnerability content
- `context`: Full context (surrounding lines)
- `line_number`: Line number where vulnerability was found
- `remediation`: Remediation advice from the rule

### Creating New Templates

1. Create a new `.j2` file in `src/templates/fixes/`
2. Add template mapping in `src/services/fix_generator.py`:
   ```python
   self.template_map = {
       "YOUR_RULE_NAME": "your_template.j2",
       ...
   }
   ```
3. Implement the template with Jinja2 syntax

## Testing

Run tests with pytest:

```bash
pytest tests/
```

## Troubleshooting

### Template Not Found

If you get a template not found error:
1. Check that the template file exists in `src/templates/fixes/`
2. Verify the template mapping in `fix_generator.py`
3. Ensure the template name matches the rule name

### VulnDetector Connection Issues

If FixSuggester can't connect to VulnDetector:
1. Verify VulnDetector is running on the configured port
2. Check `VULN_DETECTOR_URL` in `.env` file
3. Use the `/fix` endpoint with full vulnerability data instead

### Port Already in Use

If port 8002 is already in use, change `API_PORT` in `.env` file.

## License

This project is part of the SafeOps LogMiner system.

