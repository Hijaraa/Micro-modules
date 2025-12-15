#!/bin/bash
# Script pour créer les projets SonarQube via l'API

SONAR_HOST_URL="${SONAR_HOST_URL:-http://localhost:9000}"
SONAR_TOKEN="${SONAR_TOKEN:-your-token-here}"

# Couleurs pour les messages
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "Création des projets SonarQube..."

# Fonction pour créer un projet
create_project() {
    local project_key=$1
    local project_name=$2
    
    echo "Création du projet: $project_name ($project_key)"
    
    response=$(curl -s -w "\n%{http_code}" -u "$SONAR_TOKEN:" \
        -X POST "$SONAR_HOST_URL/api/projects/create" \
        -d "project=$project_key&name=$project_name")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        echo -e "${GREEN}✓${NC} Projet $project_name créé avec succès"
    elif echo "$body" | grep -q "already exists"; then
        echo -e "${GREEN}✓${NC} Projet $project_name existe déjà"
    else
        echo -e "${RED}✗${NC} Erreur lors de la création de $project_name: $body"
    fi
}

# Créer les projets
create_project "api-gateway" "SafeOps API Gateway"
create_project "logcollector" "SafeOps LogCollector"
create_project "microservice1" "SafeOps Microservice1"
create_project "safeops-frontend" "SafeOps Frontend"

echo ""
echo "Terminé !"

