# 🎯 Guide d'Implémentation - Anomaly Detector Microservice

## 📊 Répartition des Tâches pour le MEMBRE 5

### ✅ Microservice : AnomalyDetector (Complet)

**Difficulté : ⭐⭐⭐ (Moyenne)**  
**Stack : Spring Boot + Java + HuggingFace API + MongoDB + RabbitMQ**

---

## 🏗️ Structure Créée

```
anomaly-detector/
├── pom.xml                                    # ✅ Dépendances Maven
├── README.md                                  # ✅ Documentation
├── src/
│   ├── main/
│   │   ├── java/com/safeops/anomalydetector/
│   │   │   ├── AnomalyDetectorApplication.java    # ✅ Main class
│   │   │   ├── config/
│   │   │   │   ├── HuggingFaceConfig.java         # ✅ Configuration HuggingFace
│   │   │   │   ├── AnomalyConfig.java             # ✅ Configuration détection
│   │   │   │   └── WebClientConfig.java           # ✅ WebClient pour API calls
│   │   │   ├── model/
│   │   │   │   ├── Anomaly.java                   # ✅ Modèle d'anomalie
│   │   │   │   ├── DetectionResult.java           # ✅ Résultat de détection
│   │   │   │   └── ParsedLog.java                 # ✅ Log parsé reçu
│   │   │   ├── repository/
│   │   │   │   └── AnomalyRepository.java         # ✅ Repository MongoDB
│   │   │   ├── service/
│   │   │   │   ├── HuggingFaceService.java        # ✅ Service HuggingFace API
│   │   │   │   ├── AnomalyDetectionService.java   # ✅ Service principal
│   │   │   │   └── StatisticalAnalysisService.java # ✅ Analyse statistique
│   │   │   ├── controller/
│   │   │   │   └── AnomalyController.java         # ✅ REST API
│   │   │   └── consumer/
│   │   │       └── AnomalyDetectionConsumer.java  # ✅ RabbitMQ Consumer
│   │   └── resources/
│   │       └── application.yml                    # ✅ Configuration
│   └── test/
└── IMPLEMENTATION_GUIDE.md                        # ✅ Ce guide
```

---

## 🚀 Tâches à Compléter (Priorité)

### 1. **Configuration HuggingFace Token** (URGENT)

**Fichier :** `application.yml` ou variables d'environnement

```bash
# Obtenir un token sur https://huggingface.co/settings/tokens
export HUGGINGFACE_TOKEN=votre_token_ici
```

**Action :**
- Créer un compte HuggingFace
- Générer un token API
- L'ajouter dans les variables d'environnement ou `application.yml`

---

### 2. **Tests Locaux** (Semaine 1)

**Objectifs :**
- ✅ Tester la connexion HuggingFace API
- ✅ Tester la détection sur un log simple
- ✅ Vérifier l'intégration RabbitMQ

**Commandes :**
```bash
# Build
mvn clean install

# Run
mvn spring-boot:run

# Test API
curl -X POST http://localhost:8084/api/anomalies/detect \
  -H "Content-Type: application/json" \
  -d '{
    "logId": "test-123",
    "projectId": "test-project",
    "rawLog": "Error: Failed to build",
    "durationSeconds": 300,
    "errorCount": 5
  }'
```

---

### 3. **Amélioration des Modèles HuggingFace** (Semaine 2)

**Recherche de modèles adaptés :**

Chercher sur HuggingFace des modèles pour :
- **Anomaly Detection** : Rechercher "anomaly detection", "outlier detection"
- **Log Classification** : Rechercher "log classification", "system logs"
- **Time Series** : Rechercher "time series anomaly"

**Modèles suggérés à tester :**
- `microsoft/DialoGPT-medium` (actuel)
- `distilbert-base-uncased` (fallback)
- `facebook/prophet` (time series)

**Action :**
- Explorer https://huggingface.co/models
- Tester différents modèles
- Mettre à jour `application.yml` avec les meilleurs modèles

---

### 4. **Feature Engineering Avancé** (Semaine 2-3)

**Améliorer l'extraction de features :**

Fichier : `AnomalyDetectionService.extractLogText()`

**Features à extraire :**
- Patterns d'erreurs récurrents
- Séquences d'actions suspectes
- Fréquence de certains événements
- Corrélations entre features

**Action :**
- Enrichir `ParsedLog` avec plus de métadonnées
- Améliorer l'extraction de texte pour HuggingFace
- Ajouter des features calculées

---

### 5. **Amélioration de l'Analyse Statistique** (Semaine 3)

**Fichier :** `StatisticalAnalysisService.java`

**Améliorations possibles :**
- Utiliser TimescaleDB pour time-series (comme prévu initialement)
- Implémenter Isolation Forest localement
- Ajouter des tests de normalité
- Détection de changements de tendance

**Action :**
- Implémenter des algorithmes statistiques plus avancés
- Utiliser Apache Commons Math pour plus de tests

---

### 6. **Alerting System** (Semaine 3-4)

