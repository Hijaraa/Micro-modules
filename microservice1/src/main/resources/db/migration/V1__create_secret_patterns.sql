CREATE TABLE IF NOT EXISTS secret_patterns (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    regex TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    severity VARCHAR(20) DEFAULT 'MEDIUM',
    example TEXT,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT now()
);
