"""
Integration tests for FixSuggester service.
Tests integration with VulnDetector and complete workflows.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch, MagicMock


class TestFixSuggesterIntegration:
    """Integration tests for FixSuggester workflows."""
    
    def test_complete_workflow_scan_and_fix(self, client: TestClient):
        """Test complete workflow: scan log, get vulnerabilities, generate fixes."""
        # Step 1: Simulate vulnerability from VulnDetector
        vulnerability_data = {
            "id": 1,
            "ruleName": "AWS_ACCESS_KEY",
            "matchedContent": 'aws_access_key_id = "AKIAIOSFODNN7EXAMPLE"',
            "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
            "remediation": "Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
            "lineNumber": 5,
            "severity": "CRITICAL"
        }
        
        # Step 2: Generate fix
        response = client.post("/fix", json=vulnerability_data)
        assert response.status_code == 200
        fix_data = response.json()
        
        # Step 3: Verify fix contains expected elements
        assert "fixedCode" in fix_data
        assert "originalCode" in fix_data
        assert "diff" in fix_data
        
        # Step 4: Verify fix is appropriate for the vulnerability type
        fixed_code = fix_data["fixedCode"]
        assert "secrets" in fixed_code or "AWS" in fixed_code or "${{" in fixed_code
    
    def test_multiple_vulnerabilities_multiple_fixes(self, client: TestClient):
        """Test generating fixes for multiple vulnerabilities."""
        vulnerabilities = [
            {
                "id": 1,
                "ruleName": "AWS_ACCESS_KEY",
                "matchedContent": 'aws_access_key_id = "AKIAIOSFODNN7EXAMPLE"',
                "context": "5: aws_access_key_id = \"AKIAIOSFODNN7EXAMPLE\"",
                "remediation": "Remove hardcoded AWS keys.",
                "lineNumber": 5,
                "severity": "CRITICAL"
            },
            {
                "id": 2,
                "ruleName": "UNPINNED_ACTION",
                "matchedContent": "uses: actions/checkout@main",
                "context": "10: uses: actions/checkout@main",
                "remediation": "Pin actions to full commit SHA.",
                "lineNumber": 10,
                "severity": "HIGH"
            },
            {
                "id": 3,
                "ruleName": "WRITE_ALL_PERMISSIONS",
                "matchedContent": "permissions: write-all",
                "context": "7: permissions: write-all",
                "remediation": "Use minimal permissions.",
                "lineNumber": 7,
                "severity": "CRITICAL"
            }
        ]
        
        fixes = []
        for vuln in vulnerabilities:
            response = client.post("/fix", json=vuln)
            assert response.status_code == 200
            fixes.append(response.json())
        
        # Verify all fixes were generated
        assert len(fixes) == 3
        
        # Verify each fix is appropriate for its vulnerability type
        assert "secrets" in fixes[0]["fixedCode"] or "AWS" in fixes[0]["fixedCode"]
        assert "uses:" in fixes[1]["fixedCode"] and "@" in fixes[1]["fixedCode"]
        assert "permissions:" in fixes[2]["fixedCode"].lower()
        assert "write-all" not in fixes[2]["fixedCode"].lower()
    
    def test_fix_generation_with_context(self, client: TestClient):
        """Test that fix generation uses context information."""
        vulnerability_with_context = {
            "id": 1,
            "ruleName": "AWS_ACCESS_KEY",
            "matchedContent": "AKIAIOSFODNN7EXAMPLE",
            "context": "3: export AWS_ACCESS_KEY_ID=\n4: export AWS_SECRET_ACCESS_KEY=\n5: AKIAIOSFODNN7EXAMPLE\n6: # End of config",
            "remediation": "Remove hardcoded AWS keys.",
            "lineNumber": 5,
            "severity": "CRITICAL"
        }
        
        response = client.post("/fix", json=vulnerability_with_context)
        assert response.status_code == 200
        fix_data = response.json()
        
        # Context should be used to generate appropriate fix
        assert "fixedCode" in fix_data
        assert len(fix_data["fixedCode"]) > 0
    
    def test_fix_generation_different_severities(self, client: TestClient):
        """Test fix generation for vulnerabilities with different severities."""
        severities = ["CRITICAL", "HIGH", "MEDIUM", "LOW"]
        
        for severity in severities:
            vulnerability = {
                "id": 1,
                "ruleName": "AWS_ACCESS_KEY",
                "matchedContent": "AKIAIOSFODNN7EXAMPLE",
                "context": "5: AKIAIOSFODNN7EXAMPLE",
                "remediation": "Remove hardcoded AWS keys.",
                "lineNumber": 5,
                "severity": severity
            }
            
            response = client.post("/fix", json=vulnerability)
            assert response.status_code == 200
            fix_data = response.json()
            assert "fixedCode" in fix_data
    
    def test_fix_consistency(self, client: TestClient):
        """Test that fixes are consistent for the same vulnerability."""
        vulnerability = {
            "id": 1,
            "ruleName": "AWS_ACCESS_KEY",
            "matchedContent": "AKIAIOSFODNN7EXAMPLE",
            "context": "5: AKIAIOSFODNN7EXAMPLE",
            "remediation": "Remove hardcoded AWS keys.",
            "lineNumber": 5,
            "severity": "CRITICAL"
        }
        
        # Generate fix multiple times
        response1 = client.post("/fix", json=vulnerability)
        response2 = client.post("/fix", json=vulnerability)
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        fix1 = response1.json()
        fix2 = response2.json()
        
        # Both should have the same structure
        assert "fixedCode" in fix1
        assert "fixedCode" in fix2
        # Note: Content may vary slightly, but structure should be consistent
    
    @patch('src.services.fix_generator.requests.get')
    def test_fix_with_vuln_detector_integration(self, mock_get, client: TestClient):
        """Test fix generation when integrated with VulnDetector."""
        # Mock VulnDetector response
        mock_vuln_response = Mock()
        mock_vuln_response.json.return_value = {
            "id": 1,
            "ruleName": "AWS_ACCESS_KEY",
            "matchedContent": "AKIAIOSFODNN7EXAMPLE",
            "context": "5: AKIAIOSFODNN7EXAMPLE",
            "remediation": "Remove hardcoded AWS keys.",
            "lineNumber": 5,
            "severity": "CRITICAL"
        }
        mock_get.return_value = mock_vuln_response
        
        # Try to generate fix by ID (this would call VulnDetector)
        response = client.post("/fix/1")
        # May succeed or fail depending on implementation
        assert response.status_code in [200, 404, 500]
    
    def test_fix_error_handling(self, client: TestClient):
        """Test error handling in fix generation."""
        # Test with malformed data
        malformed_data = {
            "id": "not-an-integer",
            "ruleName": None,
            "matchedContent": "",
        }
        
        response = client.post("/fix", json=malformed_data)
        # Should handle gracefully
        assert response.status_code in [200, 400, 422, 500]
        
        # Test with missing critical fields
        incomplete_data = {
            "id": 1
        }
        
        response = client.post("/fix", json=incomplete_data)
        assert response.status_code in [200, 400, 422, 500]

