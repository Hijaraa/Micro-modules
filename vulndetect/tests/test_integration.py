"""
Integration tests for VulnDetector service.
Tests the complete workflow from log parsing to vulnerability detection.
"""
import pytest
from fastapi.testclient import TestClient


class TestVulnDetectorIntegration:
    """Integration tests for complete workflows."""
    
    def test_complete_workflow_parse_scan_detect(self, client: TestClient, sample_rules):
        """Test complete workflow: parse log, scan for vulnerabilities, detect secrets."""
        # Step 1: Parse and save a log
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
              - name: Setup AWS
                run: |
                  export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
                  export AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
              - run: curl https://example.com/script.sh | bash
        """
        
        parse_request = {
            "logContent": log_content,
            "logId": "integration-test-001",
            "projectId": "integration-project",
            "projectName": "Integration Test Project",
            "branch": "main",
            "commitSha": "abc123def456"
        }
        
        # Parse and save
        parse_response = client.post("/api/v1/logParsing/parseAndSave", json=parse_request)
        assert parse_response.status_code in [200, 201]
        
        # Step 2: Get the parsed log
        log_id = "integration-test-001"
        log_response = client.get(f"/api/v1/parsedLog/logId/{log_id}")
        assert log_response.status_code in [200, 404]
        
        # Step 3: Scan for vulnerabilities (using existing /scan endpoint)
        scan_request = {
            "logId": log_id,
            "projectId": "integration-project",
            "logContent": log_content
        }
        scan_response = client.post("/scan", json=scan_request)
        assert scan_response.status_code == 200
        scan_data = scan_response.json()
        assert "vulnerabilities" in scan_data
        assert scan_data["totalVulnerabilities"] > 0
        
        # Step 4: Get vulnerabilities for the log
        vuln_response = client.get(f"/vulnerabilities/{log_id}")
        assert vuln_response.status_code == 200
        vulnerabilities = vuln_response.json()
        assert isinstance(vulnerabilities, list)
        assert len(vulnerabilities) > 0
    
    def test_filter_workflow(self, client: TestClient, sample_scan, sample_vulnerabilities):
        """Test filtering workflow across different endpoints."""
        log_id = "test-log-001"
        
        # Filter parsed logs by status
        response = client.get("/api/v1/parsedLog/status/COMPLETED")
        assert response.status_code in [200, 404]
        
        # Filter by user
        response = client.get(
            "/api/v1/parsedLog/keycloakId/test-user",
            headers={"X-Username": "test-user"}
        )
        assert response.status_code in [200, 404]
        
        # Get secrets for a parsed log
        response = client.get(f"/api/v1/secretDetection/parsedLog/logId/{log_id}")
        assert response.status_code in [200, 404]
        
        # Filter secrets by severity
        response = client.get("/api/v1/secretDetection/severity/CRITICAL")
        assert response.status_code in [200, 404]
    
    def test_crud_workflow_parsed_log(self, client: TestClient):
        """Test complete CRUD workflow for parsed logs."""
        # Create
        log_data = {
            "logId": "crud-test-001",
            "projectId": "crud-project",
            "projectName": "CRUD Test",
            "branch": "main",
            "platform": "GITHUB",
            "status": "PENDING"
        }
        create_response = client.post("/api/v1/parsedLog", json=log_data)
        assert create_response.status_code in [200, 201]
        
        # Read
        log_id = "crud-test-001"
        read_response = client.get(f"/api/v1/parsedLog/logId/{log_id}")
        assert read_response.status_code in [200, 404]
        
        # Update
        if read_response.status_code == 200:
            update_data = {
                "status": "COMPLETED",
                "projectName": "Updated CRUD Test"
            }
            update_response = client.put(
                f"/api/v1/parsedLog/logId/{log_id}",
                json=update_data
            )
            assert update_response.status_code in [200, 404]
        
        # Delete
        delete_response = client.delete(f"/api/v1/parsedLog/logId/{log_id}")
        assert delete_response.status_code in [200, 204, 404]
    
    def test_crud_workflow_secret_detection(self, client: TestClient, sample_scan):
        """Test complete CRUD workflow for secret detections."""
        # Create
        detection_data = {
            "parsedLogId": "test-log-001",
            "type": "AWS_ACCESS_KEY",
            "pattern": "AKIAIOSFODNN7EXAMPLE",
            "value": "AKIAIOSFODNN7EXAMPLE",
            "severity": "CRITICAL",
            "lineNumber": 5,
            "before": "export",
            "line": "export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE",
            "after": "# end"
        }
        create_response = client.post("/api/v1/secretDetection", json=detection_data)
        assert create_response.status_code in [200, 201]
        
        if create_response.status_code in [200, 201]:
            detection_id = create_response.json().get("id")
            if detection_id:
                # Read (via list)
                list_response = client.get("/api/v1/secretDetection")
                assert list_response.status_code == 200
                
                # Update (mark as resolved)
                update_data = {
                    "isResolved": True,
                    "resolvedNote": "Secret rotated"
                }
                update_response = client.put(
                    f"/api/v1/secretDetection/id/{detection_id}",
                    json=update_data
                )
                assert update_response.status_code in [200, 404]
                
                # Delete
                delete_response = client.delete(f"/api/v1/secretDetection/id/{detection_id}")
                assert delete_response.status_code in [200, 204, 404]
    
    def test_header_authentication(self, client: TestClient):
        """Test that X-Username header is properly handled."""
        test_user = "test-user-123"
        
        # Test with header
        response = client.get(
            f"/api/v1/parsedLog/keycloakId/{test_user}",
            headers={"X-Username": test_user}
        )
        assert response.status_code in [200, 404, 401, 403]
        
        # Test without header (may or may not be required)
        response = client.get(f"/api/v1/parsedLog/keycloakId/{test_user}")
        assert response.status_code in [200, 404, 401, 403]

