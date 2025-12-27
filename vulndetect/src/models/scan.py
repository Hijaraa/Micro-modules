from sqlalchemy import Column, Integer, String, Float, DateTime, Enum as SQLEnum, Index
from sqlalchemy.sql import func
from ..core.database import Base
import enum


class RiskLevelEnum(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class Scan(Base):
    __tablename__ = "scans"
    __table_args__ = (
        Index('idx_log_id', 'log_id'),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    log_id = Column(String(100), nullable=False, index=True)
    project_id = Column(String(100), nullable=False)
    score = Column(Float, nullable=False)
    risk_level = Column(SQLEnum(RiskLevelEnum), nullable=False)
    total_vulns = Column(Integer, default=0, nullable=False)
    critical_count = Column(Integer, default=0, nullable=False)
    high_count = Column(Integer, default=0, nullable=False)
    medium_count = Column(Integer, default=0, nullable=False)
    low_count = Column(Integer, default=0, nullable=False)
    scan_date = Column(DateTime, default=func.now(), nullable=False)
    duration_ms = Column(Integer, nullable=True)

