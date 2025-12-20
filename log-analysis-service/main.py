"""
FastAPI Microservice pour l'analyse des logs CI/CD avec Log Surgeon SLM
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import os
import sys
from pathlib import Path

# Ajouter le répertoire parent au path pour importer le module
sys.path.insert(0, str(Path(__file__).parent))

from log_analysis_module import (
    initialize_model,
    load_behavioral_analyzer,
    detect_cicd_anomaly,
    BehavioralAnalyzer  # Nécessaire pour pickle.load() lors du chargement du fichier .pkl
)

# Initialiser FastAPI avec configuration Swagger améliorée
app = FastAPI(
    title="SafeOps Log Analysis API",
    description="""
    ## 🔍 Microservice d'analyse des logs CI/CD avec Log Surgeon SLM
    
    Ce microservice permet d'analyser les logs CI/CD et de détecter automatiquement les anomalies.
    
    ### Fonctionnalités principales :
    
    * ✅ **Analyse détaillée** : Extraction des causes racines avec Log Surgeon SLM
    * ✅ **Classification** : 8 catégories d'erreurs (CONFIG_ERROR, DEPENDENCY_ERROR, NETWORK_ERROR, etc.)
    * ✅ **Détection comportementale** : Identification des changements de comportement et délais anormaux
    * ✅ **Suggestions de correction** : Recommandations structurées pour résoudre les problèmes
    * ✅ **Analyse historique** : Apprentissage des patterns pour détecter les écarts
    
    ### Plateformes supportées :
    - GitHub Actions
    - GitLab CI
    - Jenkins
    - Autres plateformes CI/CD
    
    ### Documentation interactive :
    - **Swagger UI** : `/docs` (cette page)
    - **ReDoc** : `/redoc`
    """,
    version="1.0.0",
    docs_url="/docs",  # URL pour Swagger UI
    redoc_url="/redoc",  # URL pour ReDoc
    openapi_url="/openapi.json",  # URL pour le schéma OpenAPI
    contact={
        "name": "SafeOps Team",
        "email": "support@safeops.com",
    },
    license_info={
        "name": "MIT",
    },
    tags_metadata=[
        {
            "name": "health",
            "description": "Endpoints de santé et vérification du statut du service",
        },
        {
            "name": "analysis",
            "description": "Endpoints d'analyse des logs CI/CD et détection d'anomalies",
        },
    ]
)

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En production, spécifier les origines autorisées
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Variables globales pour le modèle et l'analyseur
model_loaded = False
analyzer_loaded = False


# Modèles Pydantic pour la validation
class DiagnosticModel(BaseModel):
    """Modèle pour le diagnostic détaillé"""
    classification: str = Field(..., description="Classification de l'erreur")
    root_cause: str = Field(..., description="Cause racine de l'erreur")
    severity: str = Field(..., description="Niveau de sévérité (low, medium, high, critical)")
    fix_suggestions: List[str] = Field(default_factory=list, description="Suggestions de correction")


class BehavioralAnalysisModel(BaseModel):
    """Modèle pour l'analyse comportementale"""
    is_anomaly: bool = Field(..., description="True si une anomalie comportementale est détectée")
    anomaly_score: float = Field(..., description="Score d'anomalie comportementale")
    detected_issues: List[str] = Field(default_factory=list, description="Problèmes détectés")
    behavioral_changes: List[dict] = Field(default_factory=list, description="Changements de comportement détectés")


class MetricsModel(BaseModel):
    """Modèle pour les métriques extraites"""
    duration_seconds: float = Field(..., description="Durée d'exécution en secondes")
    error_count: int = Field(..., description="Nombre d'erreurs détectées")
    warning_count: int = Field(..., description="Nombre d'avertissements")
    step_count: int = Field(..., description="Nombre d'étapes dans le pipeline")
    network_calls: int = Field(..., description="Nombre d'appels réseau")
    download_size_mb: float = Field(..., description="Taille des téléchargements en MB")
    cpu_usage: float = Field(..., description="Utilisation CPU en pourcentage")
    memory_usage_mb: float = Field(..., description="Utilisation mémoire en MB")
    error_classification: str = Field(..., description="Classification de l'erreur")
    severity: str = Field(..., description="Niveau de sévérité")
    has_failure: bool = Field(..., description="True si une erreur a été détectée")


class JobInfoModel(BaseModel):
    """Modèle pour les informations du job"""
    job_id: str = Field(..., description="Identifiant du job")
    timestamp: str = Field(..., description="Timestamp de l'analyse")


