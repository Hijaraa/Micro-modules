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


## 📚 Documentation API

Une fois le service démarré, la documentation interactive est disponible sur :
- Swagger UI : `http://localhost:8000/docs`
- ReDoc : `http://localhost:8000/redoc`

## 🔧 Configuration

Le service charge automatiquement :
- **Modèle Log Surgeon SLM** : `sylvester-francis/log-surgeon-slm` (téléchargé depuis Hugging Face)
- **Analyseur comportemental** : `behavioral_analyzer.pkl` (cherché dans le répertoire parent )

## 📝 Notes

- Le premier démarrage peut prendre du temps car le modèle doit être téléchargé depuis Hugging Face
- Le modèle utilise CUDA si disponible, sinon CPU
- L'analyseur comportemental apprend de l'historique des jobs pour détecter les anomalies
