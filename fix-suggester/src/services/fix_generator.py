import os
import re
import requests
from typing import Dict, Optional
from jinja2 import Environment, FileSystemLoader, select_autoescape
from ..core.config import settings


class FixGenerator:
    def __init__(self, vuln_detector_url: str = None, templates_dir: str = None):
        self.vuln_detector_url = vuln_detector_url or settings.VULN_DETECTOR_URL
        
        # Set up templates directory
        if templates_dir is None:
            # Get the directory where this file is located
            current_dir = os.path.dirname(os.path.abspath(__file__))
            # Go up to src, then into templates
            templates_dir = os.path.join(os.path.dirname(current_dir), "templates", "fixes")
        
        self.templates_dir = templates_dir
        
        # Initialize Jinja2 environment
        self.env = Environment(
            loader=FileSystemLoader(templates_dir),
            autoescape=select_autoescape(['html', 'xml'])
        )
        
        # Template mapping: rule name -> template file
        self.template_map = {
            "AWS_ACCESS_KEY": "aws_access_key.j2",
            "GITHUB_TOKEN": "github_token.j2",
            "UNPINNED_ACTION": "unpinned_action.j2",
            "WRITE_ALL_PERMISSIONS": "write_all_permissions.j2",
            "CURL_PIPE_BASH": "curl_pipe_bash.j2"
        }

    def get_vulnerability(self, vuln_id: int) -> Dict:
        """Fetch vulnerability details from VulnDetector API."""
        try:
            # First, we need to get all vulnerabilities and find the one with matching ID
            # Since VulnDetector doesn't have a direct /vulnerabilities/{id} endpoint,
            # we'll need to get vulnerabilities by log_id or use a different approach
            
            # For now, let's call the vulnerabilities endpoint and filter
            # In a real scenario, you might want to add a direct endpoint to VulnDetector
            response = requests.get(
                f"{self.vuln_detector_url}/vulnerabilities",
                params={"vuln_id": vuln_id},
                timeout=10
            )
            
            if response.status_code == 404:
                # Try alternative: get all vulnerabilities and search
                # This is a workaround - ideally VulnDetector should have /vulnerabilities/{id}
                raise ValueError(f"Vulnerability {vuln_id} not found")
            
            response.raise_for_status()
            return response.json()
            
        except requests.exceptions.RequestException as e:
            raise ValueError(f"Failed to fetch vulnerability from VulnDetector: {str(e)}")

    def get_vulnerability_by_id(self, vuln_id: int) -> Optional[Dict]:
        """Get vulnerability by ID - workaround method."""
        # Since VulnDetector API doesn't have direct /vulnerabilities/{id},
        # we'll need to query the database or use a different approach
        # For now, we'll create a mock structure based on common patterns
        # In production, you'd want to add a proper endpoint to VulnDetector
        
        # This is a placeholder - in real implementation, you'd call VulnDetector's database
        # or add a new endpoint: GET /vulnerabilities/{vuln_id}
        raise NotImplementedError(
            "Direct vulnerability lookup by ID requires VulnDetector API enhancement. "
            "Please use log_id to fetch vulnerabilities."
        )

    def generate_fix(self, vuln_id: int, vulnerability_data: Optional[Dict] = None) -> Dict:
        """
        Generate fix for a vulnerability.
        
        Args:
            vuln_id: Vulnerability ID
            vulnerability_data: Optional vulnerability data dict. If not provided,
                              will attempt to fetch from API.
        
        Returns:
            Dict with originalCode, fixedCode, diff, explanation, remediation
        """
        # Get vulnerability details
        if vulnerability_data is None:
            # Try to get from API (this would need VulnDetector enhancement)
            try:
                vulnerability_data = self.get_vulnerability(vuln_id)
            except (ValueError, NotImplementedError):
                # Fallback: create a generic fix structure
                vulnerability_data = {
                    "id": vuln_id,
                    "ruleName": "UNKNOWN",
                    "matchedContent": "",
                    "context": "",
                    "remediation": "Please review the vulnerability manually."
                }
        
        rule_name = vulnerability_data.get("ruleName", "UNKNOWN")
        matched_content = vulnerability_data.get("matchedContent", "")
        context = vulnerability_data.get("context", "")
        remediation = vulnerability_data.get("remediation", "")
        
        # Select template based on rule name
        template_file = self.template_map.get(rule_name)
        if not template_file:
            # Default template for unknown rules
            return self._generate_generic_fix(matched_content, context, remediation)
        
        try:
            template = self.env.get_template(template_file)
        except Exception as e:
            # Fallback to generic fix if template not found
            return self._generate_generic_fix(matched_content, context, remediation)
        
        # Extract original code from context or matched content
        original_code = self._extract_original_code(context, matched_content)
        
        # Define explanation mappings for each rule type
        explanation_map = {
            "AWS_ACCESS_KEY": "AWS access keys should never be hardcoded in CI/CD workflows. Use GitHub Secrets or AWS IAM roles for secure credential management.",
            "GITHUB_TOKEN": "Use the built-in GITHUB_TOKEN secret instead of personal access tokens. The GITHUB_TOKEN is automatically provided by GitHub Actions and has appropriate scopes for your workflow.",
            "UNPINNED_ACTION": "Pin GitHub Actions to full commit SHA for supply chain security. This prevents malicious updates to action repositories from affecting your workflow.",
            "WRITE_ALL_PERMISSIONS": "Grant only the minimal permissions your workflow needs. Using 'write-all' grants excessive permissions that could be exploited if your workflow is compromised.",
            "CURL_PIPE_BASH": "Never pipe untrusted scripts directly to bash. Download the script first, verify its checksum, then execute it separately. This prevents execution of malicious code if the download is intercepted or compromised."
        }
        
        # Get explanation for this rule
        explanation = explanation_map.get(rule_name, remediation)
        
        # Render template with vulnerability context
        template_context = {
            "matched_content": matched_content,
            "context": context,
            "original_code": original_code,
            "line_number": vulnerability_data.get("lineNumber", 0),
            "remediation": remediation,
            "explanation": explanation
        }
        
        fixed_code = template.render(**template_context)
        
        # Generate diff
        diff = self._generate_diff(original_code, fixed_code)
        
        return {
            "originalCode": original_code,
            "fixedCode": fixed_code,
            "diff": diff,
            "explanation": explanation,
            "remediation": remediation,
            "ruleName": rule_name
        }

    def _extract_original_code(self, context: str, matched_content: str) -> str:
        """Extract the original code line from context or matched content."""
        if context:
            # Try to find the line with the matched content
            lines = context.split('\n')
            for line in lines:
                if matched_content in line:
                    # Remove line number prefix if present (format: "5: content")
                    if ':' in line and line.split(':', 1)[0].strip().isdigit():
                        return line.split(':', 1)[1].strip()
                    return line.strip()
            # Return first non-empty line from context
            for line in lines:
                stripped = line.strip()
                if stripped and not stripped.startswith('#'):
                    if ':' in stripped and stripped.split(':', 1)[0].strip().isdigit():
                        return stripped.split(':', 1)[1].strip()
                    return stripped
        
        # Fallback to matched content
        return matched_content if matched_content else ""

    def _generate_diff(self, original: str, fixed: str) -> str:
        """Generate a simple diff between original and fixed code."""
        original_lines = original.split('\n')
        fixed_lines = fixed.split('\n')
        
        diff_lines = []
        max_len = max(len(original_lines), len(fixed_lines))
        
        for i in range(max_len):
            orig_line = original_lines[i] if i < len(original_lines) else ""
            fixed_line = fixed_lines[i] if i < len(fixed_lines) else ""
            
            if orig_line != fixed_line:
                if orig_line:
                    diff_lines.append(f"- {orig_line}")
                if fixed_line:
                    diff_lines.append(f"+ {fixed_line}")
            else:
                diff_lines.append(f"  {orig_line}")
        
        return '\n'.join(diff_lines)

    def _generate_generic_fix(self, matched_content: str, context: str, remediation: str) -> Dict:
        """Generate a generic fix when no specific template is available."""
        original_code = self._extract_original_code(context, matched_content)
        
        return {
            "originalCode": original_code,
            "fixedCode": f"# TODO: Apply fix based on remediation\n# {remediation}\n{original_code}",
            "diff": f"- {original_code}\n+ # TODO: Apply fix based on remediation",
            "explanation": remediation,
            "remediation": remediation,
            "ruleName": "UNKNOWN"
        }

