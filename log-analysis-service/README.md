# SafeOps Log Analysis Service

Microservice FastAPI pour l'analyse des logs CI/CD avec Log Surgeon SLM.

## 🎯 Fonctionnalités

- ✅ Analyse détaillée des logs CI/CD bruts (GitHub Actions, GitLab CI, Jenkins)
- ✅ Extraction des causes racines avec Log Surgeon SLM
- ✅ Classification des erreurs (8 catégories)
- ✅ Suggestions de correction structurées
- ✅ Détection d'exécutions inhabituelles
- ✅ Analyse comportementale (changements de comportement, délais anormaux)
- ✅ Apprentissage de l'historique pour identifier les écarts

## 📋 Prérequis

- Python 3.8+
- CUDA (optionnel, pour l'accélération GPU)
- Fichier `behavioral_analyzer.pkl` (optionnel, sera créé automatiquement s'il n'existe pas)

## Installer les dépendances dans .venv
Depuis la racine du projet (SafeOps-LogMiner) avec ton venv déjà actif (.venv) :

cd C:\Users\hp\Videos\SafeOps-LogMiner

# activer si besoin
& .\.venv\Scripts\Activate.ps1

# aller dans le dossier du service
cd log-analysis-service

# installer les dépendances
pip install -r requirements-windows.txt



## 📡 Endpoints

### `GET /`
Endpoint de santé basique.

**Réponse** :
```json
{
  "service": "SafeOps Log Analysis API",
  "status": "running",
  "model_loaded": true,
  "analyzer_loaded": true,
  "version": "1.0.0"
}
```

### `GET /health`
Vérification de santé détaillée.

**Réponse** :
```json
{
  "status": "healthy",
  "model_loaded": true,
  "analyzer_loaded": true
}
```

### `POST /analyze`
Analyse un log CI/CD et détecte les anomalies.

**Corps de la requête** :
```json
{
  "log_content": "ERROR: npm install failed\nnpm ERR! code ENOTFOUND",
  "job_id": "job-123",
  "platform": "GitHub Actions",
  "timestamp": "2024-01-15T10:00:00Z",
  "pipeline_name": "test-pipeline"
}
```

**Paramètres** :
- `log_content` (requis) : Contenu brut du log CI/CD
- `job_id` (requis) : Identifiant unique du job/pipeline
- `platform` (optionnel) : Plateforme CI/CD
- `timestamp` (optionnel) : Timestamp de l'exécution
- `pipeline_name` (optionnel) : Nom du pipeline

**Réponse** :
```json
{
  "is_anomaly": true,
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
    "is_anomaly": false,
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
    "has_failure": true
  },
  "job_info": {
    "job_id": "job-123",
    "timestamp": "2024-01-15T10:00:00Z"
  }
}
```

## 🧪 Test avec curl

```bash
curl -X POST "http://localhost:8000/analyze" \
  -H "Content-Type: application/json" \
  -d '{
    "log_content": "ERROR: npm install failed\nnpm ERR! code ENOTFOUND",
    "job_id": "test-job-001"
  }'
```

## 📚 Documentation API

Une fois le service démarré, la documentation interactive est disponible sur :
- Swagger UI : `http://localhost:8000/docs`
- ReDoc : `http://localhost:8000/redoc`

## 🔧 Configuration

Le service charge automatiquement :
- **Modèle Log Surgeon SLM** : `sylvester-francis/log-surgeon-slm` (téléchargé depuis Hugging Face)
- **Analyseur comportemental** : `behavioral_analyzer.pkl` (cherché dans le répertoire parent ou actuel)

## 📝 Notes

- Le premier démarrage peut prendre du temps car le modèle doit être téléchargé depuis Hugging Face
- Le modèle utilise CUDA si disponible, sinon CPU
- L'analyseur comportemental apprend de l'historique des jobs pour détecter les anomalies

## 🐳 Docker (optionnel)

Pour containeriser le service, créer un `Dockerfile` :

```dockerfile
FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## 📄 Licence

MIT

