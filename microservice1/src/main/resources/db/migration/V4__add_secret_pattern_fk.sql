ALTER TABLE secret_detections
    ADD COLUMN IF NOT EXISTS secret_pattern_id BIGINT;

ALTER TABLE secret_detections
    ADD CONSTRAINT fk_secret_pattern
        FOREIGN KEY (secret_pattern_id)
            REFERENCES secret_patterns(id)
            ON DELETE SET NULL;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_secret_pattern_id
    ON secret_detections(secret_pattern_id);