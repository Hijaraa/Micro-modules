# 🏗️ Architecture ML Service - SafeOps AnomalyDetector

## 📊 Vue d'ensemble

Le microservice AnomalyDetector utilise une **architecture hybride Java + Python** pour combiner les meilleurs outils :

- **Java (Spring Boot)** : Orchestration, API REST, intégrations
- **Python (FastAPI)** : Algorithmes ML/DL spécialisés

## 🔬 Algorithmes ML/DL Implémentés

### 1. Isolation Forest (Scikit-learn)

**Type** : Unsupervised Learning  
**Bibliothèque** : `scikit-learn`  
**Principe** : Détecte les anomalies en isolant les points anormaux dans un espace de features

**Avantages** :
- ✅ Rapide sur grandes données (O(n log n))
- ✅ Pas besoin de labels (unsupervised)
- ✅ Efficace pour détecter les outliers
- ✅ Robuste aux données bruitées

**Configuration** :
```python
IsolationForest(
    contamination=0.1,      # 10% d'anomalies attendues
    n_estimators=100,       # 100 arbres
    random_state=42         # Reproducibilité
)
```

**Features utilisées** (8 dimensions) :
1. `duration_seconds`
2. `error_count`
3. `warning_count`
4. `download_size_bytes`
5. `network_calls_count`
6. `step_count`
7. `cpu_usage_percent`
8. `memory_usage_bytes`

### 2. Autoencoder (Deep Learning)

**Type** : Neural Network (Unsupervised)  
**Bibliothèque** : `TensorFlow/Keras`  
**Architecture** :
```
Input (8) 
  → Dense(64, ReLU)      [Encoder]
  → Dense(32, ReLU)      [Bottleneck - Compression]
  → Dense(64, ReLU)      [Decoder]
  → Output(8, Linear)    [Reconstruction]
```

**Principe** :
1. Apprend à reconstruire les patterns normaux
2. Les anomalies ont une erreur de reconstruction élevée
3. Threshold basé sur le 95ème percentile des erreurs

**Avantages** :
- ✅ Capture des patterns complexes et non-linéaires
- ✅ Détection comportementale avancée
- ✅ Apprend automatiquement les features
- ✅ Généralise bien sur nouveaux patterns

**Configuration** :
```python
- Encoding dimension: 32 (bottleneck)
- Epochs: 50
- Batch size: 32
- Optimizer: Adam
- Loss: MSE (Mean Squared Error)
```

## 🗄️ TimescaleDB

**Rôle** : Stockage time-series optimisé pour l'historique

**Extension PostgreSQL** : TimescaleDB ajoute des fonctionnalités time-series à PostgreSQL

**Tables** :

### 1. `pipeline_metrics` (Hypertable)

Stocke les métriques de chaque pipeline exécuté :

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

SELECT create_hypertable('pipeline_metrics', 'time');
```

**Avantages** :
- ✅ Requêtes rapides sur l'historique
- ✅ Compression automatique
- ✅ Partitionnement automatique par temps
- ✅ Index optimisés pour time-series

### 2. `anomaly_detections` (Hypertable)

Stocke les résultats de détection :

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

SELECT create_hypertable('anomaly_detections', 'time');
```

## 🔄 Flux de Données Complet

```
┌─────────────────┐
│  LogParser      │
│  (microservice1)│
└────────┬────────┘
         │ RabbitMQ: logs.parsed
         ▼
┌─────────────────┐
│ AnomalyDetector │
│    (Java)       │
└────────┬────────┘
         │ HTTP REST
         ▼
┌─────────────────┐
│   ML Service    │
│    (Python)     │
│                 │
│  ┌───────────┐  │
│  │ Isolation │  │
│  │  Forest   │  │
│  └─────┬─────┘  │
│        │        │
│  ┌─────▼─────┐  │
│  │Autoencoder│  │
│  │  (DL)     │  │
│  └─────┬─────┘  │
│        │        │
│  ┌─────▼─────┐  │
│  │TimescaleDB│  │
│  │ (Storage) │  │
│  └───────────┘  │
└────────┬────────┘
         │ HTTP Response
         ▼
┌─────────────────┐
│ AnomalyDetector │
│    (Java)       │
└────────┬────────┘
         │ Save
         ▼
┌─────────────────┐
│    MongoDB      │
│  (Anomalies)    │
└─────────────────┘
```

## 📡 API Endpoints

### POST /anomaly

**Endpoint principal** pour la détection d'anomalies.

**Request** :
```json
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

**Response** :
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

### POST /train

Entraîne les modèles sur des données historiques.

### GET /models/status

Statut des modèles (entraînés ou non).

## 🎯 Stratégie de Combinaison

Les deux modèles sont combinés pour une détection robuste :

1. **Isolation Forest** : Détecte les outliers statistiques
2. **Autoencoder** : Détecte les anomalies comportementales
3. **Score combiné** : Moyenne des deux scores
4. **Confidence** : Basée sur l'accord entre les deux modèles

**Avantages** :
- ✅ Réduction des faux positifs
- ✅ Détection plus robuste
- ✅ Complémentarité des approches

## 📈 Performance

| Opération | Temps | Notes |
|-----------|-------|-------|
| Isolation Forest (prédiction) | 10-50ms | Très rapide |
| Autoencoder (prédiction) | 50-200ms | Plus lent mais plus précis |
| Training (1000 samples) | 1-5 min | Selon données |
| TimescaleDB query (30 jours) | 50-200ms | Optimisé time-series |

## 🔧 Configuration

### Variables d'environnement

```env
# TimescaleDB
POSTGRES_HOST=timescaledb
POSTGRES_PORT=5432
POSTGRES_DB=safeops_anomalies
POSTGRES_USER=postgres
POSTGRES_PASSWORD=1234

# ML Configuration
ANOMALY_THRESHOLD=0.7
MODEL_SAVE_PATH=./models
LOG_LEVEL=INFO
```

### Paramètres des modèles

**Isolation Forest** :
- `contamination`: 0.1 (10% d'anomalies)
- `n_estimators`: 100 arbres

**Autoencoder** :
- `encoding_dim`: 32 (bottleneck)
- `epochs`: 50
- `batch_size`: 32

## 🚀 Déploiement

### Docker Compose

Le service est inclus dans `docker-compose.yml` :

```yaml
ml-service:
  build: ./ml-service
  ports:
    - "8085:8085"
  depends_on:
    - timescaledb
```

### Build

```bash
# Build l'image
docker build -t safeops-ml-service ./ml-service

# Run
docker run -p 8085:8085 \
  -e POSTGRES_HOST=timescaledb \
  safeops-ml-service
```

## ✅ Avantages de cette Architecture

1. **Séparation des responsabilités** :
   - Java : Orchestration, API, intégrations
   - Python : Algorithmes ML/DL spécialisés

2. **Performance** :
   - Python optimisé pour ML (NumPy, TensorFlow)
   - Java optimisé pour l'orchestration

3. **Scalabilité** :
   - ML Service peut être scalé indépendamment
   - TimescaleDB optimisé pour time-series

4. **Flexibilité** :
   - Facile d'ajouter de nouveaux algorithmes en Python
   - Fallback vers HuggingFace si ML Service indisponible

5. **Maintenabilité** :
   - Code ML isolé et testable
   - Mise à jour des modèles sans redémarrer Java

