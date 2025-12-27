from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class ScanRequest(BaseModel):
    logId: str
    projectId: str
    logContent: str


class VulnerabilityDTO(BaseModel):
    id: int
    ruleName: str
    severity: str
    lineNumber: int
    matchedContent: str
    context: Optional[str] = None
    remediation: str

    class Config:
        from_attributes = True


class ScanResponse(BaseModel):
    scanId: int
    logId: str
    score: float
    riskLevel: str
    totalVulnerabilities: int
    criticalCount: int
    highCount: int
    mediumCount: int
    lowCount: int
    vulnerabilities: List[VulnerabilityDTO]
    scanDate: datetime

    class Config:
        from_attributes = True

