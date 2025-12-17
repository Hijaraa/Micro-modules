"""
Autoencoder Model for Deep Learning Anomaly Detection
TensorFlow/Keras implementation
"""
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.preprocessing import StandardScaler
import os
from typing import List, Dict, Any, Optional
from loguru import logger
import time

class AutoencoderModel:
    """Autoencoder model for deep learning anomaly detection"""
    
    def __init__(self, encoding_dim=32, epochs=50, batch_size=32):
        """
        Initialize Autoencoder model
        
        Args:
            encoding_dim: Dimension of the encoding (bottleneck)
            epochs: Number of training epochs
            batch_size: Batch size for training
        """
        self.encoding_dim = encoding_dim
        self.epochs = epochs
        self.batch_size = batch_size
        self.model = None
        self.scaler = StandardScaler()
        self.is_trained_flag = False
        self.training_samples = 0
        self.input_dim = 8  # Number of features
        self.model_path = "models/autoencoder_model.h5"
        self.scaler_path = "models/autoencoder_scaler.joblib"
        self.threshold = 0.1  # Reconstruction error threshold
        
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
    
    def _build_model(self, input_dim: int):
        """Build autoencoder architecture"""
        input_layer = keras.Input(shape=(input_dim,))
        
        # Encoder
        encoded = layers.Dense(64, activation='relu')(input_layer)
        encoded = layers.Dense(self.encoding_dim, activation='relu')(encoded)
        
        # Decoder
        decoded = layers.Dense(64, activation='relu')(encoded)
        decoded = layers.Dense(input_dim, activation='linear')(decoded)
        
        # Autoencoder
        autoencoder = keras.Model(input_layer, decoded)
        autoencoder.compile(optimizer='adam', loss='mse', metrics=['mae'])
        
        return autoencoder
    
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
        Train Autoencoder model on historical data
        
        Args:
            historical_data: List of historical feature vectors
            
        Returns:
            Training metrics
        """
        start_time = time.time()
        logger.info(f"Training Autoencoder on {len(historical_data)} samples")
        
        if len(historical_data) < 100:
            raise ValueError(f"Need at least 100 samples for Autoencoder, got {len(historical_data)}")
        
        # Prepare features
        X = self._prepare_features(historical_data)
        self.input_dim = X.shape[1]
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Build model
        self.model = self._build_model(self.input_dim)
        
        # Train model
        history = self.model.fit(
            X_scaled, X_scaled,
            epochs=self.epochs,
            batch_size=self.batch_size,
            validation_split=0.2,
            verbose=0,
            shuffle=True
        )
        
        # Calculate threshold based on reconstruction error
        X_pred = self.model.predict(X_scaled, verbose=0)
        reconstruction_errors = np.mean(np.square(X_scaled - X_pred), axis=1)
        self.threshold = np.percentile(reconstruction_errors, 95)  # 95th percentile
        
        self.is_trained_flag = True
        self.training_samples = len(historical_data)
        
        training_time = time.time() - start_time
        
        # Calculate metrics
        final_loss = history.history['loss'][-1]
        final_val_loss = history.history.get('val_loss', [0])[-1]
        
        logger.info(f"Autoencoder trained in {training_time:.2f}s. "
                   f"Final loss: {final_loss:.4f}, Threshold: {self.threshold:.4f}")
        
        return {
            "training_time": training_time,
            "samples": len(historical_data),
            "final_loss": float(final_loss),
            "final_val_loss": float(final_val_loss),
            "threshold": float(self.threshold),
            "epochs": self.epochs
        }
    
    async def predict(self, features: Dict[str, Any]) -> Dict[str, float]:
        """
        Predict anomaly score for a single feature vector
        
        Args:
            features: Feature dictionary
            
        Returns:
            Dictionary with anomaly score and prediction
        """
        if not self.is_trained_flag or self.model is None:
            raise ValueError("Model not trained. Call train() first.")
        
        # Prepare features
        X = self._prepare_features([features])
        
        # Scale features
        X_scaled = self.scaler.transform(X)
        
        # Predict (reconstruct)
        X_pred = self.model.predict(X_scaled, verbose=0)
        
        # Calculate reconstruction error
        reconstruction_error = np.mean(np.square(X_scaled - X_pred))
        
        # Normalize error to 0-1 scale
        # Higher error = more anomalous
        # Use threshold to normalize
        normalized_score = min(1.0, reconstruction_error / (self.threshold * 2))
        
        is_anomaly = reconstruction_error > self.threshold
        
        return {
            "reconstruction_error": float(reconstruction_error),
            "anomaly_score": float(normalized_score),
            "is_anomaly": bool(is_anomaly),
            "threshold": float(self.threshold)
        }
    
    def save_model(self, path: Optional[str] = None):
        """Save trained model to disk"""
        if not self.is_trained_flag or self.model is None:
            raise ValueError("Model not trained. Cannot save.")
        
        path = path or self.model_path
        scaler_path = self.scaler_path
        
        # Create directory if it doesn't exist
        os.makedirs(os.path.dirname(path), exist_ok=True)
        os.makedirs(os.path.dirname(scaler_path), exist_ok=True)
        
        self.model.save(path)
        import joblib
        joblib.dump(self.scaler, scaler_path)
        joblib.dump(self.threshold, "models/autoencoder_threshold.joblib")
        logger.info(f"Model saved to {path}")
    
    def load_model(self, path: Optional[str] = None):
        """Load trained model from disk"""
        path = path or self.model_path
        scaler_path = self.scaler_path
        threshold_path = "models/autoencoder_threshold.joblib"
        
        if not os.path.exists(path) or not os.path.exists(scaler_path):
            logger.warning(f"Model files not found at {path}")
            return False
        
        try:
            self.model = keras.models.load_model(path)
            import joblib
            self.scaler = joblib.load(scaler_path)
            if os.path.exists(threshold_path):
                self.threshold = joblib.load(threshold_path)
            self.is_trained_flag = True
            logger.info(f"Model loaded from {path}")
            return True
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            return False

