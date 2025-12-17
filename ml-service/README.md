# 🤖 SafeOps ML Service

Service Python dédié au Machine Learning et Deep Learning pour la détection d'anomalies dans les logs CI/CD.

## 🎯 Fonctionnalités

- ✅ **Isolation Forest** (Scikit-learn) : Détection d'anomalies statistiques
- ✅ **Autoencoder** (TensorFlow/Keras) : Détection d'anomalies par Deep Learning
- ✅ **TimescaleDB** : Stockage time-series pour l'historique
- ✅ **FastAPI** : API REST moderne et performante
- ✅ **Training automatique** : Entraînement sur données historiques

## 📋 Prérequis

- Python 3.11+
- PostgreSQL avec extension TimescaleDB
- 4GB+ RAM recommandé pour TensorFlow

## 🚀 Installation

```bash
# Installer les dépendances
pip install -r requirements.txt

# Configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos configurations
```

## 🏃 Démarrage

```bash
# Mode développement
uvicorn src.main:app --reload --host 0.0.0.0 --port 8085

# Ou avec Python
python -m src.main
```

## 📡 API Endpoints

### Détecter une anomalie

```http
POST /anomaly
Content-Type: application/json

{
  "log_id": "log-123",
  "project_id": "project-456",
  "pipeline_id": "pipeline-789",
  "features": {
    "duration_seconds": 300.5,
    "error_count": 5,
    "warning_count": 2,
    "download_size_bytes": 50000000,
    "network_calls_count": 15,
    "step_count": 10,
    "cpu_usage_percent": 75.5,
    "memory_usage_bytes": 2000000000
  },
  "use_deep_learning": true,
  "use_isolation_forest": true
}
```

**Réponse :**
```json
{
  "log_id": "log-123",
  "project_id": "project-456",
  "is_anomaly": true,
  "anomaly_score": 0.85,
  "isolation_forest_score": 0.82,
  "autoencoder_score": 0.88,
  "confidence": 0.85,
  "detected_features": ["isolation_forest", "autoencoder"],
  "model_used": "isolation_forest+autoencoder",
  "recommendations": [
    "WARNING: Review pipeline configuration",
    "High error count detected. Review logs for failures."
  ]
}
```

### Entraîner les modèles

```http
POST /train
Content-Type: application/json

{
  "project_id": "project-456",
  "historical_days": 30,
  "model_type": "both"
}
```

### Statut des modèles

```http
GET /models/status
```

### Health check

```http
GET /health
```

## 🔬 Algorithmes Implémentés

### 1. Isolation Forest

- **Bibliothèque** : Scikit-learn
- **Type** : Unsupervised Learning
- **Principe** : Détecte les anomalies en isolant les points anormaux
- **Avantages** : Rapide, efficace sur grandes données
- **Utilisation** : Détection d'outliers statistiques

### 2. Autoencoder (Deep Learning)

- **Bibliothèque** : TensorFlow/Keras
- **Type** : Neural Network (Unsupervised)
- **Architecture** : Encoder (64 → 32) → Decoder (32 → 64)
- **Principe** : Apprend les patterns normaux, détecte les écarts
- **Avantages** : Capture des patterns complexes, non-linéaires
- **Utilisation** : Détection comportementale avancée

## 📊 TimescaleDB Schema

### Table: pipeline_metrics (Hypertable)

```sql
CREATE TABLE pipeline_metrics (
    time TIMESTAMPTZ NOT NULL,
    log_id VARCHAR(255),
    project_id VARCHAR(255),
    pipeline_id VARCHAR(255),
    duration_seconds REAL,
    error_count INTEGER,
    warning_count INTEGER,
    download_size_bytes BIGINT,
    network_calls_count INTEGER,
    step_count INTEGER,
    cpu_usage_percent REAL,
    memory_usage_bytes BIGINT,
    status VARCHAR(50),
    platform VARCHAR(50)
);
```

### Table: anomaly_detections (Hypertable)

```sql
CREATE TABLE anomaly_detections (
    id SERIAL PRIMARY KEY,
    time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    log_id VARCHAR(255) NOT NULL,
    project_id VARCHAR(255) NOT NULL,
    pipeline_id VARCHAR(255),
    is_anomaly BOOLEAN NOT NULL,
    anomaly_score REAL NOT NULL,
    isolation_forest_score REAL,
    autoencoder_score REAL,
    confidence REAL,
    detected_features TEXT[],
    model_used VARCHAR(100),
    recommendations TEXT[]
);
```

## 🔄 Intégration avec AnomalyDetector (Java)

Le service Java `anomaly-detector` appelle ce service Python via HTTP :

```java
WebClient webClient = WebClient.builder()
    .baseUrl("http://ml-service:8085")
    .build();

Mono<AnomalyScore> result = webClient.post()
    .uri("/anomaly")
    .bodyValue(request)
    .retrieve()
    .bodyToMono(AnomalyScore.class);
```

## 📈 Performance

- **Isolation Forest** : ~10-50ms par prédiction
- **Autoencoder** : ~50-200ms par prédiction
- **Training** : 1-5 minutes selon la taille des données

## 🧪 Tests

```bash
# Test avec curl
curl -X POST http://localhost:8085/anomaly \
  -H "Content-Type: application/json" \
  -d '{
    "log_id": "test-123",
    "project_id": "test-project",
    "features": {
      "duration_seconds": 300,
      "error_count": 5,
      "warning_count": 2,
      "download_size_bytes": 50000000,
      "network_calls_count": 15,
      "step_count": 10,
      "cpu_usage_percent": 75.5,
      "memory_usage_bytes": 2000000000
    }
  }'
```

## 📚 Documentation Swagger

Une fois démarré, accédez à :
- Swagger UI : http://localhost:8085/docs
- ReDoc : http://localhost:8085/redoc

## 🔧 Configuration

Variables d'environnement (`.env`) :

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=safeops_anomalies
POSTGRES_USER=postgres
POSTGRES_PASSWORD=1234
ANOMALY_THRESHOLD=0.7
```

## 🐳 Docker

```bash
# Build
docker build -t safeops-ml-service .

# Run
docker run -p 8085:8085 \
  -e POSTGRES_HOST=postgres \
  -e POSTGRES_PASSWORD=1234 \
  safeops-ml-service
```

