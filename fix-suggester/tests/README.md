# Test Suite for FixSuggester Microservice

Cette suite de tests couvre tous les endpoints du service FixSuggester.

## Structure des Tests

### Fichiers de Test

- **`conftest.py`** : Configuration pytest et fixtures partagées
- **`test_fix_endpoints.py`** : Tests pour tous les endpoints de génération de fixes
- **`test_fix_integration.py`** : Tests d'intégration et workflows complets
- **`test_fix.py`** : Tests existants (conservés pour compatibilité)

## Endpoints Testés

### Fix Generation Endpoints (2/2) ✅

1. ✅ `POST /fix` - Générer un fix à partir de données de vulnérabilité
2. ✅ `POST /fix/{vuln_id}` - Générer un fix pour une vulnérabilité par ID

### Service Endpoints (2/2) ✅

1. ✅ `GET /health` - Health check
2. ✅ `GET /` - Informations du service

## Types de Vulnérabilités Testés

- ✅ **AWS_ACCESS_KEY** - Clés d'accès AWS hardcodées
- ✅ **GITHUB_TOKEN** - Tokens GitHub exposés
- ✅ **UNPINNED_ACTION** - Actions GitHub non épinglées
- ✅ **WRITE_ALL_PERMISSIONS** - Permissions excessives
- ✅ **CURL_PIPE_BASH** - Patterns curl|bash dangereux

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
# Tests des endpoints uniquement
pytest tests/test_fix_endpoints.py

# Tests d'intégration uniquement
pytest tests/test_fix_integration.py

# Tests existants
pytest tests/test_fix.py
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

- `client` : Client de test FastAPI
- `sample_vulnerability_data` : Données de vulnérabilité AWS_ACCESS_KEY
- `sample_vulnerability_github_token` : Données de vulnérabilité GITHUB_TOKEN
- `sample_vulnerability_unpinned_action` : Données de vulnérabilité UNPINNED_ACTION
- `sample_vulnerability_permissions` : Données de vulnérabilité WRITE_ALL_PERMISSIONS
- `sample_vulnerability_curl_bash` : Données de vulnérabilité CURL_PIPE_BASH

## Structure des Tests

### TestFixSuggesterEndpoints

Tests unitaires pour chaque endpoint :

- Health check
- Root endpoint
- Génération de fixes pour chaque type de vulnérabilité
- Gestion des erreurs
- Validation des structures de réponse

### TestFixSuggesterIntegration

Tests d'intégration :

- Workflows complets scan + fix
- Génération de fixes multiples
- Utilisation du contexte
- Intégration avec VulnDetector (mock)
- Gestion des erreurs

## Exemples de Tests

### Test de génération de fix

```python
def test_generate_fix_from_data_aws_key(self, client: TestClient, sample_vulnerability_data):
    response = client.post("/fix", json=sample_vulnerability_data)
    assert response.status_code == 200
    data = response.json()
    assert "fixedCode" in data
    assert "originalCode" in data
```

### Test de workflow complet

```python
def test_complete_workflow_scan_and_fix(self, client: TestClient):
    # Simuler vulnérabilité
    # Générer fix
    # Vérifier le résultat
```

### Test avec différents types

```python
def test_multiple_vulnerabilities_multiple_fixes(self, client: TestClient):
    # Générer fixes pour plusieurs vulnérabilités
    # Vérifier que chaque fix est approprié
```

## Validation des Fixes

Les tests vérifient :

- ✅ Structure de la réponse (originalCode, fixedCode, diff, explanation, remediation)
- ✅ Contenu approprié selon le type de vulnérabilité
- ✅ Format du diff
- ✅ Présence d'explications
- ✅ Cohérence des fixes

## Notes

- Les tests utilisent des données de test réalistes
- Les tests vérifient que les fixes sont appropriés pour chaque type de vulnérabilité
- Les tests d'intégration peuvent utiliser des mocks pour VulnDetector
- Les tests acceptent différents codes de statut selon l'implémentation

## Cas de Test Couverts

### Cas Normaux

- ✅ Génération de fix pour chaque type de vulnérabilité
- ✅ Génération de fix par ID
- ✅ Génération de fixes multiples
- ✅ Utilisation du contexte

### Cas d'Erreur

- ✅ Données invalides
- ✅ Données manquantes
- ✅ Règles inconnues
- ✅ Erreurs de service

### Cas d'Intégration

- ✅ Workflow complet scan + fix
- ✅ Intégration avec VulnDetector
- ✅ Génération de fixes en série
- ✅ Gestion des erreurs dans les workflows

