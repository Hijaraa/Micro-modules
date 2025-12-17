# 🎯 SafeOps Anomaly Detector

Microservice AI/ML pour la détection d'anomalies dans les logs CI/CD avec intégration HuggingFace.

## 🚀 Fonctionnalités

- ✅ **Détection ML avec HuggingFace** : Utilisation de modèles pré-entraînés pour la classification et détection d'anomalies
- ✅ **Analyse statistique** : Détection d'outliers basée sur l'historique (Z-score)
- ✅ **Multi-features** : Analyse de durée, erreurs, téléchargements, ressources, etc.
- ✅ **RabbitMQ Integration** : Consommation automatique des logs parsés
- ✅ **REST API** : Endpoints pour détection manuelle et consultation
- ✅ **MongoDB Storage** : Stockage des anomalies détectées

## 📋 Prérequis

- Java 17+
- Maven 3.8+
- MongoDB 7.0+
- RabbitMQ 3.12+
- Token HuggingFace (optionnel mais recommandé)

## 🔧 Configuration

### Variables d'environnement

```bash
# MongoDB
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_DATABASE=safeops_anomalies

# RabbitMQ
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USERNAME=guest
RABBITMQ_PASSWORD=guest

# HuggingFace (obtenir sur https://huggingface.co/settings/tokens)
HUGGINGFACE_TOKEN=votre_token_ici

# Anomaly Detection
ANOMALY_THRESHOLD=0.7
MIN_CONFIDENCE=0.8

# Server
SERVER_PORT=8084
```

## 🏃 Démarrage

```bash
# Build
mvn clean install

# Run
mvn spring-boot:run
```

## 📡 API Endpoints

### Détection d'anomalies

```http
POST /api/anomalies/detect
Content-Type: application/json

{
  "logId": "log-123",
  "projectId": "project-456",
  "rawLog": "...",
  "durationSeconds": 120,
  "errorCount": 5,
  ...
}
```

### Consultation

```http
GET /api/anomalies/{id}                    # Get anomaly by ID
GET /api/anomalies/project/{projectId}     # Get all anomalies for project
GET /api/anomalies/log/{logId}             # Get anomalies for a log
GET /api/anomalies/severity/{severity}     # Get by severity (INFO, WARNING, CRITICAL)
GET /api/anomalies/unresolved              # Get all unresolved
PUT /api/anomalies/{id}/resolve            # Mark as resolved
```

## 🤖 Modèles HuggingFace

Le service utilise par défaut :
- **microsoft/DialoGPT-medium** : Pour la détection d'anomalies textuelles
- **distilbert-base-uncased** : Fallback pour classification
- **distilbert-base-uncased-finetuned-sst-2-english** : Classification de logs

Vous pouvez modifier les modèles dans `application.yml` :

```yaml
huggingface:
  models:
    anomaly-detection:
      model-id: votre-modele-huggingface
```

## 🔄 Flux de données

```
LogParser → RabbitMQ (logs.parsed) → AnomalyDetector → MongoDB (anomalies)
                                                      → RabbitMQ (anomalies.detected)
```

## 📊 Types d'anomalies détectées

- **TEMPORAL** : Durée anormale d'exécution
- **STATISTICAL** : Valeurs hors normes statistiques
- **BEHAVIORAL** : Changements de comportement
- **SECURITY** : Anomalies liées à la sécurité
- **PERFORMANCE** : Dégradation de performance
- **RESOURCE** : Utilisation anormale de ressources

## 🎯 Niveaux de sévérité

- **INFO** : Score 0.5 - 0.7
- **WARNING** : Score 0.7 - 0.9
- **CRITICAL** : Score > 0.9

## 📚 Documentation Swagger

Une fois démarré, accédez à :
- Swagger UI : `http://localhost:8084/swagger-ui.html`
- API Docs : `http://localhost:8084/api-docs`

## 🔍 Monitoring

- Health : `http://localhost:8084/actuator/health`
- Metrics : `http://localhost:8084/actuator/metrics`
- Prometheus : `http://localhost:8084/actuator/prometheus`

