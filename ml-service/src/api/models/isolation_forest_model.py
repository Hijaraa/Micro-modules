"""
Isolation Forest Model for Anomaly Detection
Scikit-learn implementation
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib
import os
from typing import List, Dict, Any, Optional
from loguru import logger
import time

class IsolationForestModel:
    """Isolation Forest model for anomaly detection"""
    
    def __init__(self, contamination=0.1, n_estimators=100, random_state=42):
        """
        Initialize Isolation Forest model
        
        Args:
            contamination: Expected proportion of anomalies (0.0 - 0.5)
            n_estimators: Number of trees in the forest
            random_state: Random seed for reproducibility
        """
        self.model = IsolationForest(
            contamination=contamination,
            n_estimators=n_estimators,
            random_state=random_state,
            n_jobs=-1
        )
        self.scaler = StandardScaler()
        self.is_trained_flag = False
        self.training_samples = 0
        self.model_path = "models/isolation_forest_model.joblib"
        self.scaler_path = "models/isolation_forest_scaler.joblib"
        
        # Feature names expected
        self.feature_names = [
            'duration_seconds',
            'error_count',
            'warning_count',
            'download_size_bytes',
            'network_calls_count',
            'step_count',
            'cpu_usage_percent',
            'memory_usage_bytes'
        ]
    
    def is_trained(self) -> bool:
        """Check if model is trained"""
        return self.is_trained_flag
    
    def get_training_samples(self) -> int:
        """Get number of training samples"""
        return self.training_samples
    
    def _prepare_features(self, data: List[Dict[str, Any]]) -> np.ndarray:
        """
        Prepare feature matrix from data
        
        Args:
            data: List of feature dictionaries
            
        Returns:
            Feature matrix (n_samples, n_features)
        """
        df = pd.DataFrame(data)
        
        # Select and order features
        features = []
        for feature_name in self.feature_names:
            if feature_name in df.columns:
                features.append(df[feature_name].fillna(0).values)
            else:
                # Fill with zeros if feature missing
                features.append(np.zeros(len(df)))
        
        return np.column_stack(features)
    
    async def train(self, historical_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Train Isolation Forest model on historical data
        
        Args:
            historical_data: List of historical feature vectors
            
        Returns:
            Training metrics
        """
        start_time = time.time()
        logger.info(f"Training Isolation Forest on {len(historical_data)} samples")
        
        if len(historical_data) < 50:
            raise ValueError(f"Need at least 50 samples, got {len(historical_data)}")
        
        # Prepare features
        X = self._prepare_features(historical_data)
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train model
        self.model.fit(X_scaled)
        self.is_trained_flag = True
        self.training_samples = len(historical_data)
        
        training_time = time.time() - start_time
        
        # Calculate training metrics
        predictions = self.model.predict(X_scaled)
        anomaly_count = np.sum(predictions == -1)
        anomaly_rate = anomaly_count / len(predictions)
        
        logger.info(f"Isolation Forest trained in {training_time:.2f}s. "
                   f"Anomaly rate: {anomaly_rate:.2%}")
        
        return {
            "training_time": training_time,
            "samples": len(historical_data),
            "anomaly_rate": float(anomaly_rate),
            "anomalies_detected": int(anomaly_count)
        }
    
    async def predict(self, features: Dict[str, Any]) -> Dict[str, float]:
        """
        Predict anomaly score for a single feature vector
        
        Args:
            features: Feature dictionary
            
        Returns:
            Dictionary with anomaly score and prediction
        """
        if not self.is_trained_flag:
            raise ValueError("Model not trained. Call train() first.")
        
        # Prepare features
        X = self._prepare_features([features])
        
        # Scale features
        X_scaled = self.scaler.transform(X)
        
        # Predict
        prediction = self.model.predict(X_scaled)[0]  # -1 for anomaly, 1 for normal
        score = self.model.score_samples(X_scaled)[0]  # Lower score = more anomalous
        
        # Convert to 0-1 scale (0 = normal, 1 = highly anomalous)
        # Isolation Forest scores are negative for anomalies
        # Normalize: score -> [0, 1] where 1 is most anomalous
        min_score = -0.5  # Approximate minimum
        max_score = 0.5   # Approximate maximum
        normalized_score = (score - min_score) / (max_score - min_score)
        normalized_score = max(0.0, min(1.0, normalized_score))  # Clamp to [0, 1]
        
        # Invert: lower score = higher anomaly
        anomaly_score = 1.0 - normalized_score
        
        return {
            "prediction": int(prediction),
            "score": float(score),
            "anomaly_score": float(anomaly_score),
            "is_anomaly": prediction == -1
        }
    
    def save_model(self, path: Optional[str] = None):
        """Save trained model to disk"""
        if not self.is_trained_flag:
            raise ValueError("Model not trained. Cannot save.")
        
        path = path or self.model_path
        scaler_path = self.scaler_path
        
        # Create directory if it doesn't exist
        os.makedirs(os.path.dirname(path), exist_ok=True)
        os.makedirs(os.path.dirname(scaler_path), exist_ok=True)
        
        joblib.dump(self.model, path)
        joblib.dump(self.scaler, scaler_path)
        logger.info(f"Model saved to {path}")
    
    def load_model(self, path: Optional[str] = None):
        """Load trained model from disk"""
        path = path or self.model_path
        scaler_path = self.scaler_path
        
        if not os.path.exists(path) or not os.path.exists(scaler_path):
            logger.warning(f"Model files not found at {path}")
            return False
        
        try:
            self.model = joblib.load(path)
            self.scaler = joblib.load(scaler_path)
            self.is_trained_flag = True
            logger.info(f"Model loaded from {path}")
            return True
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            return False

