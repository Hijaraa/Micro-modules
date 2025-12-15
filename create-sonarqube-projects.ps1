# Script PowerShell pour créer les projets SonarQube via l'API

param(
    [string]$SonarHostUrl = "http://localhost:9000",
    [string]$SonarToken = ""
)

if ([string]::IsNullOrEmpty($SonarToken)) {
    Write-Host "Erreur: SONAR_TOKEN doit être fourni" -ForegroundColor Red
    Write-Host "Usage: .\create-sonarqube-projects.ps1 -SonarToken 'votre-token'" -ForegroundColor Yellow
    exit 1
}

Write-Host "Création des projets SonarQube..." -ForegroundColor Cyan
Write-Host ""

# Fonction pour créer un projet
function Create-Project {
    param(
        [string]$ProjectKey,
        [string]$ProjectName
    )
    
    Write-Host "Création du projet: $ProjectName ($ProjectKey)" -ForegroundColor Yellow
    
    $uri = "$SonarHostUrl/api/projects/create"
    $body = @{
        project = $ProjectKey
        name = $ProjectName
    }
    
    $base64Auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${SonarToken}:"))
    $headers = @{
        Authorization = "Basic $base64Auth"
    }
    
    try {
        $response = Invoke-RestMethod -Uri $uri -Method Post -Body $body -Headers $headers -ErrorAction Stop
        Write-Host "✓ Projet $ProjectName créé avec succès" -ForegroundColor Green
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 400 -or $_.ErrorDetails.Message -like "*already exists*") {
            Write-Host "✓ Projet $ProjectName existe déjà" -ForegroundColor Green
        }
        else {
            Write-Host "✗ Erreur lors de la création de $ProjectName : $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

# Créer les projets
Create-Project -ProjectKey "api-gateway" -ProjectName "SafeOps API Gateway"
Create-Project -ProjectKey "logcollector" -ProjectName "SafeOps LogCollector"
Create-Project -ProjectKey "microservice1" -ProjectName "SafeOps Microservice1"
Create-Project -ProjectKey "safeops-frontend" -ProjectName "SafeOps Frontend"

Write-Host ""
Write-Host "Terminé !" -ForegroundColor Cyan

