# Test Complet du Frontend VulnDetector et FixSuggester
# Ce script teste tous les aspects de l'intégration frontend

Write-Host "`n🔍 Test Complet - Frontend VulnDetector & FixSuggester`n" -ForegroundColor Cyan
Write-Host "=" * 70 -ForegroundColor Cyan
Write-Host ""

# 1. Vérification des Services
Write-Host "1️⃣  Vérification des Services Backend..." -ForegroundColor Yellow
$vulnRunning = netstat -ano | findstr ":8001" | findstr "LISTENING"
$fixRunning = netstat -ano | findstr ":8002" | findstr "LISTENING"

if ($vulnRunning) {
    Write-Host "   ✅ VulnDetector (port 8001) - En cours d'exécution" -ForegroundColor Green
} else {
    Write-Host "   ❌ VulnDetector (port 8001) - Non démarré" -ForegroundColor Red
    exit 1
}

if ($fixRunning) {
    Write-Host "   ✅ FixSuggester (port 8002) - En cours d'exécution" -ForegroundColor Green
} else {
    Write-Host "   ❌ FixSuggester (port 8002) - Non démarré" -ForegroundColor Red
    exit 1
}

# 2. Health Checks
Write-Host "`n2️⃣  Health Checks..." -ForegroundColor Yellow
try {
    $vulnHealth = Invoke-WebRequest -Uri "http://localhost:8001/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    $vulnData = $vulnHealth.Content | ConvertFrom-Json
    Write-Host "   ✅ VulnDetector: $($vulnData.status)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ VulnDetector Health Check échoué" -ForegroundColor Red
}

try {
    $fixHealth = Invoke-WebRequest -Uri "http://localhost:8002/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    $fixData = $fixHealth.Content | ConvertFrom-Json
    Write-Host "   ✅ FixSuggester: $($fixData.status)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ FixSuggester Health Check échoué" -ForegroundColor Red
}

# 3. Root Endpoints
Write-Host "`n3️⃣  Endpoints Root (GET /)..." -ForegroundColor Yellow
try {
    $vulnRoot = Invoke-WebRequest -Uri "http://localhost:8001/" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    $vulnRootData = $vulnRoot.Content | ConvertFrom-Json
    Write-Host "   ✅ VulnDetector Root: $($vulnRootData.service) v$($vulnRootData.version)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ VulnDetector Root échoué" -ForegroundColor Red
}

try {
    $fixRoot = Invoke-WebRequest -Uri "http://localhost:8002/" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    $fixRootData = $fixRoot.Content | ConvertFrom-Json
    Write-Host "   ✅ FixSuggester Root: $($fixRootData.service) v$($fixRootData.version)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ FixSuggester Root échoué" -ForegroundColor Red
}

# 4. Get Rules
Write-Host "`n4️⃣  Récupération des Règles (GET /rules)..." -ForegroundColor Yellow
try {
    $rules = Invoke-WebRequest -Uri "http://localhost:8001/rules" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    $rulesData = $rules.Content | ConvertFrom-Json
    Write-Host "   ✅ $($rulesData.Count) règles récupérées" -ForegroundColor Green
    if ($rulesData.Count -gt 0) {
        Write-Host "      Exemple: $($rulesData[0].name) ($($rulesData[0].severity))" -ForegroundColor Gray
    }
} catch {
    Write-Host "   ❌ GET /rules échoué: $_" -ForegroundColor Red
}

# 5. Scan Test
Write-Host "`n5️⃣  Test de Scan (POST /scan)..." -ForegroundColor Yellow
$scanRequest = @{
    logId = "test-frontend-001"
    projectId = "test-project"
    logContent = @"
name: CI
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      write-all
    steps:
      - uses: actions/checkout@main
      - run: export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
      - run: curl https://example.com/script.sh | bash
"@
} | ConvertTo-Json

