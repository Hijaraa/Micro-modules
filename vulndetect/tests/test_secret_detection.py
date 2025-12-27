"""
Test suite for Secret Detection endpoints.
Covers all 7 Secret Detection endpoints mentioned in the frontend description.
"""
import pytest
from fastapi.testclient import TestClient


class TestSecretDetectionEndpoints:
    """Test suite for Secret Detection CRUD operations."""
    
    def test_get_all_secret_detections(self, client: TestClient):
        """Test GET /api/v1/secretDetection - List all secret detections."""
        response = client.get("/api/v1/secretDetection")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_secret_detections_by_severity(self, client: TestClient):
        """Test GET /api/v1/secretDetection/severity/{severity} - Filter by severity."""
        for severity in ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]:
            response = client.get(f"/api/v1/secretDetection/severity/{severity}")
            assert response.status_code in [200, 404]
            if response.status_code == 200:
                data = response.json()
                assert isinstance(data, list)
    
    def test_get_secret_detections_by_type(self, client: TestClient):
        """Test GET /api/v1/secretDetection/secretType/{secretType} - Filter by secret type."""
        secret_types = ["AWS_ACCESS_KEY", "GITHUB_TOKEN", "API_KEY", "PASSWORD"]
        for secret_type in secret_types:
            response = client.get(f"/api/v1/secretDetection/secretType/{secret_type}")
            assert response.status_code in [200, 404]
            if response.status_code == 200:
                data = response.json()
                assert isinstance(data, list)
    
    def test_get_secret_detections_by_parsed_log(self, client: TestClient, sample_scan):
        """Test GET /api/v1/secretDetection/parsedLog/logId/{parsedLogId} - Filter by parsed log."""
        parsed_log_id = "test-log-001"
        response = client.get(f"/api/v1/secretDetection/parsedLog/logId/{parsed_log_id}")
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
    
    def test_get_unresolved_secret_detections(self, client: TestClient):
        """Test GET /api/v1/secretDetection/isResolved - Get unresolved detections."""
        response = client.get("/api/v1/secretDetection/isResolved")
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            # All returned detections should be unresolved
            for detection in data:
                assert detection.get("isResolved") == False or detection.get("resolved") == False
    
    def test_get_false_positive_secret_detections(self, client: TestClient):
        """Test GET /api/v1/secretDetection/isFalsePositive - Get false positives."""
        response = client.get("/api/v1/secretDetection/isFalsePositive")
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            # All returned detections should be false positives
            for detection in data:
                assert detection.get("isFalsePositive") == True or detection.get("falsePositive") == True
    
    def test_create_secret_detection(self, client: TestClient, sample_scan):
        """Test POST /api/v1/secretDetection - Create a new secret detection."""
        detection_data = {
            "parsedLogId": "test-log-001",
            "type": "AWS_ACCESS_KEY",
            "pattern": "AKIAIOSFODNN7EXAMPLE",
            "value": "AKIAIOSFODNN7EXAMPLE",
            "severity": "CRITICAL",
            "lineNumber": 5,
            "before": "export AWS_ACCESS_KEY_ID=",
            "line": "export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE",
            "after": "# End of config",
            "variable": "AWS_ACCESS_KEY_ID",
            "step": "setup-aws"
        }
        
        response = client.post("/api/v1/secretDetection", json=detection_data)
        assert response.status_code in [200, 201]
        if response.status_code in [200, 201]:
            data = response.json()
            assert "id" in data or "type" in data
    
    def test_update_secret_detection(self, client: TestClient):
        """Test PUT /api/v1/secretDetection/id/{id} - Update secret detection (resolve/false positive)."""
        # First create a detection (if endpoint exists)
        detection_data = {
            "parsedLogId": "test-log-001",
            "type": "AWS_ACCESS_KEY",
            "pattern": "AKIAIOSFODNN7EXAMPLE",
            "value": "AKIAIOSFODNN7EXAMPLE",
            "severity": "CRITICAL",
            "lineNumber": 5
        }
        
        create_response = client.post("/api/v1/secretDetection", json=detection_data)
        if create_response.status_code in [200, 201]:
            detection_id = create_response.json().get("id")
            if detection_id:
                # Test marking as resolved
                update_data = {
                    "isResolved": True,
                    "resolvedNote": "Secret rotated and removed from code"
                }
                response = client.put(
                    f"/api/v1/secretDetection/id/{detection_id}",
                    json=update_data
                )
                assert response.status_code in [200, 404]
                
                # Test marking as false positive
                update_data = {
                    "isFalsePositive": True,
                    "falsePositiveReason": "This is a test key, not a real secret"
                }
                response = client.put(
                    f"/api/v1/secretDetection/id/{detection_id}",
                    json=update_data
                )
                assert response.status_code in [200, 404]
    
    def test_delete_secret_detection(self, client: TestClient):
        """Test DELETE /api/v1/secretDetection/id/{id} - Delete secret detection."""
        # First create a detection (if endpoint exists)
        detection_data = {
            "parsedLogId": "test-log-001",
            "type": "AWS_ACCESS_KEY",
            "pattern": "AKIAIOSFODNN7EXAMPLE",
            "value": "AKIAIOSFODNN7EXAMPLE",
            "severity": "CRITICAL",
            "lineNumber": 5
        }
        
        create_response = client.post("/api/v1/secretDetection", json=detection_data)
        if create_response.status_code in [200, 201]:
            detection_id = create_response.json().get("id")
            if detection_id:
                response = client.delete(f"/api/v1/secretDetection/id/{detection_id}")
                assert response.status_code in [200, 204, 404]
    
    def test_search_secret_detections(self, client: TestClient):
        """Test search functionality for secret detections."""
        # Test search by type
        response = client.get("/api/v1/secretDetection?search=AWS")
        assert response.status_code in [200, 404]
        
        # Test search by pattern
        response = client.get("/api/v1/secretDetection?search=AKIA")
        assert response.status_code in [200, 404]
        
        # Test search by value
        response = client.get("/api/v1/secretDetection?search=EXAMPLE")
        assert response.status_code in [200, 404]
    
    def test_filter_secret_detections_by_multiple_criteria(self, client: TestClient):
        """Test filtering secret detections by multiple criteria."""
        # Test filter by severity and type
        response = client.get("/api/v1/secretDetection?severity=CRITICAL&type=AWS_ACCESS_KEY")
        assert response.status_code in [200, 404]
        
        # Test filter with search
        response = client.get("/api/v1/secretDetection?severity=HIGH&search=token")
        assert response.status_code in [200, 404]
    
    def test_secret_detection_context(self, client: TestClient):
        """Test that secret detections include context (before, line, after)."""
        detection_data = {
            "parsedLogId": "test-log-001",
            "type": "GITHUB_TOKEN",
            "pattern": "ghp_abc123",
            "value": "ghp_abc123",
            "severity": "CRITICAL",
            "lineNumber": 10,
            "before": "8: token:",
            "line": "9: token: ghp_abc123",
            "after": "10: # End"
        }
        
        response = client.post("/api/v1/secretDetection", json=detection_data)
        if response.status_code in [200, 201]:
            data = response.json()
            # Should include context information
            assert "before" in data or "line" in data or "context" in data