class LogAnalysisRequest(BaseModel):
    """Modèle de requête pour l'analyse de log"""
    log_content: str = Field(
        ..., 
        description="Contenu brut du log CI/CD à analyser", 
        min_length=1,
        example="""[2024-01-15 10:00:00] Step: Install dependencies
npm ERR! code ENOTFOUND
npm ERR! syscall getaddrinfo
ERROR: npm install failed
Duration: 45.2 seconds"""
    )
    job_id: str = Field(
        ..., 
        description="Identifiant unique du job/pipeline", 
        min_length=1,
        example="job-12345"
    )
    platform: Optional[str] = Field(
        None, 
        description="Plateforme CI/CD (GitHub Actions, GitLab CI, Jenkins, etc.)",
        example="GitHub Actions"
    )
    timestamp: Optional[str] = Field(
        None, 
        description="Timestamp de l'exécution du job au format ISO 8601",
        example="2024-01-15T10:00:00Z"
    )
    pipeline_name: Optional[str] = Field(
        None, 
        description="Nom du pipeline",
        example="production-deploy"
    )
    
    model_config = {
        "json_schema_extra": {
            "example": {
                "log_content": """[2024-01-15 10:00:00] Step: Install dependencies
npm ERR! code ENOTFOUND
npm ERR! syscall getaddrinfo
ERROR: npm install failed
Duration: 45.2 seconds""",
                "job_id": "job-12345",
                "platform": "GitHub Actions",
                "timestamp": "2024-01-15T10:00:00Z",
                "pipeline_name": "production-deploy"
            }
        }
    }


class LogAnalysisResponse(BaseModel):
    """Modèle de réponse pour l'analyse de log"""
    is_anomaly: bool = Field(..., description="True si une anomalie a été détectée")
    anomaly_score: float = Field(..., description="Score d'anomalie entre 0.0 et 1.0 (plus élevé = plus anormal)", ge=0.0, le=1.0)
    diagnostic: DiagnosticModel = Field(..., description="Diagnostic détaillé avec classification, cause racine, sévérité et suggestions")
    behavioral_analysis: BehavioralAnalysisModel = Field(..., description="Analyse comportementale avec détection d'anomalies comportementales")
    metrics: MetricsModel = Field(..., description="Métriques extraites du log (durée, erreurs, avertissements, etc.)")
    job_info: JobInfoModel = Field(..., description="Informations sur le job analysé")
    
    model_config = {
        "json_schema_extra": {
            "example": {
                "is_anomaly": True,
                "anomaly_score": 0.85,
                "diagnostic": {
                    "classification": "NETWORK_ERROR",
                    "root_cause": "Network connectivity issue leading to package not found",
                    "severity": "high",
                    "fix_suggestions": [
                        "Check network connectivity and DNS configuration",
                        "Use npm registry mirror or proxy"
                    ]
                },
                "behavioral_analysis": {
                    "is_anomaly": False,
                    "anomaly_score": 0.0,
                    "detected_issues": [],
                    "behavioral_changes": []
                },
                "metrics": {
                    "duration_seconds": 45.2,
                    "error_count": 3,
                    "warning_count": 0,
                    "step_count": 0,
                    "network_calls": 0,
                    "download_size_mb": 0.0,
                    "cpu_usage": 0.0,
                    "memory_usage_mb": 0.0,
                    "error_classification": "NETWORK_ERROR",
                    "severity": "high",
                    "has_failure": True
                },
                "job_info": {
                    "job_id": "job-12345",
                    "timestamp": "2024-01-15T10:00:00Z"
                }
            }
        }
    }


@app.on_event("startup")
async def startup_event():
    """Initialise le modèle et l'analyseur au démarrage du service"""
    global model_loaded, analyzer_loaded
    
    print("🚀 Starting SafeOps Log Analysis Service...")
    
    # 1. Charger le modèle Log Surgeon SLM
    try:
        print("📥 Loading Log Surgeon SLM model...")
        initialize_model()
        model_loaded = True
        print("✅ Model loaded successfully!")
    except Exception as e:
        print(f"⚠️ Warning: Could not load model: {e}")
        print("   Service will start but /analyze endpoint will not work until model is loaded")
        model_loaded = False
    
    # 2. Charger l'analyseur comportemental
    try:
        # Chercher le fichier dans le répertoire parent ou actuel
        analyzer_paths = [
            "../behavioral_analyzer.pkl",  # Répertoire parent
            "behavioral_analyzer.pkl",     # Répertoire actuel
            os.path.join(os.path.dirname(__file__), "..", "behavioral_analyzer.pkl")
        ]
        
        analyzer_path = None
        for path in analyzer_paths:
            if os.path.exists(path):
                analyzer_path = path
                break
        
        if analyzer_path:
            print(f"📥 Loading BehavioralAnalyzer from {analyzer_path}...")
            load_behavioral_analyzer(analyzer_path)
        else:
            print("⚠️ behavioral_analyzer.pkl not found. Creating new BehavioralAnalyzer...")
            load_behavioral_analyzer()  # Créera un nouvel analyseur
        
        analyzer_loaded = True
        print("✅ BehavioralAnalyzer loaded successfully!")
    except Exception as e:
        print(f"⚠️ Warning: Could not load analyzer: {e}")
        print("   Service will start but analysis may be limited")
        analyzer_loaded = False
    
    if model_loaded and analyzer_loaded:
        print("✅ Service ready to accept requests!")
    else:
        print("⚠️ Service started but some components are not loaded. Check /health for details.")


