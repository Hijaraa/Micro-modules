"""
Database initialization script for VulnDetector.
Creates all tables and seeds initial security rules.
"""
import sys
import os

# Add parent directory to path to import modules
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.core.database import Base, engine, SessionLocal
from src.models.rule import Rule, SeverityEnum


def init_database():
    """Initialize database with tables and seed data."""
    print("Dropping existing tables...")
    Base.metadata.drop_all(bind=engine)

    print("Creating tables...")
    Base.metadata.create_all(bind=engine)

    print("Seeding security rules...")
    db = SessionLocal()

    try:
        # Rule 1: AWS_ACCESS_KEY
        rule1 = Rule(
            name="AWS_ACCESS_KEY",
            description="Detects hardcoded AWS access keys in CI/CD workflows",
            severity=SeverityEnum.CRITICAL,
            category="SECRETS",
            pattern=r"(AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}",
            owasp_mapping="CICD-SEC-1",
            slsa_level=2,
            remediation="Remove hardcoded AWS keys. Use GitHub Secrets or AWS IAM roles.",
            enabled=True
        )
        db.add(rule1)

        # Rule 2: GITHUB_TOKEN
        rule2 = Rule(
            name="GITHUB_TOKEN",
            description="Detects exposed GitHub Personal Access Tokens",
            severity=SeverityEnum.CRITICAL,
            category="SECRETS",
            pattern=r"gh[pousr]_[A-Za-z0-9]{36,}",
            owasp_mapping="CICD-SEC-1",
            slsa_level=2,
            remediation="Never commit GitHub tokens. Use ${{ secrets.GITHUB_TOKEN }} instead.",
            enabled=True
        )
        db.add(rule2)

        # Rule 3: UNPINNED_ACTION
        rule3 = Rule(
            name="UNPINNED_ACTION",
            description="GitHub Actions not pinned to commit SHA",
            severity=SeverityEnum.HIGH,
            category="ACTIONS",
            pattern=r"uses:\s*[^@\n]+@(main|master|latest|\d+\.\d+|\d+\.x)",
            owasp_mapping="CICD-SEC-4",
            slsa_level=3,
            remediation="Pin actions to full commit SHA: uses: actions/checkout@abc123def456...",
            enabled=True
        )
        db.add(rule3)

        # Rule 4: WRITE_ALL_PERMISSIONS
        rule4 = Rule(
            name="WRITE_ALL_PERMISSIONS",
            description="Excessive write-all permissions granted to workflow",
            severity=SeverityEnum.CRITICAL,
            category="PERMISSIONS",
            pattern=r"permissions:\s*write-all",
            owasp_mapping="CICD-SEC-2",
            slsa_level=2,
            remediation="Use minimal permissions. Specify only needed scopes.",
            enabled=True
        )
        db.add(rule4)

        # Rule 5: CURL_PIPE_BASH
        rule5 = Rule(
            name="CURL_PIPE_BASH",
            description="Dangerous curl | bash pattern detected",
            severity=SeverityEnum.CRITICAL,
            category="EXECUTION",
            pattern=r"(curl|wget)\s+[^|]+\|\s*(bash|sh)",
            owasp_mapping="CICD-SEC-3",
            slsa_level=1,
            remediation="Download scripts, verify checksums, then execute separately.",
            enabled=True
        )
        db.add(rule5)

        db.commit()
        print("✓ Successfully initialized database with 5 security rules!")

    except Exception as e:
        db.rollback()
        print(f"✗ Error initializing database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_database()