**Créer un système d'alertes :**

**Nouveau fichier :** `service/AlertService.java`

**Fonctionnalités :**
- Envoyer des alertes via RabbitMQ (queue `anomalies.alerts`)
- Webhook notifications
- Email alerts (optionnel)
- Dashboard WebSocket pour alertes temps réel

**Action :**
- Créer `AlertService`
- Configurer les queues RabbitMQ
- Intégrer avec le frontend pour notifications

---

### 7. **Model Management** (Semaine 4-5)

**Gérer plusieurs modèles :**

**Nouveau fichier :** `service/ModelManagementService.java`

**Fonctionnalités :**
- A/B testing entre modèles
- Versioning des modèles
- Performance tracking
- Auto-switch si un modèle performe mieux

**Action :**
- Créer un système de tracking de performance
- Implémenter le versioning
- Ajouter des métriques Prometheus

---

### 8. **Optimisation Performance** (Semaine 5-6)

**Optimisations :**
- Caching des résultats HuggingFace
- Batch processing pour plusieurs logs
- Async processing amélioré
- Connection pooling pour HuggingFace API

**Action :**
- Ajouter Redis pour cache
- Optimiser les appels API
- Paralléliser le traitement

---

### 9. **Tests Unitaires & Intégration** (Semaine 6)

**Créer des tests :**

**Fichiers à créer :**
- `service/HuggingFaceServiceTest.java`
- `service/AnomalyDetectionServiceTest.java`
- `controller/AnomalyControllerTest.java`
- `consumer/AnomalyDetectionConsumerTest.java`

**Action :**
- Écrire des tests unitaires
- Tests d'intégration avec MongoDB
- Tests avec Mock HuggingFace API

---

## 🔗 Intégration avec les Autres Microservices

### 1. **LogParser → AnomalyDetector**

**Queue RabbitMQ :** `logs.parsed`

**Format du message :**
```json
{
  "id": "log-123",
  "logId": "log-123",
  "projectId": "project-456",
  "rawLog": "...",
  "durationSeconds": 120,
  "errorCount": 2,
  ...
}
```

**Action :**
- Vérifier que LogParser envoie bien sur cette queue
- Tester la réception des messages

---

### 2. **AnomalyDetector → ReportGenerator**

**Queue RabbitMQ :** `anomalies.detected`

**Format du message :**
```json
{
  "logId": "log-123",
  "projectId": "project-456",
  "hasAnomalies": true,
  "anomalyCount": 3,
  "overallAnomalyScore": 0.85,
  ...
}
```

**Action :**
- Implémenter l'envoi sur cette queue dans `AnomalyDetectionService`
- Vérifier que ReportGenerator consomme cette queue

---

### 3. **API Gateway**

**Route à ajouter dans API Gateway :**

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: anomaly-detector
          uri: lb://anomaly-detector
          predicates:
            - Path=/api/anomalies/**
```

**Action :**
- Ajouter la route dans API Gateway
- Tester l'accès via Gateway

---

## 📊 Métriques à Suivre

### Prometheus Metrics

Ajouter dans `AnomalyDetectionService` :

```java
@Autowired
private MeterRegistry meterRegistry;

// Dans detectAnomalies()
meterRegistry.counter("anomalies.detected", 
    "severity", severity.name()).increment();
meterRegistry.timer("anomaly.detection.duration")
    .record(processingTime, TimeUnit.MILLISECONDS);
```

---

## 🐛 Dépannage

### Problème : HuggingFace API timeout

**Solution :**
- Vérifier le token
- Augmenter `huggingface.api.timeout` dans `application.yml`
- Vérifier la connexion internet

### Problème : RabbitMQ connection failed

**Solution :**
- Vérifier que RabbitMQ est démarré
- Vérifier les credentials dans `application.yml`
- Vérifier que la queue `logs.parsed` existe

### Problème : MongoDB connection failed

**Solution :**
- Vérifier que MongoDB est démarré
- Vérifier les credentials
- Vérifier que la base de données existe

---

## 📚 Ressources

- [HuggingFace API Docs](https://huggingface.co/docs/api-inference/index)
- [HuggingFace Models](https://huggingface.co/models)
- [Spring WebFlux](https://docs.spring.io/spring-framework/reference/web/webflux.html)
- [RabbitMQ Spring](https://spring.io/guides/gs/messaging-rabbitmq/)

---

## ✅ Checklist de Démarrage

- [ ] Token HuggingFace configuré
- [ ] MongoDB démarré et accessible
- [ ] RabbitMQ démarré et accessible
- [ ] Build Maven réussi (`mvn clean install`)
- [ ] Application démarre sans erreur
- [ ] Test API `/api/anomalies/detect` fonctionne
- [ ] Consumer RabbitMQ reçoit les messages
- [ ] Anomalies sauvegardées dans MongoDB
- [ ] Swagger UI accessible (`/swagger-ui.html`)
- [ ] Actuator health check OK (`/actuator/health`)

---

**Bon développement ! 🚀**

