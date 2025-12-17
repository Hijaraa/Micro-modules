package com.safeops.anomalydetector.model;

public enum AnomalyType {
    TEMPORAL,      // Time-based anomalies
    STATISTICAL,   // Statistical outliers
    BEHAVIORAL,    // Behavioral pattern changes
    SECURITY,      // Security-related anomalies
    PERFORMANCE,   // Performance degradation
    RESOURCE       // Resource usage anomalies
}

