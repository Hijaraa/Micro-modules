CREATE TABLE IF NOT EXISTS reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    report_id VARCHAR(100) UNIQUE NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    log_id VARCHAR(255),
    platform VARCHAR(50),
    format VARCHAR(20),
    file_path TEXT,
    total_vulnerabilities INT,
    critical_count INT,
    high_count INT,
    medium_count INT,
    low_count INT,
    security_score DOUBLE,
    metrics_json TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_report_id ON reports(report_id);
CREATE INDEX idx_project_name ON reports(project_name);
CREATE INDEX idx_log_id ON reports(log_id);
CREATE INDEX idx_created_at ON reports(created_at);


