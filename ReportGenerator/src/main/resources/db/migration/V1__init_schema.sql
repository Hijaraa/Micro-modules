-- Initial schema for Report Generator Service

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
                                       id BIGSERIAL PRIMARY KEY,
                                       report_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) NOT NULL,
    project_name VARCHAR(255),
    scan_date TIMESTAMP NOT NULL,
    report_type VARCHAR(50) NOT NULL,
    format VARCHAR(20) NOT NULL,
    security_score DECIMAL(3,1),
    total_vulnerabilities INT,
    critical_count INT,
    high_count INT,
    medium_count INT,
    low_count INT,
    total_anomalies INT,
    fixes_available INT,
    status VARCHAR(50),
    file_path TEXT,
    file_size_kb BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

-- Report schedules table
CREATE TABLE IF NOT EXISTS report_schedules (
                                                id BIGSERIAL PRIMARY KEY,
                                                schedule_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) NOT NULL,
    cron_expression VARCHAR(100) NOT NULL,
    report_format VARCHAR(20) NOT NULL,
    email_recipients TEXT[],
    enabled BOOLEAN DEFAULT true,
    last_run TIMESTAMP,
    next_run TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

-- Indexes for performance
CREATE INDEX idx_reports_project_id ON reports(project_id);
CREATE INDEX idx_reports_scan_date ON reports(scan_date DESC);
CREATE INDEX idx_reports_report_id ON reports(report_id);
CREATE INDEX idx_reports_status ON reports(status);

CREATE INDEX idx_schedules_project_id ON report_schedules(project_id);
CREATE INDEX idx_schedules_next_run ON report_schedules(next_run) WHERE enabled = true;

-- Comments for documentation
COMMENT ON TABLE reports IS 'Stores metadata for generated security reports';
COMMENT ON TABLE report_schedules IS 'Stores scheduled report generation configurations';

COMMENT ON COLUMN reports.security_score IS 'Overall security score from 0-10';
COMMENT ON COLUMN reports.status IS 'Report generation status: PENDING, COMPLETED, FAILED';
COMMENT ON COLUMN report_schedules.cron_expression IS 'Cron expression for scheduling (e.g., 0 0 * * MON for weekly Monday)';