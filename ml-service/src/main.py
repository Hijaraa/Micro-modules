"""
SafeOps ML Service - Anomaly Detection with ML/DL
FastAPI service for IsolationForest and Autoencoder models
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uvicorn
from loguru import logger

from api.anomaly_detector import AnomalyDetector
from api.models.isolation_forest_model import IsolationForestModel
from api.models.autoencoder_model import AutoencoderModel
from api.database.timescale_client import TimescaleClient

app = FastAPI(
    title="SafeOps ML Service",
    description="Machine Learning and Deep Learning service for anomaly detection",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models and database
isolation_forest = IsolationForestModel()
autoencoder = AutoencoderModel()
timescale_client = TimescaleClient()
anomaly_detector = AnomalyDetector(isolation_forest, autoencoder, timescale_client)

# Request/Response Models
class FeatureVector(BaseModel):
    """Feature vector for anomaly detection"""
    duration_seconds: Optional[float] = None
    error_count: Optional[int] = None
    warning_count: Optional[int] = None
    download_size_bytes: Optional[float] = None
    network_calls_count: Optional[int] = None
    step_count: Optional[int] = None
    cpu_usage_percent: Optional[float] = None
    memory_usage_bytes: Optional[float] = None
    timestamp: Optional[str] = None
    project_id: Optional[str] = None
    pipeline_id: Optional[str] = None

class AnomalyRequest(BaseModel):
    """Request for anomaly detection"""
    log_id: str
    project_id: str
    pipeline_id: Optional[str] = None
    features: FeatureVector
    historical_data: Optional[List[FeatureVector]] = None
    use_deep_learning: bool = True
    use_isolation_forest: bool = True

class AnomalyScore(BaseModel):
    """Anomaly detection result"""
    log_id: str
    project_id: str
    is_anomaly: bool
    anomaly_score: float  # 0.0 - 1.0
    isolation_forest_score: Optional[float] = None
    autoencoder_score: Optional[float] = None
    confidence: float
    detected_features: List[str]
    model_used: str
    recommendations: Optional[List[str]] = None

class TrainingRequest(BaseModel):
    """Request for model training"""
    project_id: Optional[str] = None
    historical_days: int = 30
    model_type: str = "both"  # "isolation_forest", "autoencoder", "both"

class TrainingResponse(BaseModel):
    """Training result"""
    success: bool
    model_type: str
    training_samples: int
    training_time_seconds: float
    model_metrics: Dict[str, Any]

@app.on_event("startup")
async def startup_event():
    """Initialize models on startup"""
    logger.info("Initializing ML Service...")
    try:
        # Load pre-trained models if they exist
        isolation_forest.load_model()
        autoencoder.load_model()
        logger.info("Models loaded successfully")
    except Exception as e:
        logger.warning(f"Could not load pre-trained models: {e}. Will train on first request.")
    
    # Initialize database connection
    await timescale_client.initialize()
    logger.info("ML Service ready")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    await timescale_client.close()
    logger.info("ML Service shutdown")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "ml-service",
        "models_loaded": {
            "isolation_forest": isolation_forest.is_trained(),
            "autoencoder": autoencoder.is_trained()
        }
    }

@app.post("/anomaly", response_model=AnomalyScore)
async def detect_anomaly(request: AnomalyRequest):
    """
    Detect anomalies using ML/DL models
    
    - **Isolation Forest**: Statistical anomaly detection
    - **Autoencoder**: Deep learning anomaly detection
    - **TimescaleDB**: Historical data analysis
    """
    try:
        logger.info(f"Detecting anomaly for log_id: {request.log_id}")
        
        # Get historical data if not provided
        if not request.historical_data:
            historical_data = await timescale_client.get_historical_features(
                project_id=request.project_id,
                days=30
            )
        else:
            historical_data = [f.dict() for f in request.historical_data]
        
        # Detect anomaly
        result = await anomaly_detector.detect(
            log_id=request.log_id,
            project_id=request.project_id,
            pipeline_id=request.pipeline_id,
            features=request.features.dict(),
            historical_data=historical_data,
            use_isolation_forest=request.use_isolation_forest,
            use_autoencoder=request.use_deep_learning
        )
        
        # Store in TimescaleDB
        await timescale_client.store_detection_result(
            log_id=request.log_id,
            project_id=request.project_id,
            result=result
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error detecting anomaly: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/train", response_model=TrainingResponse)
async def train_models(request: TrainingRequest):
    """
    Train ML/DL models on historical data
    """
    try:
        logger.info(f"Training models for project: {request.project_id}")
        
        # Get historical data
        historical_data = await timescale_client.get_historical_features(
            project_id=request.project_id,
            days=request.historical_days
        )
        
        if len(historical_data) < 100:
            raise HTTPException(
                status_code=400,
                detail=f"Not enough historical data. Need at least 100 samples, got {len(historical_data)}"
            )
        
        results = {}
        
        # Train Isolation Forest
        if request.model_type in ["isolation_forest", "both"]:
            logger.info("Training Isolation Forest...")
            if_result = await isolation_forest.train(historical_data)
            results["isolation_forest"] = if_result
        
        # Train Autoencoder
        if request.model_type in ["autoencoder", "both"]:
            logger.info("Training Autoencoder...")
            ae_result = await autoencoder.train(historical_data)
            results["autoencoder"] = ae_result
        
        return TrainingResponse(
            success=True,
            model_type=request.model_type,
            training_samples=len(historical_data),
            training_time_seconds=sum(r.get("training_time", 0) for r in results.values()),
            model_metrics=results
        )
        
    except Exception as e:
        logger.error(f"Error training models: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/models/status")
async def get_models_status():
    """Get status of ML models"""
    return {
        "isolation_forest": {
            "trained": isolation_forest.is_trained(),
            "samples_trained": isolation_forest.get_training_samples()
        },
        "autoencoder": {
            "trained": autoencoder.is_trained(),
            "samples_trained": autoencoder.get_training_samples()
        }
    }

@app.post("/models/save")
async def save_models():
    """Save trained models to disk"""
    try:
        isolation_forest.save_model()
        autoencoder.save_model()
        return {"success": True, "message": "Models saved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8085,
        reload=True,
        log_level="info"
    )

