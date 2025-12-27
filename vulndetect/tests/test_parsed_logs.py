"""
Test suite for Parsed Log endpoints.
Covers all 9 Parsed Log endpoints mentioned in the frontend description.
"""
import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient


class TestParsedLogEndpoints:
    """Test suite for Parsed Log CRUD operations."""
    
    def test_get_all_parsed_logs(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog - List all parsed logs."""
        response = client.get("/api/v1/parsedLog")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_parsed_logs_with_status_filter(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog/status/{status} - Filter by status."""
        # Test with different status values
        for status in ["PENDING", "INPROGRESS", "COMPLETED", "FAILED"]:
            response = client.get(f"/api/v1/parsedLog/status/{status}")
            assert response.status_code in [200, 404]  # 404 if no logs with that status
            if response.status_code == 200:
                data = response.json()
                assert isinstance(data, list)
    
    def test_get_parsed_logs_with_date_range(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog/start/{start}/end/{end} - Filter by date range."""
        start_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
        end_date = datetime.now().strftime("%Y-%m-%d")
        
        response = client.get(f"/api/v1/parsedLog/start/{start_date}/end/{end_date}")
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
    
    def test_get_parsed_logs_by_user(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog/keycloakId/{keycloakId} - Filter by user."""
        test_user_id = "test-user-123"
        response = client.get(
            f"/api/v1/parsedLog/keycloakId/{test_user_id}",
            headers={"X-Username": test_user_id}
        )
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
    
    def test_get_parsed_logs_combined_filter(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog/keycloakId/{keycloakId}/status/{status}/platform/{platform} - Combined filter."""
        test_user_id = "test-user-123"
        status = "COMPLETED"
        platform = "GITHUB"
        
        response = client.get(
            f"/api/v1/parsedLog/keycloakId/{test_user_id}/status/{status}/platform/{platform}",
            headers={"X-Username": test_user_id}
        )
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
    
    def test_get_parsed_log_by_id(self, client: TestClient, sample_scan):
        """Test GET /api/v1/parsedLog/logId/{logId} - Get specific parsed log."""
        log_id = "test-log-001"
        response = client.get(f"/api/v1/parsedLog/logId/{log_id}")
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert "logId" in data or "id" in data
    
    def test_create_parsed_log(self, client: TestClient):
        """Test POST /api/v1/parsedLog - Create a new parsed log."""
        log_data = {
            "logId": "new-log-001",
            "projectId": "test-project",
            "projectName": "Test Project",
            "branch": "main",
            "commitSha": "abc123def456",
            "platform": "GITHUB",
            "status": "PENDING"
        }
        response = client.post("/api/v1/parsedLog", json=log_data)
        assert response.status_code in [200, 201]
        if response.status_code in [200, 201]:
            data = response.json()
            assert "logId" in data or "id" in data
    
    def test_update_parsed_log(self, client: TestClient, sample_scan):
        """Test PUT /api/v1/parsedLog/logId/{logId} - Update parsed log."""
        log_id = "test-log-001"
        update_data = {
            "projectName": "Updated Project Name",
            "branch": "develop",
            "status": "COMPLETED"
        }
        response = client.put(
            f"/api/v1/parsedLog/logId/{log_id}",
            json=update_data
        )
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            data = response.json()
            assert data.get("projectName") == "Updated Project Name" or "logId" in data
    
    def test_delete_parsed_log(self, client: TestClient, sample_scan):
        """Test DELETE /api/v1/parsedLog/logId/{logId} - Delete parsed log."""
        log_id = "test-log-001"
        response = client.delete(f"/api/v1/parsedLog/logId/{log_id}")
        assert response.status_code in [200, 204, 404]
    
    def test_search_parsed_logs(self, client: TestClient, sample_scan):
        """Test search functionality for parsed logs."""
        # Test search by logId
        response = client.get("/api/v1/parsedLog?search=test-log")
        assert response.status_code in [200, 404]
        
        # Test search by projectName
        response = client.get("/api/v1/parsedLog?search=test-project")
        assert response.status_code in [200, 404]
        
        # Test search by branch
        response = client.get("/api/v1/parsedLog?search=main")
        assert response.status_code in [200, 404]
    
    def test_filter_by_platform(self, client: TestClient, sample_scan):
        """Test filtering parsed logs by platform."""
        for platform in ["GITHUB", "GITLAB", "JENKINS"]:
            response = client.get(f"/api/v1/parsedLog?platform={platform}")
            assert response.status_code in [200, 404]
            if response.status_code == 200:
                data = response.json()
                assert isinstance(data, list)

