# 📚 Guide Swagger - SafeOps Log Analysis API

## 🚀 Accès à Swagger UI

Une fois le service démarré, accédez à la documentation interactive Swagger :

### URL principale :
```
http://localhost:8000/docs
```

### Alternative (ReDoc) :
```
http://localhost:8000/redoc
```

## 📋 Fonctionnalités Swagger

### 1. **Documentation Interactive**
- Voir tous les endpoints disponibles
- Comprendre les paramètres requis et optionnels
- Voir les exemples de requêtes et réponses

### 2. **Tester les APIs directement**
- Cliquez sur un endpoint pour l'étendre
- Cliquez sur "Try it out"
- Remplissez les champs avec vos données
- Cliquez sur "Execute" pour envoyer la requête
- Voir la réponse en temps réel

### 3. **Schéma OpenAPI**
- Accédez au schéma JSON : `http://localhost:8000/openapi.json`
- Utilisable pour générer des clients API dans différents langages

## 🧪 Exemple de Test dans Swagger

### Test de l'endpoint `/analyze`

1. Ouvrez `http://localhost:8000/docs`
2. Trouvez l'endpoint `POST /analyze` dans la section "analysis"
3. Cliquez sur "Try it out"
4. Remplissez le formulaire avec :

```json
{
  "log_content": "ERROR: npm install failed\nnpm ERR! code ENOTFOUND",
  "job_id": "test-001",
  "platform": "GitHub Actions",
  "timestamp": "2024-01-15T10:00:00Z",
  "pipeline_name": "test-pipeline"
}
```

5. Cliquez sur "Execute"
6. Voir la réponse avec les résultats de l'analyse

## 📖 Endpoints Disponibles

### Health Endpoints
- **GET /** - Statut basique du service
- **GET /health** - Vérification de santé détaillée

### Analysis Endpoints
- **POST /analyze** - Analyse un log CI/CD et détecte les anomalies

## 💡 Conseils

- Les exemples sont pré-remplis dans Swagger, vous pouvez les modifier
- Utilisez le bouton "Clear" pour effacer les champs
- La réponse inclut un schéma JSON que vous pouvez copier
- Les erreurs sont affichées directement dans l'interface

## 🔍 Structure de la Réponse

Quand vous testez `/analyze`, vous recevrez :

```json
{
  "is_anomaly": true,
  "anomaly_score": 0.85,
  "diagnostic": {
    "classification": "NETWORK_ERROR",
    "root_cause": "...",
    "severity": "high",
    "fix_suggestions": [...]
  },
  "behavioral_analysis": {...},
  "metrics": {...},
  "job_info": {...}
}
```

## 🎯 Avantages de Swagger

✅ **Pas besoin de code** : Testez directement depuis le navigateur
✅ **Documentation à jour** : Toujours synchronisée avec le code
✅ **Exemples inclus** : Comprendre rapidement comment utiliser l'API
✅ **Validation automatique** : Les erreurs sont détectées avant l'envoi

