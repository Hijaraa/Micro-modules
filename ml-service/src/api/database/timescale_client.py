"""
TimescaleDB Client for storing time-series data
"""
import asyncpg
from typing import List, Dict, Any, Optional
from loguru import logger
import os
from datetime import datetime, timedelta

class TimescaleClient:
    """Client for TimescaleDB operations"""
    
    def __init__(self):
        self.pool = None
        self.host = os.getenv("POSTGRES_HOST", "localhost")
        self.port = int(os.getenv("POSTGRES_PORT", "5432"))
        self.database = os.getenv("POSTGRES_DB", "safeops_anomalies")
        self.user = os.getenv("POSTGRES_USER", "postgres")
        self.password = os.getenv("POSTGRES_PASSWORD", "1234")
    
    async def initialize(self):
        """Initialize database connection pool"""
        try:
            self.pool = await asyncpg.create_pool(
                host=self.host,
                port=self.port,
                database=self.database,
                user=self.user,
                password=self.password,
                min_size=2,
                max_size=10
            )
            
            # Create tables and hypertable
            await self._create_schema()
            logger.info("TimescaleDB connection pool created")
        except Exception as e:
            logger.error(f"Error initializing TimescaleDB: {e}")
            raise
    
    async def _create_schema(self):
        """Create TimescaleDB schema and hypertable"""
        async with self.pool.acquire() as conn:
            # Enable TimescaleDB extension
            try:
                await conn.execute("CREATE EXTENSION IF NOT EXISTS timescaledb;")
            except Exception as e:
                logger.warning(f"TimescaleDB extension: {e}")
            
            # Create pipeline_metrics table
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS pipeline_metrics (
                    time TIMESTAMPTZ NOT NULL,
                    log_id VARCHAR(255),
                    project_id VARCHAR(255),
                    pipeline_id VARCHAR(255),
                    duration_seconds REAL,
                    error_count INTEGER,
                    warning_count INTEGER,
                    download_size_bytes BIGINT,
                    network_calls_count INTEGER,
                    step_count INTEGER,
                    cpu_usage_percent REAL,
                    memory_usage_bytes BIGINT,
                    status VARCHAR(50),
                    platform VARCHAR(50)
                );
            """)
            
            # Create hypertable if it doesn't exist
            try:
                await conn.execute("""
                    SELECT create_hypertable('pipeline_metrics', 'time', 
                        if_not_exists => TRUE);
                """)
            except Exception as e:
                # Hypertable might already exist or extension not available
                logger.debug(f"Hypertable creation: {e}")
            
            # Create indexes
            await conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_project_time 
                ON pipeline_metrics (project_id, time DESC);
            """)
            
            await conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_log_id 
                ON pipeline_metrics (log_id);
            """)
            
            # Create anomaly_detections table
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS anomaly_detections (
                    id SERIAL PRIMARY KEY,
                    time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    log_id VARCHAR(255) NOT NULL,
                    project_id VARCHAR(255) NOT NULL,
                    pipeline_id VARCHAR(255),
                    is_anomaly BOOLEAN NOT NULL,
                    anomaly_score REAL NOT NULL,
                    isolation_forest_score REAL,
                    autoencoder_score REAL,
                    confidence REAL,
                    detected_features TEXT[],
                    model_used VARCHAR(100),
                    recommendations TEXT[]
                );
            """)
            
            # Create hypertable for anomaly_detections
            try:
                await conn.execute("""
                    SELECT create_hypertable('anomaly_detections', 'time', 
                        if_not_exists => TRUE);
                """)
            except Exception as e:
                # Hypertable might already exist or extension not available
                logger.debug(f"Hypertable creation: {e}")
            
            logger.info("TimescaleDB schema created")
    
    async def store_pipeline_metrics(self, log_id: str, project_id: str, 
                                    features: Dict[str, Any]):
        """Store pipeline metrics in TimescaleDB"""
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO pipeline_metrics (
                    time, log_id, project_id, pipeline_id,
                    duration_seconds, error_count, warning_count,
                    download_size_bytes, network_calls_count, step_count,
                    cpu_usage_percent, memory_usage_bytes, status, platform
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            """,
                datetime.now(),
                log_id,
                project_id,
                features.get('pipeline_id'),
                features.get('duration_seconds'),
                features.get('error_count'),
                features.get('warning_count'),
                features.get('download_size_bytes'),
                features.get('network_calls_count'),
                features.get('step_count'),
                features.get('cpu_usage_percent'),
                features.get('memory_usage_bytes'),
                features.get('status', 'UNKNOWN'),
                features.get('platform', 'UNKNOWN')
            )
    
    async def get_historical_features(self, project_id: str, 
                                     days: int = 30) -> List[Dict[str, Any]]:
        """Get historical features for a project"""
        async with self.pool.acquire() as conn:
            rows = await conn.fetch(f"""
                SELECT 
                    duration_seconds, error_count, warning_count,
                    download_size_bytes, network_calls_count, step_count,
                    cpu_usage_percent, memory_usage_bytes
                FROM pipeline_metrics
                WHERE project_id = $1
                  AND time >= NOW() - INTERVAL '{days} days'
                ORDER BY time DESC
                LIMIT 10000
            """, project_id)
            
            return [
                {
                    'duration_seconds': float(row['duration_seconds'] or 0),
                    'error_count': int(row['error_count'] or 0),
                    'warning_count': int(row['warning_count'] or 0),
                    'download_size_bytes': float(row['download_size_bytes'] or 0),
                    'network_calls_count': int(row['network_calls_count'] or 0),
                    'step_count': int(row['step_count'] or 0),
                    'cpu_usage_percent': float(row['cpu_usage_percent'] or 0),
                    'memory_usage_bytes': float(row['memory_usage_bytes'] or 0)
                }
                for row in rows
            ]
    
    async def store_detection_result(self, log_id: str, project_id: str,
                                    result: Dict[str, Any]):
        """Store anomaly detection result"""
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO anomaly_detections (
                    log_id, project_id, pipeline_id,
                    is_anomaly, anomaly_score,
                    isolation_forest_score, autoencoder_score,
                    confidence, detected_features, model_used, recommendations
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            """,
                log_id,
                project_id,
                result.get('pipeline_id'),
                result.get('is_anomaly'),
                result.get('anomaly_score'),
                result.get('isolation_forest_score'),
                result.get('autoencoder_score'),
                result.get('confidence'),
                result.get('detected_features', []),
                result.get('model_used'),
                result.get('recommendations', [])
            )
    
    async def close(self):
        """Close database connection pool"""
        if self.pool:
            await self.pool.close()
            logger.info("TimescaleDB connection pool closed")