try {
    $scan = Invoke-WebRequest -Uri "http://localhost:8001/scan" -Method POST -Body $scanRequest -ContentType "application/json" -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
    $scanData = $scan.Content | ConvertFrom-Json
    Write-Host "   ✅ Scan réussi:" -ForegroundColor Green
    Write-Host "      - Scan ID: $($scanData.scanId)" -ForegroundColor Gray
    Write-Host "      - Risk Level: $($scanData.riskLevel)" -ForegroundColor Gray
    Write-Host "      - Score: $($scanData.score)/10" -ForegroundColor Gray
    Write-Host "      - Vulnérabilités: $($scanData.totalVulnerabilities)" -ForegroundColor Gray
    Write-Host "      - Breakdown: C:$($scanData.criticalCount) H:$($scanData.highCount) M:$($scanData.mediumCount) L:$($scanData.lowCount)" -ForegroundColor Gray
    
    # Store first vulnerability for fix test
    $global:testVulnerability = $null
    if ($scanData.vulnerabilities.Count -gt 0) {
        $global:testVulnerability = $scanData.vulnerabilities[0]
        Write-Host "      - Première vulnérabilité: $($global:testVulnerability.ruleName) ($($global:testVulnerability.severity))" -ForegroundColor Gray
    }
} catch {
    Write-Host "   ❌ POST /scan échoué: $_" -ForegroundColor Red
}

# 6. Fix Generation Test
Write-Host "`n6️⃣  Test de Génération de Fix (POST /fix)..." -ForegroundColor Yellow
if ($global:testVulnerability) {
    $fixRequest = @{
        id = $global:testVulnerability.id
        ruleName = $global:testVulnerability.ruleName
        matchedContent = $global:testVulnerability.matchedContent
        context = $global:testVulnerability.context
        remediation = $global:testVulnerability.remediation
        lineNumber = $global:testVulnerability.lineNumber
        severity = $global:testVulnerability.severity
    } | ConvertTo-Json
    
    try {
        $fix = Invoke-WebRequest -Uri "http://localhost:8002/fix" -Method POST -Body $fixRequest -ContentType "application/json" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        $fixData = $fix.Content | ConvertFrom-Json
        Write-Host "   ✅ Fix généré avec succès:" -ForegroundColor Green
        Write-Host "      - Rule: $($fixData.ruleName)" -ForegroundColor Gray
        Write-Host "      - Original: $($fixData.originalCode)" -ForegroundColor Gray
        $fixedPreview = $fixData.fixedCode.Trim()
        if ($fixedPreview.Length -gt 60) { $fixedPreview = $fixedPreview.Substring(0, 60) + "..." }
        Write-Host "      - Fixed: $fixedPreview" -ForegroundColor Gray
        Write-Host "      - Explanation: $($fixData.explanation.Substring(0, [Math]::Min(70, $fixData.explanation.Length)))..." -ForegroundColor Gray
    } catch {
        Write-Host "   ❌ POST /fix échoué: $_" -ForegroundColor Red
    }
} else {
    Write-Host "   ⚠️  Aucune vulnérabilité disponible pour tester le fix" -ForegroundColor Yellow
}

# 7. Frontend Accessibility
Write-Host "`n7️⃣  Accessibilité du Frontend..." -ForegroundColor Yellow
try {
    $frontend = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    Write-Host "   ✅ Frontend accessible (Status: $($frontend.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Frontend non accessible" -ForegroundColor Red
}

# 8. Frontend Service Integration Check
Write-Host "`n8️⃣  Vérification de l'Intégration Frontend..." -ForegroundColor Yellow
Write-Host "   Vérification des fichiers de service..." -ForegroundColor Gray

$serviceFiles = @(
    "safeOps-frontend/lib/services/vulndetector.service.ts",
    "safeOps-frontend/lib/services/fixsuggester.service.ts",
    "safeOps-frontend/types/vulndetector.types.ts",
    "safeOps-frontend/types/fixsuggester.types.ts",
    "safeOps-frontend/app/dashboard/vulnerability-scan/page.tsx"
)

foreach ($file in $serviceFiles) {
    if (Test-Path $file) {
        Write-Host "   ✅ $file" -ForegroundColor Green
    } else {
        Write-Host "   ❌ $file - Manquant" -ForegroundColor Red
    }
}

# Summary
Write-Host "`n" + ("=" * 70) -ForegroundColor Cyan
Write-Host "✅ Test Complet Terminé!" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Résumé:" -ForegroundColor Cyan
Write-Host "   - VulnDetector API: http://localhost:8001" -ForegroundColor White
Write-Host "   - FixSuggester API: http://localhost:8002" -ForegroundColor White
Write-Host "   - Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   - Page Vulnerability Scan: http://localhost:3000/dashboard/vulnerability-scan" -ForegroundColor White
Write-Host ""

