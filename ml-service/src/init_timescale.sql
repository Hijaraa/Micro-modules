-- Initialize TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Create pipeline_metrics table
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

-- Create hypertable
SELECT create_hypertable('pipeline_metrics', 'time', if_not_exists => TRUE);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_project_time 
ON pipeline_metrics (project_id, time DESC);

CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_log_id 
ON pipeline_metrics (log_id);

-- Create anomaly_detections table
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

-- Create hypertable for anomaly_detections
SELECT create_hypertable('anomaly_detections', 'time', if_not_exists => TRUE);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_anomaly_detections_project_time 
ON anomaly_detections (project_id, time DESC);

CREATE INDEX IF NOT EXISTS idx_anomaly_detections_log_id 
ON anomaly_detections (log_id);

CREATE INDEX IF NOT EXISTS idx_anomaly_detections_is_anomaly 
ON anomaly_detections (is_anomaly) WHERE is_anomaly = true;