@app.get("/", tags=["health"])
async def root():
    """
    Endpoint de santé basique
    
    Retourne le statut général du service et l'état de chargement des modèles.
    """
    return {
        "service": "SafeOps Log Analysis API",
        "status": "running",
        "model_loaded": model_loaded,
        "analyzer_loaded": analyzer_loaded,
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc"
    }


@app.get("/health", tags=["health"])
async def health_check():
    """
    Vérification de santé détaillée du service
    
    Vérifie que le service est prêt à traiter les requêtes :
    - Le modèle Log Surgeon SLM doit être chargé
    - L'analyseur comportemental doit être chargé
    
    Retourne une erreur 503 si le service n'est pas prêt.
    """
    if not model_loaded or not analyzer_loaded:
        raise HTTPException(
            status_code=503,
            detail="Service not ready: Model or analyzer not loaded"
        )
    
    return {
        "status": "healthy",
        "model_loaded": model_loaded,
        "analyzer_loaded": analyzer_loaded
    }


@app.post("/analyze", response_model=LogAnalysisResponse, tags=["analysis"])
async def analyze_log(request: LogAnalysisRequest):
    """
    Analyse un log CI/CD et détecte les anomalies
    
    Cet endpoint effectue une analyse complète d'un log CI/CD en utilisant :
    - **Log Surgeon SLM** : Pour l'extraction des causes racines et la classification des erreurs
    - **Analyse comportementale** : Pour détecter les changements de comportement et les délais anormaux
    - **Détection d'anomalies** : Combinaison de l'analyse IA et comportementale
    
    ### Processus d'analyse :
    1. Analyse du log avec Log Surgeon SLM pour identifier les erreurs
    2. Extraction des métriques comportementales (durée, erreurs, avertissements, etc.)
    3. Détection d'anomalies comportementales en comparant avec l'historique
    4. Génération d'un diagnostic avec classification, cause racine et suggestions
    
    ### Types d'erreurs détectées :
    - `CONFIG_ERROR` : Erreurs de configuration
    - `DEPENDENCY_ERROR` : Problèmes de dépendances
    - `NETWORK_ERROR` : Erreurs réseau
    - `CREDENTIALS_ERROR` : Problèmes d'authentification
    - `TEST_FAILURE` : Échecs de tests
    - `LINT_ERROR` : Erreurs de linting
    - `INFRASTRUCTURE_ERROR` : Erreurs d'infrastructure
    - `TIMEOUT` : Timeouts
    
    ### Réponse :
    - `is_anomaly` : True si une anomalie est détectée
    - `anomaly_score` : Score entre 0.0 et 1.0
    - `diagnostic` : Classification, cause racine, sévérité et suggestions
    - `behavioral_analysis` : Analyse comportementale détaillée
    - `metrics` : Métriques extraites du log
    
    **Note** : L'analyse peut prendre 30-60 secondes selon la taille du log et votre matériel.
    """
    if not model_loaded or not analyzer_loaded:
        raise HTTPException(
            status_code=503,
            detail="Service not ready: Model or analyzer not loaded. Please wait for startup to complete."
        )
    
    try:
        # Préparer les données pour l'analyse
        log_data = {
            'log_content': request.log_content,
            'job_id': request.job_id,
            'platform': request.platform or "CI/CD",
            'timestamp': request.timestamp,
            'pipeline_name': request.pipeline_name
        }
        
        # Appeler la fonction d'analyse
        result = detect_cicd_anomaly(log_data)
        
        # Convertir les dict en modèles Pydantic pour la validation
        response = LogAnalysisResponse(
            is_anomaly=result['is_anomaly'],
            anomaly_score=result['anomaly_score'],
            diagnostic=DiagnosticModel(**result['diagnostic']),
            behavioral_analysis=BehavioralAnalysisModel(**result['behavioral_analysis']),
            metrics=MetricsModel(**result['metrics']),
            job_info=JobInfoModel(**result['job_info'])
        )
        
        return response
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error during log analysis: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🌐 Starting FastAPI server...")
    print("📚 Swagger UI will be available at: http://localhost:8000/docs")
    print("📖 ReDoc will be available at: http://localhost:8000/redoc")
    print("="*60 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")





