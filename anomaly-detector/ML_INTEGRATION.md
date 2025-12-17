# 🤖 Intégration ML/DL - AnomalyDetector

## 📊 Architecture

Le microservice AnomalyDetector utilise maintenant **deux services** :

1. **Service Java (AnomalyDetector)** : Orchestration, API REST, RabbitMQ
2. **Service Python (ML Service)** : Algorithmes ML/DL réels

```
ParsedLog (RabbitMQ) 
    ↓
AnomalyDetector (Java)
    ↓ HTTP REST
ML Service (Python)
    ├── Isolation Forest (Scikit-learn)
    ├── Autoencoder (TensorFlow/Keras)
    └── TimescaleDB (Time-series storage)
    ↓
Anomaly Result → MongoDB (Java)
```

## 🔬 Algorithmes ML/DL Implémentés

### 1. Isolation Forest (Scikit-learn)

**Type** : Unsupervised Learning  
**Bibliothèque** : scikit-learn  
**Principe** : Détecte les anomalies en isolant les points anormaux dans un espace de features

**Avantages** :
- ✅ Rapide sur grandes données
- ✅ Pas besoin de labels
- ✅ Efficace pour détecter les outliers

**Configuration** :
- `contamination`: 0.1 (10% d'anomalies attendues)
- `n_estimators`: 100 arbres
- Features : 8 dimensions (duration, errors, warnings, etc.)

### 2. Autoencoder (Deep Learning)

**Type** : Neural Network (Unsupervised)  
**Bibliothèque** : TensorFlow/Keras  
**Architecture** :
```
Input (8) → Dense(64, ReLU) → Dense(32, ReLU) [Bottleneck]
         → Dense(64, ReLU) → Output(8, Linear)
```

**Principe** : 
- Apprend à reconstruire les patterns normaux
- Les anomalies ont une erreur de reconstruction élevée
- Threshold basé sur le 95ème percentile

**Avantages** :
- ✅ Capture des patterns complexes et non-linéaires
- ✅ Détection comportementale avancée
- ✅ Apprend automatiquement les features

## 🗄️ TimescaleDB

**Rôle** : Stockage time-series pour l'historique

**Tables** :
1. `pipeline_metrics` (Hypertable) : Métriques des pipelines
2. `anomaly_detections` (Hypertable) : Résultats de détection

**Avantages** :
- ✅ Optimisé pour les requeries time-series
- ✅ Compression automatique
- ✅ Requêtes rapides sur l'historique

## 🔄 Flux de Données

### 1. Réception d'un log parsé

```java
// AnomalyDetectionConsumer (Java)
@RabbitListener(queues = "logs.parsed")
public void consumeParsedLog(ParsedLog parsedLog) {
    detectionService.detectAnomalies(parsedLog)
        .subscribe(...);
}
```

### 2. Appel au service Python ML

```java
// MLServiceClient (Java)
Mono<Map> result = webClient.post()
    .uri("/anomaly")
    .bodyValue(request)
    .retrieve()
    .bodyToMono(Map.class);
```

### 3. Traitement ML dans Python

```python
# ML Service (Python)
@app.post("/anomaly")
async def detect_anomaly(request: AnomalyRequest):
    # 1. Isolation Forest
    if_result = await isolation_forest.predict(features)
    
    # 2. Autoencoder
    ae_result = await autoencoder.predict(features)
    
    # 3. Combiner les résultats
    combined_score = (if_result + ae_result) / 2
    
    # 4. Stocker dans TimescaleDB
    await timescale_client.store_detection_result(...)
    
    return result
```

### 4. Sauvegarde dans MongoDB (Java)

```java
// AnomalyDetectionService (Java)
if (!anomalies.isEmpty()) {
    anomalyRepository.saveAll(anomalies).subscribe(...);
}
```

## 📡 API Endpoints

### POST /anomaly (Python ML Service)

**Request** :
```json
{
  "log_id": "log-123",
  "project_id": "project-456",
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
    "High error count detected."
  ]
}
```

## 🚀 Démarrage

### 1. Démarrer TimescaleDB et ML Service

```bash
docker-compose up -d timescaledb ml-service
```

### 2. Entraîner les modèles (première fois)

```bash
curl -X POST http://localhost:8085/train \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "project-456",
    "historical_days": 30,
    "model_type": "both"
  }'
```

### 3. Démarrer AnomalyDetector (Java)

```bash
docker-compose up -d anomaly-detector
```

## 🔧 Configuration

### Variables d'environnement

**ML Service (Python)** :
```env
POSTGRES_HOST=timescaledb
POSTGRES_PORT=5432
POSTGRES_DB=safeops_anomalies
POSTGRES_USER=postgres
POSTGRES_PASSWORD=1234
ANOMALY_THRESHOLD=0.7
```

**AnomalyDetector (Java)** :
```yaml
ml:
  service:
    base-url: http://ml-service:8085
    enabled: true
```

## 📊 Features Extraites

Les 8 features utilisées par les modèles ML :

1. `duration_seconds` : Durée d'exécution
2. `error_count` : Nombre d'erreurs
3. `warning_count` : Nombre de warnings
4. `download_size_bytes` : Taille des téléchargements
5. `network_calls_count` : Nombre d'appels réseau
6. `step_count` : Nombre d'étapes
7. `cpu_usage_percent` : Utilisation CPU
8. `memory_usage_bytes` : Utilisation mémoire

## 🎯 Avantages de cette Architecture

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

## 🔄 Fallback Strategy

Si le ML Service Python est indisponible :

1. Le service Java détecte l'erreur
2. Utilise HuggingFace API comme fallback
3. Continue à fonctionner avec détection basique

## 📈 Performance

- **Isolation Forest** : ~10-50ms par prédiction
- **Autoencoder** : ~50-200ms par prédiction
- **Total** : ~60-250ms par détection
- **Training** : 1-5 minutes (selon données)

## ✅ Checklist

- [x] Service Python ML créé avec FastAPI
- [x] Isolation Forest implémenté
- [x] Autoencoder implémenté
- [x] TimescaleDB intégré
- [x] Service Java modifié pour appeler Python
- [x] Docker-compose mis à jour
- [x] API REST `/anomaly` fonctionnelle
- [x] Training endpoint `/train` disponible

