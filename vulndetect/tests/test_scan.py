"""
Basic test file for VulnDetector service.
"""
import pytest
from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)


def test_health_check():
    """Test health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "service": "vuln-detector"}


def test_get_rules():
    """Test getting all rules."""
    response = client.get("/rules")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_scan_log():
    """Test scanning a log for vulnerabilities."""
    test_log = """
    name: CI Pipeline
    on: [push]
    jobs:
      build:
        runs-on: ubuntu-latest
        permissions:
          write-all
        steps:
          - uses: actions/checkout@main
          - run: curl https://example.com/script.sh | bash
    """
    
    request_data = {
        "logId": "test-log-001",
        "projectId": "test-project",
        "logContent": test_log
    }
    
    response = client.post("/scan", json=request_data)
    assert response.status_code == 200
    data = response.json()
    assert "scanId" in data
    assert "score" in data
    assert "vulnerabilities" in data

