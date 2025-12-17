# 🐳 Docker Compose - SafeOps LogMiner Backend

Ce docker-compose contient tous les services backend nécessaires pour exécuter l'application SafeOps LogMiner.

## 📋 Services Inclus

### Infrastructure
- **MongoDB** (port 27017) - Base de données pour LogCollector et AnomalyDetector
- **PostgreSQL** (port 5433) - Base de données pour Microservice1
- **RabbitMQ** (ports 5672, 15672) - Message broker
- **Redis** (port 6379) - Cache et rate limiting pour API Gateway
- **Keycloak** (port 8087) - Authentification et autorisation
- **Mongo Express** (port 8082) - Interface web pour MongoDB

### Microservices
- **API Gateway** (port 8080) - Point d'entrée unique
- **LogCollector** (port 8081) - Collecte des logs CI/CD
- **Microservice1** (port 8083) - LogParser + SecretDetection
- **AnomalyDetector** (port 8084) - Détection d'anomalies avec AI/ML

## 🚀 Démarrage

### 1. Prérequis

- Docker et Docker Compose installés
- Variables d'environnement (optionnel) :
  ```bash
  export HUGGINGFACE_TOKEN=votre_token
  export GITHUB_TOKEN=votre_token
  export GITLAB_TOKEN=votre_token
  ```

### 2. Démarrer tous les services

```bash
# À la racine du projet
docker-compose up -d

# Voir les logs
docker-compose logs -f

# Voir les logs d'un service spécifique
docker-compose logs -f api-gateway
```

### 3. Vérifier le statut

```bash
# Vérifier que tous les services sont en cours d'exécution
docker-compose ps

# Vérifier la santé des services
curl http://localhost:8080/actuator/health  # API Gateway
curl http://localhost:8081/actuator/health # LogCollector
curl http://localhost:8083/actuator/health  # Microservice1
curl http://localhost:8084/actuator/health  # AnomalyDetector
```

## 🔗 URLs des Services

| Service | URL | Description |
|---------|-----|-------------|
| **API Gateway** | http://localhost:8080 | Point d'entrée principal |
| **LogCollector** | http://localhost:8081 | API LogCollector directe |
| **Microservice1** | http://localhost:8083 | API LogParser directe |
| **AnomalyDetector** | http://localhost:8084 | API AnomalyDetector directe |
| **RabbitMQ Management** | http://localhost:15672 | UI RabbitMQ (guest/guest) |
| **Mongo Express** | http://localhost:8082 | UI MongoDB (admin/admin) |
| **Keycloak** | http://localhost:8087 | Console Keycloak (admin/1234) |

## 🛠️ Commandes Utiles

### Arrêter les services
```bash
docker-compose down
```

### Arrêter et supprimer les volumes
```bash
docker-compose down -v
```

### Rebuild un service spécifique
```bash
docker-compose build api-gateway
docker-compose up -d api-gateway
```

### Rebuild tous les services
```bash
docker-compose build --no-cache
docker-compose up -d
```

### Voir les logs en temps réel
```bash
docker-compose logs -f --tail=100
```

### Accéder à un conteneur
```bash
docker-compose exec api-gateway sh
docker-compose exec mongodb mongosh -u admin -p admin123
```

## 📊 Ports Utilisés

| Port | Service |
|------|---------|
| 8080 | API Gateway |
| 8081 | LogCollector |
| 8082 | Mongo Express |
| 8083 | Microservice1 |
| 8084 | AnomalyDetector |
| 8087 | Keycloak |
| 27017 | MongoDB |
| 5433 | PostgreSQL |
| 5672 | RabbitMQ (AMQP) |
| 15672 | RabbitMQ (Management UI) |
| 6379 | Redis |

## 🔧 Configuration

### Variables d'environnement

Créez un fichier `.env` à la racine pour personnaliser :

```env
# HuggingFace (pour AnomalyDetector)
HUGGINGFACE_TOKEN=votre_token_ici

# GitHub (pour LogCollector)
GITHUB_TOKEN=votre_token_ici

# GitLab (pour LogCollector)
GITLAB_TOKEN=votre_token_ici

# Jenkins (optionnel)
JENKINS_USERNAME=admin
JENKINS_TOKEN=votre_token_ici
```

### Modifier les ports

Si vous avez des conflits de ports, modifiez les ports dans `docker-compose.yml` :

```yaml
ports:
  - "8080:8080"  # Changez le premier nombre (port hôte)
```

## 🐛 Dépannage

### Service ne démarre pas

1. Vérifier les logs :
   ```bash
   docker-compose logs nom-du-service
   ```

2. Vérifier les dépendances :
   - Les services dépendent les uns des autres
   - MongoDB et RabbitMQ doivent être démarrés en premier

3. Vérifier les ports :
   - Assurez-vous que les ports ne sont pas déjà utilisés

### Erreur de connexion à la base de données

1. Vérifier que MongoDB/PostgreSQL sont démarrés :
   ```bash
   docker-compose ps
   ```

2. Vérifier les credentials dans `docker-compose.yml`

3. Attendre que les bases de données soient prêtes (healthcheck)

### Erreur RabbitMQ

1. Vérifier que RabbitMQ est démarré
2. Accéder à http://localhost:15672 (guest/guest)
3. Vérifier que les queues existent

## 📝 Notes

- Les données sont persistées dans des volumes Docker
- Les services communiquent via le réseau Docker `safeops-network`
- Les healthchecks assurent que les services sont prêts avant de démarrer les dépendances
- Les services sont configurés pour redémarrer automatiquement (`restart: unless-stopped`)

## 🔄 Ordre de Démarrage

Les services démarrent dans cet ordre (grâce aux `depends_on` et `healthcheck`) :

1. **Infrastructure** : MongoDB, PostgreSQL, RabbitMQ, Redis, Keycloak
2. **LogCollector** : Dépend de MongoDB et RabbitMQ
3. **Microservice1** : Dépend de PostgreSQL, RabbitMQ et Keycloak
4. **AnomalyDetector** : Dépend de MongoDB et RabbitMQ
5. **API Gateway** : Dépend de tous les microservices

## ✅ Checklist de Vérification

- [ ] Tous les services sont `Up` (`docker-compose ps`)
- [ ] API Gateway répond (`curl http://localhost:8080/actuator/health`)
- [ ] LogCollector répond (`curl http://localhost:8081/actuator/health`)
- [ ] Microservice1 répond (`curl http://localhost:8083/actuator/health`)
- [ ] AnomalyDetector répond (`curl http://localhost:8084/actuator/health`)
- [ ] RabbitMQ Management accessible (http://localhost:15672)
- [ ] Mongo Express accessible (http://localhost:8082)
- [ ] Keycloak accessible (http://localhost:8087)

