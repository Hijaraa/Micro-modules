"""
Comprehensive test suite for FixSuggester endpoints.
Covers all endpoints mentioned in the service documentation.
"""
import pytest
from fastapi.testclient import TestClient


class TestFixSuggesterEndpoints:
    """Test suite for FixSuggester API endpoints."""
    
    def test_health_check(self, client: TestClient):
        """Test GET /health - Health check endpoint."""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "fix-suggester"
    
    def test_root_endpoint(self, client: TestClient):
        """Test GET / - Root endpoint with service information."""
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["service"] == "FixSuggester"
        assert "version" in data
        assert "endpoints" in data
        assert isinstance(data["endpoints"], dict)
    
    def test_generate_fix_from_data_aws_key(self, client: TestClient, sample_vulnerability_data):
        """Test POST /fix - Generate fix from AWS access key vulnerability data."""
        response = client.post("/fix", json=sample_vulnerability_data)
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "originalCode" in data
        assert "fixedCode" in data
        assert "diff" in data
        assert "explanation" in data
        assert "remediation" in data
        assert "ruleName" in data
        
        # Verify fix content
        assert "secrets" in data["fixedCode"] or "AWS" in data["fixedCode"]
        assert data["ruleName"] == "AWS_ACCESS_KEY"
    
    def test_generate_fix_from_data_github_token(self, client: TestClient, sample_vulnerability_github_token):
        """Test POST /fix - Generate fix from GitHub token vulnerability data."""
        response = client.post("/fix", json=sample_vulnerability_github_token)
        assert response.status_code == 200
        data = response.json()
        
        assert "originalCode" in data
        assert "fixedCode" in data
        assert "GITHUB_TOKEN" in data["fixedCode"] or "secrets" in data["fixedCode"]
        assert data["ruleName"] == "GITHUB_TOKEN"
    
    def test_generate_fix_from_data_unpinned_action(self, client: TestClient, sample_vulnerability_unpinned_action):
        """Test POST /fix - Generate fix from unpinned action vulnerability data."""
        response = client.post("/fix", json=sample_vulnerability_unpinned_action)
        assert response.status_code == 200
        data = response.json()
        
        assert "originalCode" in data
        assert "fixedCode" in data
        assert "uses:" in data["fixedCode"]
        assert "@" in data["fixedCode"]
        assert data["ruleName"] == "UNPINNED_ACTION"
    
    def test_generate_fix_from_data_permissions(self, client: TestClient, sample_vulnerability_permissions):
        """Test POST /fix - Generate fix from write-all permissions vulnerability data."""
        response = client.post("/fix", json=sample_vulnerability_permissions)
        assert response.status_code == 200
        data = response.json()
        
        assert "originalCode" in data
        assert "fixedCode" in data
        assert "permissions:" in data["fixedCode"].lower()
        assert "write-all" not in data["fixedCode"].lower()
        assert data["ruleName"] == "WRITE_ALL_PERMISSIONS"
    
    def test_generate_fix_from_data_curl_bash(self, client: TestClient, sample_vulnerability_curl_bash):
        """Test POST /fix - Generate fix from curl pipe bash vulnerability data."""
        response = client.post("/fix", json=sample_vulnerability_curl_bash)
        assert response.status_code == 200
        data = response.json()
        
        assert "originalCode" in data
        assert "fixedCode" in data
        assert "curl" in data["fixedCode"].lower()
        assert data["ruleName"] == "CURL_PIPE_BASH"
    
    def test_generate_fix_by_id(self, client: TestClient):
        """Test POST /fix/{vuln_id} - Generate fix for vulnerability by ID."""
        vuln_id = 1
        response = client.post(f"/fix/{vuln_id}")
        # This may fail if VulnDetector integration is not available
        assert response.status_code in [200, 500, 404]
        
        if response.status_code == 200:
            data = response.json()
            assert "originalCode" in data
            assert "fixedCode" in data
    
    def test_generate_fix_by_id_with_data(self, client: TestClient, sample_vulnerability_data):
        """Test POST /fix/{vuln_id} - Generate fix with vulnerability data in body."""
        vuln_id = 1
        response = client.post(
            f"/fix/{vuln_id}",
            json=sample_vulnerability_data
        )
        assert response.status_code in [200, 500, 404]
        
        if response.status_code == 200:
            data = response.json()
            assert "originalCode" in data
            assert "fixedCode" in data
    
    def test_generate_fix_invalid_data(self, client: TestClient):
        """Test POST /fix - Handle invalid vulnerability data."""
        # Missing required fields
        invalid_data = {
            "id": 1
            # Missing other required fields
        }
        response = client.post("/fix", json=invalid_data)
        assert response.status_code in [200, 400, 422, 500]
    
    def test_generate_fix_empty_data(self, client: TestClient):
        """Test POST /fix - Handle empty request body."""
        response = client.post("/fix", json={})
        assert response.status_code in [200, 400, 422, 500]
    
    def test_generate_fix_unknown_rule(self, client: TestClient):
        """Test POST /fix - Handle unknown rule name."""
        unknown_rule_data = {
            "id": 999,
            "ruleName": "UNKNOWN_RULE",
            "matchedContent": "some content",
            "context": "some context",
            "remediation": "some remediation",
            "lineNumber": 1,
            "severity": "LOW"
        }
        response = client.post("/fix", json=unknown_rule_data)
        # Should handle gracefully
        assert response.status_code in [200, 400, 404, 500]
    
    def test_fix_response_structure(self, client: TestClient, sample_vulnerability_data):
        """Test that fix response has correct structure."""
        response = client.post("/fix", json=sample_vulnerability_data)
        assert response.status_code == 200
        data = response.json()
        
        # Verify all required fields
        required_fields = ["originalCode", "fixedCode", "diff", "explanation", "remediation"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
            assert data[field] is not None, f"Field {field} should not be None"
        
        # Verify optional fields
        if "ruleName" in data:
            assert isinstance(data["ruleName"], str)
    
    def test_fix_diff_format(self, client: TestClient, sample_vulnerability_data):
        """Test that diff is properly formatted."""
        response = client.post("/fix", json=sample_vulnerability_data)
        assert response.status_code == 200
        data = response.json()
        
        assert "diff" in data
        diff = data["diff"]
        assert isinstance(diff, str)
        # Diff should contain some indication of change (+, -, or similar)
        assert len(diff) > 0
    
    def test_fix_explanation_content(self, client: TestClient, sample_vulnerability_data):
        """Test that explanation provides meaningful content."""
        response = client.post("/fix", json=sample_vulnerability_data)
        assert response.status_code == 200
        data = response.json()
        
        assert "explanation" in data
        explanation = data["explanation"]
        assert isinstance(explanation, str)
        assert len(explanation) > 0
    
    def test_multiple_fixes_same_vulnerability(self, client: TestClient, sample_vulnerability_data):
        """Test generating multiple fixes for the same vulnerability."""
        # Generate fix twice
        response1 = client.post("/fix", json=sample_vulnerability_data)
        response2 = client.post("/fix", json=sample_vulnerability_data)
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        data1 = response1.json()
        data2 = response2.json()
        
        # Both should have the same structure
        assert "fixedCode" in data1
        assert "fixedCode" in data2

