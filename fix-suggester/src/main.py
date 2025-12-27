from fastapi import FastAPI, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import requests

from .core.config import settings
from .services.fix_generator import FixGenerator


app = FastAPI(title="FixSuggester API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize fix generator
fix_generator = FixGenerator()


class FixResponse(BaseModel):
    originalCode: str
    fixedCode: str
    diff: str
    explanation: str
    remediation: str
    ruleName: Optional[str] = None


def get_vulnerability_from_detector(vuln_id: int) -> dict:
    """
    Fetch vulnerability details from VulnDetector.
    Since VulnDetector doesn't have a direct /vulnerabilities/{id} endpoint,
    we'll need to work with what's available or enhance the API.
    """
    try:
        # Option 1: Try to get all vulnerabilities and filter (not efficient)
        # Option 2: Use a workaround by calling the database directly
        # Option 3: For now, we'll accept vulnerability data in the request body
        
        # For this implementation, we'll create a helper that tries to get
        # vulnerability data. In production, you'd want to add:
        # GET /vulnerabilities/{vuln_id} to VulnDetector API
        
        # Return None to indicate we need the data passed in
        return None
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch vulnerability from VulnDetector: {str(e)}"
        )


@app.post("/fix/{vuln_id}", response_model=FixResponse)
async def generate_fix(
    vuln_id: int = Path(..., description="Vulnerability ID"),
    vulnerability_data: Optional[dict] = None
):
    """
    Generate automated fix for a detected vulnerability.
    
    Note: Since VulnDetector doesn't expose /vulnerabilities/{id} endpoint,
    you can optionally pass vulnerability_data in the request body.
    Otherwise, the service will attempt to construct a fix from available data.
    """
    try:
        # Try to get vulnerability data
        vuln_data = None
        
        if vulnerability_data:
            vuln_data = vulnerability_data
        else:
            # Try to fetch from VulnDetector API
            # This is a workaround - ideally VulnDetector should have this endpoint
            try:
                # Attempt to get vulnerability (this will fail gracefully)
                vuln_data = fix_generator.get_vulnerability(vuln_id)
            except (ValueError, NotImplementedError):
                # Create a minimal structure for fix generation
                vuln_data = {
                    "id": vuln_id,
                    "ruleName": "UNKNOWN",
                    "matchedContent": "",
                    "context": "",
                    "remediation": "Please review the vulnerability and apply appropriate fix.",
                    "lineNumber": 0
                }
        
        # Generate fix
        fix_result = fix_generator.generate_fix(vuln_id, vuln_data)
        
        return FixResponse(**fix_result)
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating fix: {str(e)}"
        )


@app.post("/fix", response_model=FixResponse)
async def generate_fix_from_data(vulnerability_data: dict):
    """
    Generate fix from vulnerability data provided in request body.
    This endpoint accepts the full vulnerability object.
    """
    try:
        vuln_id = vulnerability_data.get("id", 0)
        fix_result = fix_generator.generate_fix(vuln_id, vulnerability_data)
        return FixResponse(**fix_result)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating fix: {str(e)}"
        )


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "fix-suggester"}


@app.get("/")
async def root():
    """Root endpoint with service information."""
    return {
        "service": "FixSuggester",
        "version": "1.0.0",
        "description": "Automated fix generator for security vulnerabilities",
        "endpoints": {
            "POST /fix/{vuln_id}": "Generate fix for vulnerability by ID",
            "POST /fix": "Generate fix from vulnerability data",
            "GET /health": "Health check"
        }
    }

