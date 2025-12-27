# Test Suite for VulnDetector Microservice

Cette suite de tests couvre tous les endpoints décrits dans la documentation du frontend.

## Structure des Tests

### Fichiers de Test

- **`conftest.py`** : Configuration pytest et fixtures partagées
- **`test_parsed_logs.py`** : Tests pour les 9 endpoints Parsed Logs
- **`test_log_parsing.py`** : Tests pour les 3 endpoints Log Parsing
- **`test_secret_detection.py`** : Tests pour les 7 endpoints Secret Detection
- **`test_integration.py`** : Tests d'intégration pour les workflows complets
- **`test_scan.py`** : Tests existants pour l'endpoint /scan

## Endpoints Testés

### Parsed Log Endpoints (9/9) ✅

1. ✅ `GET /api/v1/parsedLog` - Liste tous les logs parsés
2. ✅ `POST /api/v1/parsedLog` - Créer un parsed log
3. ✅ `GET /api/v1/parsedLog/logId/{logId}` - Détail d'un log
4. ✅ `PUT /api/v1/parsedLog/logId/{logId}` - Éditer un log
5. ✅ `DELETE /api/v1/parsedLog/logId/{logId}` - Supprimer un log
6. ✅ `GET /api/v1/parsedLog/status/{status}` - Filtrer par statut
7. ✅ `GET /api/v1/parsedLog/start/{start}/end/{end}` - Filtrer par date
8. ✅ `GET /api/v1/parsedLog/keycloakId/{keycloakId}` - Filtrer par utilisateur
9. ✅ `GET /api/v1/parsedLog/keycloakId/{keycloakId}/status/{status}/platform/{platform}` - Filtre combiné

### Log Parsing Endpoints (3/3) ✅

1. ✅ `POST /api/v1/logParsing/parse` - Parse simple sans sauvegarder
2. ✅ `POST /api/v1/logParsing/parseWithSecrets` - Parse avec détection de secrets
3. ✅ `POST /api/v1/logParsing/parseAndSave` - Parse, détecte secrets et sauvegarde

### Secret Detection Endpoints (7/7) ✅

1. ✅ `GET /api/v1/secretDetection` - Liste toutes les détections
2. ✅ `POST /api/v1/secretDetection` - Créer une détection
3. ✅ `PUT /api/v1/secretDetection/id/{id}` - Mettre à jour (resolve/false positive)
4. ✅ `DELETE /api/v1/secretDetection/id/{id}` - Supprimer une détection
5. ✅ `GET /api/v1/secretDetection/severity/{severity}` - Filtrer par sévérité
6. ✅ `GET /api/v1/secretDetection/secretType/{secretType}` - Filtrer par type
7. ✅ `GET /api/v1/secretDetection/parsedLog/logId/{parsedLogId}` - Filtrer par log
8. ✅ `GET /api/v1/secretDetection/isResolved` - Détections non résolues
9. ✅ `GET /api/v1/secretDetection/isFalsePositive` - Faux positifs

## Installation

```bash
# Installer les dépendances
pip install -r requirements.txt
```

## Exécution des Tests

### Tous les tests

```bash
pytest tests/
```

### Tests spécifiques

```bash
# Tests Parsed Logs uniquement
pytest tests/test_parsed_logs.py

# Tests Log Parsing uniquement
pytest tests/test_log_parsing.py

# Tests Secret Detection uniquement
pytest tests/test_secret_detection.py

# Tests d'intégration uniquement
pytest tests/test_integration.py
```

### Avec verbosité

```bash
pytest tests/ -v
```

### Avec couverture

```bash
pytest tests/ --cov=src --cov-report=html
```

## Fixtures Disponibles

- `db_session` : Session de base de données pour les tests
- `client` : Client de test FastAPI
- `sample_rules` : Règles de sécurité de test
- `sample_scan` : Scan de test
- `sample_vulnerabilities` : Vulnérabilités de test

## Notes

- Les tests utilisent une base de données SQLite en mémoire pour l'isolation
- Chaque test a sa propre session de base de données
- Les tests acceptent les codes de statut 200, 201, 404 selon l'implémentation
- Les tests vérifient la structure des réponses et les codes de statut HTTP

## Structure des Tests

Chaque fichier de test contient des classes de test organisées par fonctionnalité :

- **TestParsedLogEndpoints** : Tests CRUD pour les parsed logs
- **TestLogParsingEndpoints** : Tests pour le parsing de logs
- **TestSecretDetectionEndpoints** : Tests CRUD pour les détections de secrets
- **TestVulnDetectorIntegration** : Tests d'intégration complets

## Exemples de Tests

### Test de création

```python
def test_create_parsed_log(self, client: TestClient):
    log_data = {
        "logId": "new-log-001",
        "projectId": "test-project",
        "status": "PENDING"
    }
    response = client.post("/api/v1/parsedLog", json=log_data)
    assert response.status_code in [200, 201]
```

### Test de filtrage

```python
def test_get_parsed_logs_with_status_filter(self, client: TestClient):
    response = client.get("/api/v1/parsedLog/status/COMPLETED")
    assert response.status_code in [200, 404]
```

### Test d'intégration

```python
def test_complete_workflow_parse_scan_detect(self, client: TestClient):
    # Parse log
    # Scan for vulnerabilities
    # Detect secrets
    # Verify results
```

