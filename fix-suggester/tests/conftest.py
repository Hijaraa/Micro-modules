"""
Pytest configuration and fixtures for FixSuggester tests.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch

from src.main import app


@pytest.fixture(scope="function")
def client():
    """Create a test client."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def sample_vulnerability_data():
    """Sample vulnerability data for testing."""
    return {
        "id": 1,
        "ruleName": "AWS_ACCESS_KEY",
        "matchedContent": 'aws_access_key_id = "AKIAIOSFODNN7EXAMPLE"',
        "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
        "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
        "lineNumber": 5,
        "severity": "CRITICAL"
    }


@pytest.fixture
def sample_vulnerability_github_token():
    """Sample GitHub token vulnerability data."""
    return {
        "id": 2,
        "ruleName": "GITHUB_TOKEN",
        "matchedContent": "token: ghp_abc123def456",
        "context": "3: token: ghp_abc123def456",
        "remediation": "Never commit GitHub tokens. Use ${{ secrets.GITHUB_TOKEN }} instead.",
        "lineNumber": 3,
        "severity": "CRITICAL"
    }


@pytest.fixture
def sample_vulnerability_unpinned_action():
    """Sample unpinned action vulnerability data."""
    return {
        "id": 3,
        "ruleName": "UNPINNED_ACTION",
        "matchedContent": "uses: actions/checkout@main",
        "context": "10: uses: actions/checkout@main",
        "remediation": "Pin actions to full commit SHA: uses: actions/checkout@abc123def456...",
        "lineNumber": 10,
        "severity": "HIGH"
    }


@pytest.fixture
def sample_vulnerability_permissions():
    """Sample write-all permissions vulnerability data."""
    return {
        "id": 4,
        "ruleName": "WRITE_ALL_PERMISSIONS",
        "matchedContent": "permissions: write-all",
        "context": "7: permissions: write-all",
        "remediation": "Use minimal permissions. Specify only needed scopes.",
        "lineNumber": 7,
        "severity": "CRITICAL"
    }


@pytest.fixture
def sample_vulnerability_curl_bash():
    """Sample curl pipe bash vulnerability data."""
    return {
        "id": 5,
        "ruleName": "CURL_PIPE_BASH",
        "matchedContent": "curl -sSL https://example.com/install.sh | bash",
        "context": "12: curl -sSL https://example.com/install.sh | bash",
        "remediation": "Download scripts, verify checksums, then execute separately.",
        "lineNumber": 12,
        "severity": "CRITICAL"
    }

