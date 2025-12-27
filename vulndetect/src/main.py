from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import time

from .core.database import get_db
from .core.config import settings
from .models.rule import Rule
from .models.vulnerability import Vulnerability
from .models.scan import Scan, RiskLevelEnum
from .schemas.scan import ScanRequest, ScanResponse, VulnerabilityDTO
from .services.rules_engine import RulesEngineService

app = FastAPI(title="VulnDetector API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/scan", response_model=ScanResponse)
async def scan_log(request: ScanRequest, db: Session = Depends(get_db)):
    """Scan CI/CD log content for security vulnerabilities."""
    try:
        start_time = time.time()

        # Initialize rules engine
        rules_engine = RulesEngineService(db)

        # Load rules
        rules = rules_engine.load_rules()
        if not rules:
            raise HTTPException(status_code=500, detail="No security rules found in database")

        # Scan log content
        vulnerabilities = rules_engine.scan_log(request.logContent, rules)

        # Set log_id for all vulnerabilities
        for vuln in vulnerabilities:
            vuln.log_id = request.logId

        # Calculate score and risk level
        score = rules_engine.calculate_score(vulnerabilities)
        risk_level = rules_engine.determine_risk_level(score)

        # Count vulnerabilities by severity
        critical_count = sum(1 for v in vulnerabilities if v.severity.value == "CRITICAL")
        high_count = sum(1 for v in vulnerabilities if v.severity.value == "HIGH")
        medium_count = sum(1 for v in vulnerabilities if v.severity.value == "MEDIUM")
        low_count = sum(1 for v in vulnerabilities if v.severity.value == "LOW")

        # Save vulnerabilities to database
        for vuln in vulnerabilities:
            db.add(vuln)
        db.flush()

        # Calculate duration
        duration_ms = int((time.time() - start_time) * 1000)

        # Create scan record
        scan = Scan(
            log_id=request.logId,
            project_id=request.projectId,
            score=score,
            risk_level=RiskLevelEnum(risk_level),
            total_vulns=len(vulnerabilities),
            critical_count=critical_count,
            high_count=high_count,
            medium_count=medium_count,
            low_count=low_count,
            duration_ms=duration_ms
        )
        db.add(scan)
        db.commit()
        db.refresh(scan)

        # Build vulnerability DTOs
        vulnerability_dtos = []
        for vuln in vulnerabilities:
            vuln_dto = VulnerabilityDTO(
                id=vuln.id,
                ruleName=vuln.rule.name,
                severity=vuln.severity.value,
                lineNumber=vuln.line_number,
                matchedContent=vuln.matched_content,
                context=vuln.context,
                remediation=vuln.rule.remediation
            )
            vulnerability_dtos.append(vuln_dto)

        # Build response
        response = ScanResponse(
            scanId=scan.id,
            logId=scan.log_id,
            score=scan.score,
            riskLevel=scan.risk_level.value,
            totalVulnerabilities=scan.total_vulns,
            criticalCount=scan.critical_count,
            highCount=scan.high_count,
            mediumCount=scan.medium_count,
            lowCount=scan.low_count,
            vulnerabilities=vulnerability_dtos,
            scanDate=scan.scan_date
        )

        return response

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error scanning log: {str(e)}")


@app.get("/rules", )
async def get_rules(db: Session = Depends(get_db)):
    """Get all security rules."""
    try:
        rules = db.query(Rule).all()
        return rules
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching rules: {str(e)}")


@app.get("/vulnerabilities/{log_id}", response_model=List[VulnerabilityDTO])
async def get_vulnerabilities(log_id: str, db: Session = Depends(get_db)):
    """Get all vulnerabilities for a specific log ID."""
    try:
        vulnerabilities = db.query(Vulnerability).filter(
            Vulnerability.log_id == log_id
        ).all()

        vulnerability_dtos = []
        for vuln in vulnerabilities:
            vuln_dto = VulnerabilityDTO(
                id=vuln.id,
                ruleName=vuln.rule.name,
                severity=vuln.severity.value,
                lineNumber=vuln.line_number,
                matchedContent=vuln.matched_content,
                context=vuln.context,
                remediation=vuln.rule.remediation
            )
            vulnerability_dtos.append(vuln_dto)

        return vulnerability_dtos
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching vulnerabilities: {str(e)}")


@app.get("/")
async def root():
    """Root endpoint with service information."""
    return {
        "service": "VulnDetector",
        "version": "1.0.0",
        "description": "Security vulnerability detection service for CI/CD logs",
        "endpoints": {
            "POST /scan": "Scan CI/CD log content for vulnerabilities",
            "GET /rules": "Get all security rules",
            "GET /vulnerabilities/{log_id}": "Get vulnerabilities for a log ID",
            "GET /health": "Health check",
            "GET /docs": "Interactive API documentation (Swagger UI)",
            "GET /redoc": "Alternative API documentation (ReDoc)"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "vuln-detector"}

