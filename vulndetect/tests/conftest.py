"""
Pytest configuration and fixtures for VulnDetector tests.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from src.main import app
from src.core.database import Base, get_db
from src.models.rule import Rule, SeverityEnum as RuleSeverityEnum
from src.models.vulnerability import Vulnerability, SeverityEnum as VulnSeverityEnum, StatusEnum
from src.models.scan import Scan, RiskLevelEnum


# Create in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Create a fresh database for each test."""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    """Create a test client with database override."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_rules(db_session):
    """Create sample security rules for testing."""
    rules = [
        Rule(
            name="AWS_ACCESS_KEY",
            description="Detects hardcoded AWS access keys",
            severity=RuleSeverityEnum.CRITICAL,
            category="SECRETS",
            pattern="(AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}",
            owasp_mapping="CICD-SEC-1",
            slsa_level=2,
            remediation="Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
            enabled=True
        ),
        Rule(
            name="GITHUB_TOKEN",
            description="Detects exposed GitHub tokens",
            severity=RuleSeverityEnum.CRITICAL,
            category="SECRETS",
            pattern="ghp_[a-zA-Z0-9]{36}",
            owasp_mapping="CICD-SEC-1",
            slsa_level=2,
            remediation="Never commit GitHub tokens. Use ${{ secrets.GITHUB_TOKEN }} instead.",
            enabled=True
        ),
        Rule(
            name="UNPINNED_ACTION",
            description="Detects unpinned GitHub Actions",
            severity=RuleSeverityEnum.HIGH,
            category="ACTIONS",
            pattern="uses:\\s+[^@]+@(main|master|v[0-9]+)",
            owasp_mapping="CICD-SEC-5",
            slsa_level=3,
            remediation="Pin actions to full commit SHA.",
            enabled=True
        ),
    ]
    for rule in rules:
        db_session.add(rule)
    db_session.commit()
    return rules


@pytest.fixture
def sample_scan(db_session, sample_rules):
    """Create a sample scan for testing."""
    scan = Scan(
        log_id="test-log-001",
        project_id="test-project",
        score=8.0,
        risk_level=RiskLevelEnum.MEDIUM,
        total_vulns=2,
        critical_count=1,
        high_count=1,
        medium_count=0,
        low_count=0,
        duration_ms=150
    )
    db_session.add(scan)
    db_session.commit()
    return scan


@pytest.fixture
def sample_vulnerabilities(db_session, sample_rules, sample_scan):
    """Create sample vulnerabilities for testing."""
    vulnerabilities = [
        Vulnerability(
            log_id="test-log-001",
            rule_id=sample_rules[0].id,
            severity=VulnSeverityEnum.CRITICAL,
            line_number=5,
            context="3: ...\n4: ...\n5: AKIAIOSFODNN7EXAMPLE\n6: ...",
            matched_content="AKIAIOSFODNN7EXAMPLE",
            status=StatusEnum.OPEN
        ),
        Vulnerability(
            log_id="test-log-001",
            rule_id=sample_rules[2].id,
            severity=VulnSeverityEnum.HIGH,
            line_number=10,
            context="8: ...\n9: ...\n10: uses: actions/checkout@main\n11: ...",
            matched_content="uses: actions/checkout@main",
            status=StatusEnum.OPEN
        ),
    ]
    for vuln in vulnerabilities:
        db_session.add(vuln)
    db_session.commit()
    return vulnerabilities

