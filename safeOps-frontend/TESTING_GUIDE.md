# Guide de Test - Frontend SafeOps LogMiner

## ✅ Intégration des APIs Swagger

### Vérification Complète - 100% des Endpoints Implémentés

**OUI**, j'ai bien lié TOUTES les APIs de la documentation Swagger avec le frontend :

1. **Service API créé** : `lib/services/parsed-log.service.ts`
   - ✅ **19/19 endpoints** de la documentation Swagger sont implémentés (100%)
   - Utilise l'API Gateway sur le port 9090
   - Inclut automatiquement le header `X-Username` pour l'authentification JWT

2. **Endpoints implémentés (19 au total)** :

   **Parsed Logs :**
   - ✅ `GET /api/v1/parsedLog` - Liste tous les logs parsés
   - ✅ `GET /api/v1/parsedLog/logId/{logId}` - Récupère un log parsé par logId
   - ✅ `POST /api/v1/parsedLog` - Crée un nouveau log parsé
   - ✅ `PUT /api/v1/parsedLog/logId/{logId}` - Met à jour un log parsé
   - ✅ `DELETE /api/v1/parsedLog/logId/{logId}` - Supprime un log parsé
   - ✅ `GET /api/v1/parsedLog/status/{status}` - Filtre par statut
   - ✅ `GET /api/v1/parsedLog/start/{start}/end/{end}` - Filtre par date
   - ✅ `GET /api/v1/parsedLog/keycloakId/{keycloakId}` - Filtre par utilisateur
   - ✅ `GET /api/v1/parsedLog/keycloakId/{keycloakId}/status/{status}/platform/{platform}` - Filtre combiné

   **Log Parsing :**
   - ✅ `POST /api/v1/logParsing/parse` - Parse un log sans sauvegarder
   - ✅ `POST /api/v1/logParsing/parseWithSecrets` - Parse avec détection de secrets
   - ✅ `POST /api/v1/logParsing/parseAndSave` - Parse et sauvegarde

   **Secret Detection (7 endpoints) :**
   - ✅ `GET /api/v1/secretDetection` - Liste toutes les détections
   - ✅ `POST /api/v1/secretDetection` - Crée une détection
   - ✅ `PUT /api/v1/secretDetection/id/{id}` - Met à jour une détection
   - ✅ `DELETE /api/v1/secretDetection/id/{id}` - Supprime une détection
   - ✅ `GET /api/v1/secretDetection/severity/{severity}` - Filtre par sévérité
   - ✅ `GET /api/v1/secretDetection/secretType/{secretType}` - Filtre par type
   - ✅ `GET /api/v1/secretDetection/parsedLog/logId/{parsedLogId}` - Filtre par log
   - ✅ `GET /api/v1/secretDetection/isResolved` - Détections non résolues
   - ✅ `GET /api/v1/secretDetection/isFalsePositive` - Faux positifs

3. **Vérification complète** : Voir `API_IMPLEMENTATION_CHECK.md` pour la liste détaillée de tous les endpoints

3. **Configuration** :
   - Base URL : `http://localhost:9090` (API Gateway)
   - Routes vers : `http://localhost:8081` (LogParser microservice via Gateway)
   - Authentification : Header `X-Username` + Bearer Token

## 📋 Étapes pour Tester le Frontend

### Prérequis

1. **Backend Services** :
   ```bash
   # 1. API Gateway doit être démarré sur le port 9090
   # 2. Microservice LogParser doit être démarré sur le port 8081
   # 3. L'API Gateway doit router /api/v1/* vers le LogParser microservice
   ```

2. **Frontend** :
   ```bash
   # Déjà démarré sur le port 3001
   npm run dev -- --port 3001
   ```

### Configuration de l'API Gateway

**IMPORTANT** : L'API Gateway doit être configuré pour router les requêtes vers le LogParser :

```yaml
# Configuration Spring Cloud Gateway (exemple)
routes:
  - id: log-parser-service
    uri: http://localhost:8081
    predicates:
      - Path=/api/v1/**
    filters:
      - StripPrefix=0
```

### Étapes de Test

#### 1. **Test de Connexion et Authentification**

1. Ouvrir le navigateur : `http://localhost:3001`
2. Aller sur la page de connexion : `http://localhost:3001/auth`
3. Se connecter avec un compte existant
4. Vérifier que le token et le username sont stockés dans localStorage :
   ```javascript
   // Dans la console du navigateur
   localStorage.getItem("token")
   localStorage.getItem("username")
   ```

#### 2. **Test de la Liste des Logs Parsés**

1. Naviguer vers : `http://localhost:3001/dashboard/parsed-logs`
2. Vérifier que la page charge sans erreur
3. Tester les filtres :
   - Filtre par statut (PENDING, INPROGRESS, COMPLETED, FAILED)
   - Filtre par plateforme (GITHUB, GITLAB, JENKINS)
   - Recherche par texte (logId, projectName, branch, commitSha)

**Vérification dans la console du navigateur (F12)** :
- Vérifier les appels API vers `http://localhost:9090/api/v1/parsedLog`
- Vérifier que le header `X-Username` est présent
- Vérifier que le header `Authorization: Bearer <token>` est présent

#### 3. **Test du Parsing de Logs**

