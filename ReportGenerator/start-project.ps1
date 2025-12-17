# Script to start the ReportGenerator project
# This script will start MySQL and RabbitMQ, then run the Spring Boot application

Write-Host "🚀 Starting SafeOps ReportGenerator Project" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check Docker
Write-Host "1️⃣  Checking Docker..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not running. Please start Docker Desktop first." -ForegroundColor Red
    Write-Host "   Then run this script again." -ForegroundColor Yellow
    exit 1
}

# Step 2: Start MySQL and RabbitMQ
Write-Host ""
Write-Host "2️⃣  Starting MySQL and RabbitMQ..." -ForegroundColor Yellow
$dockerComposePath = Join-Path $PSScriptRoot "docker-compose.yml"
if (Test-Path $dockerComposePath) {
    docker-compose -f $dockerComposePath up -d
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ MySQL and RabbitMQ started successfully" -ForegroundColor Green
        Write-Host "   Waiting for services to be ready..." -ForegroundColor Gray
        Start-Sleep -Seconds 10
    } else {
        Write-Host "❌ Failed to start Docker services" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "❌ docker-compose.yml not found" -ForegroundColor Red
    exit 1
}

# Step 3: Verify services
Write-Host ""
Write-Host "3️⃣  Verifying services..." -ForegroundColor Yellow
$mysqlReady = Test-NetConnection -ComputerName localhost -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue
$rabbitmqReady = Test-NetConnection -ComputerName localhost -Port 5672 -InformationLevel Quiet -WarningAction SilentlyContinue

if ($mysqlReady) {
    Write-Host "✅ MySQL is ready on port 3306" -ForegroundColor Green
} else {
    Write-Host "⚠️  MySQL may not be ready yet" -ForegroundColor Yellow
}

if ($rabbitmqReady) {
    Write-Host "✅ RabbitMQ is ready on port 5672" -ForegroundColor Green
} else {
    Write-Host "⚠️  RabbitMQ may not be ready yet" -ForegroundColor Yellow
}

# Step 4: Build the project
Write-Host ""
Write-Host "4️⃣  Building the project..." -ForegroundColor Yellow
Set-Location $PSScriptRoot
mvn clean install -DskipTests
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Build successful" -ForegroundColor Green
} else {
    Write-Host "❌ Build failed" -ForegroundColor Red
    exit 1
}

# Step 5: Start the application
Write-Host ""
Write-Host "5️⃣  Starting Spring Boot application..." -ForegroundColor Yellow
Write-Host "   The application will start on http://localhost:8085" -ForegroundColor Gray
Write-Host "   Press Ctrl+C to stop the application" -ForegroundColor Gray
Write-Host ""

mvn spring-boot:run

