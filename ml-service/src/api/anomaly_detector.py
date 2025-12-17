"""
Anomaly Detector - Combines Isolation Forest and Autoencoder
"""
from typing import Dict, Any, List, Optional
from loguru import logger
from .models.isolation_forest_model import IsolationForestModel
from .models.autoencoder_model import AutoencoderModel
from .database.timescale_client import TimescaleClient

class AnomalyDetector:
    """Main anomaly detection service combining ML models"""
    
    def __init__(self, isolation_forest: IsolationForestModel,
                 autoencoder: AutoencoderModel,
                 timescale_client: TimescaleClient):
        self.isolation_forest = isolation_forest
        self.autoencoder = autoencoder
        self.timescale_client = timescale_client
        self.anomaly_threshold = 0.7
    
    async def detect(self, log_id: str, project_id: str,
                    pipeline_id: Optional[str],
                    features: Dict[str, Any],
                    historical_data: List[Dict[str, Any]],
                    use_isolation_forest: bool = True,
                    use_autoencoder: bool = True) -> Dict[str, Any]:
        """
        Detect anomalies using ML/DL models
        
        Args:
            log_id: Log identifier
            project_id: Project identifier
            pipeline_id: Pipeline identifier
            features: Feature vector
            historical_data: Historical data for training if needed
            use_isolation_forest: Use Isolation Forest model
            use_autoencoder: Use Autoencoder model
            
        Returns:
            Anomaly detection result
        """
        logger.info(f"Detecting anomalies for log_id: {log_id}")
        
        # Store metrics in TimescaleDB
        await self.timescale_client.store_pipeline_metrics(
            log_id, project_id, features
        )
        
        # Train models if not trained and we have historical data
        if historical_data and len(historical_data) >= 100:
            if use_isolation_forest and not self.isolation_forest.is_trained():
                logger.info("Training Isolation Forest on historical data...")
                await self.isolation_forest.train(historical_data)
            
            if use_autoencoder and not self.autoencoder.is_trained():
                logger.info("Training Autoencoder on historical data...")
                await self.autoencoder.train(historical_data)
        
        # Get predictions from both models
        if_result = None
        ae_result = None
        detected_features = []
        model_used = []
        
        # Isolation Forest prediction
        if use_isolation_forest and self.isolation_forest.is_trained():
            try:
                if_result = await self.isolation_forest.predict(features)
                if if_result['is_anomaly']:
                    detected_features.append('isolation_forest')
                model_used.append('isolation_forest')
            except Exception as e:
                logger.error(f"Error in Isolation Forest prediction: {e}")
        
        # Autoencoder prediction
        if use_autoencoder and self.autoencoder.is_trained():
            try:
                ae_result = await self.autoencoder.predict(features)
                if ae_result['is_anomaly']:
                    detected_features.append('autoencoder')
                model_used.append('autoencoder')
            except Exception as e:
                logger.error(f"Error in Autoencoder prediction: {e}")
        
        # Combine results
        if if_result and ae_result:
            # Average of both scores
            combined_score = (if_result['anomaly_score'] + ae_result['anomaly_score']) / 2.0
            confidence = (if_result['anomaly_score'] + ae_result['anomaly_score']) / 2.0
            is_anomaly = combined_score >= self.anomaly_threshold
        elif if_result:
            combined_score = if_result['anomaly_score']
            confidence = if_result['anomaly_score']
            is_anomaly = if_result['is_anomaly']
        elif ae_result:
            combined_score = ae_result['anomaly_score']
            confidence = ae_result['anomaly_score']
            is_anomaly = ae_result['is_anomaly']
        else:
            # No models available, return default
            logger.warning("No trained models available")
            combined_score = 0.0
            confidence = 0.0
            is_anomaly = False
        
        # Generate recommendations
        recommendations = self._generate_recommendations(
            features, combined_score, if_result, ae_result
        )
        
        result = {
            "log_id": log_id,
            "project_id": project_id,
            "pipeline_id": pipeline_id,
            "is_anomaly": is_anomaly,
            "anomaly_score": combined_score,
            "isolation_forest_score": if_result['anomaly_score'] if if_result else None,
            "autoencoder_score": ae_result['anomaly_score'] if ae_result else None,
            "confidence": confidence,
            "detected_features": detected_features,
            "model_used": "+".join(model_used) if model_used else "none",
            "recommendations": recommendations
        }
        
        logger.info(f"Anomaly detection complete. Score: {combined_score:.2f}, "
                   f"Anomaly: {is_anomaly}")
        
        return result
    
    def _generate_recommendations(self, features: Dict[str, Any],
                                 score: float,
                                 if_result: Optional[Dict],
                                 ae_result: Optional[Dict]) -> List[str]:
        """Generate recommendations based on detected anomalies"""
        recommendations = []
        
        if score >= 0.9:
            recommendations.append("CRITICAL: Immediate investigation required")
        elif score >= 0.7:
            recommendations.append("WARNING: Review pipeline configuration")
        
        # Feature-specific recommendations
        if features.get('error_count', 0) > 10:
            recommendations.append("High error count detected. Review logs for failures.")
        
        if features.get('duration_seconds', 0) > 3600:
            recommendations.append("Long execution time. Consider optimizing pipeline steps.")
        
        if features.get('download_size_bytes', 0) > 1_000_000_000:  # 1GB
            recommendations.append("Large download size. Check for unnecessary dependencies.")
        
        if features.get('memory_usage_bytes', 0) > 8_000_000_000:  # 8GB
            recommendations.append("High memory usage. Consider resource optimization.")
        
        return recommendations

