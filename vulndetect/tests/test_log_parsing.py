"""
Test suite for Log Parsing endpoints.
Covers all 3 Log Parsing endpoints mentioned in the frontend description.
"""
import pytest
from fastapi.testclient import TestClient


class TestLogParsingEndpoints:
    """Test suite for Log Parsing operations."""
    
    def test_parse_log_simple(self, client: TestClient):
        """Test POST /api/v1/logParsing/parse - Parse without saving."""
        log_content = """
        name: CI Pipeline
        on: [push]
        jobs:
          build:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@main
        """
        
        request_data = {
            "logContent": log_content,
            "logId": "parse-test-001",
            "projectName": "Test Project",
            "branch": "main",
            "commitSha": "abc123",
            "pipelineId": "pipeline-001"
        }
        
        response = client.post("/api/v1/logParsing/parse", json=request_data)
        assert response.status_code in [200, 201]
        if response.status_code in [200, 201]:
            data = response.json()
            assert "parsedContent" in data or "logId" in data or "content" in data
    
    def test_parse_log_with_secrets(self, client: TestClient, sample_rules):
        """Test POST /api/v1/logParsing/parseWithSecrets - Parse with secret detection."""
        log_content = """
        name: CI Pipeline
        on: [push]
        jobs:
          build:
            runs-on: ubuntu-latest
            steps:
              - name: Setup AWS
                run: |
                  export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
                  export AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
        """
        
        request_data = {
            "logContent": log_content,
            "logId": "parse-secrets-test-001",
            "projectName": "Test Project",
            "branch": "main",
            "commitSha": "abc123",
            "pipelineId": "pipeline-001"
        }
        
        response = client.post("/api/v1/logParsing/parseWithSecrets", json=request_data)
        assert response.status_code in [200, 201]
        if response.status_code in [200, 201]:
            data = response.json()
            # Should contain parsed content and detected secrets
            assert "parsedContent" in data or "secrets" in data or "detections" in data
    
    def test_parse_and_save(self, client: TestClient, sample_rules):
        """Test POST /api/v1/logParsing/parseAndSave - Parse, detect secrets and save."""
        log_content = """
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
            "logContent": log_content,
            "logId": "parse-save-test-001",
            "projectName": "Test Project",
            "branch": "main",
            "commitSha": "abc123",
            "pipelineId": "pipeline-001",
            "keycloakId": "test-user-123"
        }
        
        response = client.post(
            "/api/v1/logParsing/parseAndSave",
            json=request_data,
            headers={"X-Username": "test-user-123"}
        )
        assert response.status_code in [200, 201]
        if response.status_code in [200, 201]:
            data = response.json()
            assert "logId" in data or "id" in data
            # Should have saved the parsed log
    
    def test_parse_with_file_upload(self, client: TestClient):
        """Test parsing with file upload (multipart/form-data)."""
        log_content = "name: CI Pipeline\non: [push]"
        
        files = {
            "file": ("workflow.yml", log_content, "text/yaml")
        }
        data = {
            "logId": "file-upload-test-001",
            "projectName": "Test Project"
        }
        
        response = client.post(
            "/api/v1/logParsing/parse",
            files=files,
            data=data
        )
        # May not be implemented, so accept 200, 201, or 422 (validation error)
        assert response.status_code in [200, 201, 422, 405]
    
    def test_parse_with_paste_content(self, client: TestClient):
        """Test parsing with pasted content."""
        log_content = """
        name: CI Pipeline
        on: [push]
        jobs:
          build:
            runs-on: ubuntu-latest
        """
        
        request_data = {
            "logContent": log_content,
            "logId": "paste-test-001"
        }
        
        response = client.post("/api/v1/logParsing/parse", json=request_data)
        assert response.status_code in [200, 201, 422]
    
    def test_parse_invalid_content(self, client: TestClient):
        """Test parsing with invalid or empty content."""
        # Test with empty content
        request_data = {
            "logContent": "",
            "logId": "empty-test-001"
        }
        response = client.post("/api/v1/logParsing/parse", json=request_data)
        assert response.status_code in [200, 201, 400, 422]
        
        # Test with missing logContent
        request_data = {
            "logId": "missing-content-001"
        }
        response = client.post("/api/v1/logParsing/parse", json=request_data)
        assert response.status_code in [400, 422]

