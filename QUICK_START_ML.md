# 🚀 Quick Start - ML Service Integration

## ✅ Ce qui a été créé

### 1. Service Python ML (`ml-service/`)

**Algorithmes implémentés** :
- ✅ **Isolation Forest** (Scikit-learn) : Détection d'anomalies statistiques
- ✅ **Autoencoder** (TensorFlow/Keras) : Deep Learning pour détection comportementale
- ✅ **TimescaleDB** : Stockage time-series optimisé

**Structure** :
```
ml-service/
├── src/
│   ├── main.py                    # FastAPI application
│   └── api/
│       ├── anomaly_detector.py   # Service principal
│       ├── models/
│       │   ├── isolation_forest_model.py
│       │   └── autoencoder_model.py
│       └── database/
│           └── timescale_client.py
├── requirements.txt
├── Dockerfile
└── README.md
```

### 2. Intégration Java

**Fichiers modifiés/ajoutés** :
- ✅ `MLServiceClient.java` : Client HTTP pour appeler le service Python
- ✅ `MLServiceConfig.java` : Configuration du service ML
- ✅ `AnomalyDetectionService.java` : Modifié pour utiliser ML Service
- ✅ `application.yml` : Configuration ML Service ajoutée

### 3. Docker Compose

**Services ajoutés** :
- ✅ **TimescaleDB** (port 5434) : Base de données time-series
- ✅ **ml-service** (port 8085) : Service Python ML

## 🏃 Démarrage Rapide

### 1. Démarrer l'infrastructure

```bash
# Démarrer TimescaleDB et ML Service
docker-compose up -d timescaledb ml-service

# Vérifier qu'ils sont démarrés
docker-compose ps
```

### 2. Vérifier le ML Service

```bash
# Health check
curl http://localhost:8085/health

# Statut des modèles
curl http://localhost:8085/models/status
```

### 3. Entraîner les modèles (première fois)

```bash
curl -X POST http://localhost:8085/train \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "test-project",
    "historical_days": 30,
    "model_type": "both"
  }'
```

**Note** : Si vous n'avez pas encore de données historiques, les modèles s'entraîneront automatiquement lors de la première détection.

### 4. Tester la détection

```bash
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
    },
    "use_deep_learning": true,
    "use_isolation_forest": true
  }'
```

### 5. Démarrer AnomalyDetector (Java)

```bash
docker-compose up -d anomaly-detector

# Vérifier les logs
docker-compose logs -f anomaly-detector
```

## 🔄 Flux Complet

```
1. LogParser → RabbitMQ (logs.parsed)
2. AnomalyDetector (Java) → Consomme le message
3. AnomalyDetector → Appelle ML Service (Python) via HTTP
4. ML Service → Isolation Forest + Autoencoder
5. ML Service → TimescaleDB (stocke métriques)
6. ML Service → Retourne résultat à Java
7. AnomalyDetector → Sauvegarde dans MongoDB
```

## 📊 Vérification

### Vérifier que tout fonctionne

```bash
# 1. Services démarrés
docker-compose ps

# 2. ML Service répond
curl http://localhost:8085/health

# 3. AnomalyDetector répond
curl http://localhost:8084/actuator/health

# 4. Test via AnomalyDetector
curl -X POST http://localhost:8084/api/anomalies/detect \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "test-123",
    "projectId": "test-project",
    "rawLog": "Test log",
    "durationSeconds": 300,
    "errorCount": 5
  }'
```

## 🐛 Dépannage

### ML Service ne démarre pas

```bash
# Vérifier les logs
docker-compose logs ml-service

# Vérifier TimescaleDB
docker-compose logs timescaledb

# Rebuild
docker-compose build ml-service
docker-compose up -d ml-service
```

### Erreur de connexion TimescaleDB

Vérifier que TimescaleDB est démarré :
```bash
docker-compose ps timescaledb
```

### Modèles non entraînés

Les modèles s'entraîneront automatiquement lors de la première détection si vous avez des données historiques. Sinon, entraînez-les manuellement avec `/train`.

## 📚 Documentation

- **ML Service** : `ml-service/README.md`
- **Intégration** : `anomaly-detector/ML_INTEGRATION.md`
- **Docker Compose** : `docker-compose.README.md`

## ✅ Checklist Finale

- [ ] TimescaleDB démarré et accessible
- [ ] ML Service démarré (port 8085)
- [ ] Health check ML Service OK
- [ ] Modèles entraînés (ou prêts à l'être)
- [ ] AnomalyDetector démarré (port 8084)
- [ ] Test de détection fonctionne
- [ ] Logs parsés sont traités automatiquement

**Tout est prêt ! 🎉**