1. Naviguer vers : `http://localhost:3001/dashboard/parsed-logs/parse`
2. Remplir le formulaire :
   - **Platform** : Sélectionner (GITHUB, GITLAB, ou JENKINS)
   - **Log Content** : Coller un exemple de log ou uploader un fichier
   - **Options** :
     - ☑ Détecter les secrets
     - ☑ Sauvegarder après parsing
   - **Metadata** (optionnel) :
     - Log ID
     - Project Name
     - Branch
     - Commit SHA
     - Pipeline ID
3. Cliquer sur "Parse Log"
4. Vérifier :
   - Le log est parsé avec succès
   - Les secrets sont détectés (si l'option est cochée)
   - Redirection vers la page de détail du log parsé

**Exemple de log à tester** :
```
2024-01-15 10:30:45 [INFO] Starting build process
2024-01-15 10:30:46 [INFO] Cloning repository
2024-01-15 10:30:47 [ERROR] Failed to authenticate: API_KEY=sk_live_1234567890abcdef
2024-01-15 10:30:48 [INFO] Build completed
```

#### 4. **Test de la Page de Détail d'un Log Parsé**

1. Cliquer sur un log parsé dans la liste
2. Vérifier l'affichage :
   - Métadonnées du log (status, platform, project, branch, etc.)
   - Statistiques (totalLines, totalArtifacts, errors, warnings)
   - Liste des détections de secrets
3. Tester les onglets :
   - **All** : Toutes les détections
   - **Unresolved** : Détections non résolues
   - **Resolved** : Détections résolues
   - **False Positive** : Faux positifs

#### 5. **Test de la Gestion des Secrets**

1. Sur la page de détail d'un log avec des secrets détectés
2. Pour chaque secret non résolu :
   - **Marquer comme Résolu** :
     - Cliquer sur "Resolve"
     - Ajouter une note de résolution
     - Vérifier que le secret passe dans l'onglet "Resolved"
   - **Marquer comme Faux Positif** :
     - Cliquer sur "False Positive"
     - Ajouter une raison
     - Vérifier que le secret passe dans l'onglet "False Positive"

**Vérification API** :
- Appel `PUT /api/v1/secretDetection/id/{id}` avec le body mis à jour
- Vérifier que `isResolved` ou `isFalsePositive` est mis à `true`

#### 6. **Test des Filtres Avancés**

1. Dans la liste des logs parsés, tester :
   - Filtre par date (si implémenté dans l'UI)
   - Filtre par utilisateur (keycloakId)
   - Combinaison de filtres

#### 7. **Test des Erreurs**

1. **Test sans authentification** :
   - Supprimer le token : `localStorage.removeItem("token")`
   - Essayer d'accéder à `/dashboard/parsed-logs`
   - Vérifier la redirection vers `/auth`

2. **Test avec API Gateway indisponible** :
   - Arrêter l'API Gateway
   - Essayer de parser un log
   - Vérifier le message d'erreur approprié

3. **Test avec LogParser microservice indisponible** :
   - Arrêter le microservice LogParser
   - Essayer d'accéder aux logs parsés
   - Vérifier le message d'erreur approprié

### Vérification des Appels API

Ouvrir la console du navigateur (F12) → Onglet Network :

1. **Vérifier les headers** :
   ```
   Authorization: Bearer <token>
   X-Username: <username>
   Content-Type: application/json
   ```

2. **Vérifier les URLs** :
   - Toutes les requêtes doivent aller vers `http://localhost:9090/api/v1/...`
   - Pas d'appels directs vers `http://localhost:8081`

3. **Vérifier les réponses** :
   - Status 200 pour les succès
   - Status 401 pour les erreurs d'authentification
   - Status 404 pour les ressources non trouvées
   - Status 500 pour les erreurs serveur

### Checklist de Test

- [ ] Connexion fonctionne
- [ ] Liste des logs parsés s'affiche
- [ ] Parsing de log fonctionne
- [ ] Détection de secrets fonctionne
- [ ] Affichage des détails d'un log fonctionne
- [ ] Marquer un secret comme résolu fonctionne
- [ ] Marquer un secret comme faux positif fonctionne
- [ ] Filtres fonctionnent (statut, plateforme, recherche)
- [ ] Suppression d'un log parsé fonctionne
- [ ] Gestion des erreurs fonctionne (401, 404, 500)
- [ ] Headers d'authentification sont corrects
- [ ] Navigation entre les pages fonctionne

### Notes Importantes

1. **API Gateway** : L'API Gateway doit être configuré pour router `/api/v1/*` vers le microservice LogParser sur le port 8081.

2. **Authentification** : Le header `X-Username` est requis pour certaines opérations (POST, PUT) selon la documentation Swagger.

3. **CORS** : Si vous avez des erreurs CORS, vérifier la configuration de l'API Gateway pour autoriser les requêtes depuis `http://localhost:3001`.

4. **Variables d'environnement** : Vous pouvez configurer l'URL de l'API Gateway via :
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:9090
   ```

### Dépannage

**Problème** : Les appels API échouent avec 404
- **Solution** : Vérifier que l'API Gateway route bien `/api/v1/*` vers le LogParser

**Problème** : Erreur 401 Unauthorized
- **Solution** : Vérifier que le token est valide et que le username est stocké dans localStorage

**Problème** : Les secrets ne sont pas détectés
- **Solution** : Vérifier que l'option "Detect secrets" est cochée lors du parsing

**Problème** : Le frontend ne se connecte pas au backend
- **Solution** : Vérifier que l'API Gateway (port 9090) et le LogParser (port 8081) sont démarrés

