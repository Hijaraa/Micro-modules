"""
Basic test file for FixSuggester service.
"""
import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


def test_health_check():
    """Test health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "service": "fix-suggester"}


def test_root_endpoint():
    """Test root endpoint."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "FixSuggester"
    assert "endpoints" in data


def test_generate_fix_from_data():
    """Test generating fix from vulnerability data."""
    vulnerability_data = {
        "id": 1,
        "ruleName": "AWS_ACCESS_KEY",
        "matchedContent": 'aws_access_key_id = "AKIAIOSFODNN7EXAMPLE"',
        "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
        "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
        "lineNumber": 5,
        "severity": "CRITICAL"
    }
    
    response = client.post("/fix", json=vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "originalCode" in data
    assert "fixedCode" in data
    assert "diff" in data
    assert "explanation" in data
    assert "remediation" in data


def test_generate_fix_github_token():
    """Test fix generation for GitHub token."""
    vulnerability_data = {
        "id": 2,
        "ruleName": "GITHUB_TOKEN",
        "matchedContent": "token: ghp_abc123def456",
        "context": "3: token: ghp_abc123def456",
        "remediation": "Never commit GitHub tokens. Use ${{ secrets.GITHUB_TOKEN }} instead.",
        "lineNumber": 3,
        "severity": "CRITICAL"
    }
    
    response = client.post("/fix", json=vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "GITHUB_TOKEN" in data["fixedCode"] or "secrets" in data["fixedCode"]


def test_generate_fix_unpinned_action():
    """Test fix generation for unpinned action."""
    vulnerability_data = {
        "id": 3,
        "ruleName": "UNPINNED_ACTION",
        "matchedContent": "uses: actions/checkout@main",
        "context": "10: uses: actions/checkout@main",
        "remediation": "Pin actions to full commit SHA: uses: actions/checkout@abc123def456...",
        "lineNumber": 10,
        "severity": "HIGH"
    }
    
    response = client.post("/fix", json=vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "uses:" in data["fixedCode"]
    assert "@" in data["fixedCode"]


def test_generate_fix_write_all_permissions():
    """Test fix generation for write-all permissions."""
    vulnerability_data = {
        "id": 4,
        "ruleName": "WRITE_ALL_PERMISSIONS",
        "matchedContent": "permissions: write-all",
        "context": "7: permissions: write-all",
        "remediation": "Use minimal permissions. Specify only needed scopes.",
        "lineNumber": 7,
        "severity": "CRITICAL"
    }
    
    response = client.post("/fix", json=vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "permissions:" in data["fixedCode"].lower()
    assert "write-all" not in data["fixedCode"].lower()


def test_generate_fix_curl_pipe_bash():
    """Test fix generation for curl | bash pattern."""
    vulnerability_data = {
        "id": 5,
        "ruleName": "CURL_PIPE_BASH",
        "matchedContent": "curl -sSL https://example.com/install.sh | bash",
        "context": "12: curl -sSL https://example.com/install.sh | bash",
        "remediation": "Download scripts, verify checksums, then execute separately.",
        "lineNumber": 12,
        "severity": "CRITICAL"
    }
    
    response = client.post("/fix", json=vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "curl" in data["fixedCode"].lower()
    assert "|" not in data["fixedCode"] or "bash" in data["fixedCode"]

