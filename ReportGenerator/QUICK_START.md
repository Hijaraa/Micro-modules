# Quick Start Guide - ReportGenerator

## Prerequisites Check

✅ **Java 21** - Installed  
✅ **Maven 3.9.11** - Installed  
❌ **Docker Desktop** - Not running (needs to be started)

## Steps to Run the Project

### Option 1: Using the Startup Script (Recommended)

1. **Start Docker Desktop**
   - Open Docker Desktop application
   - Wait until it's fully started (whale icon in system tray)

2. **Run the startup script**
   ```powershell
   cd ReportGenerator
   .\start-project.ps1
   ```

### Option 2: Manual Steps

1. **Start Docker Desktop**
   - Open Docker Desktop application
   - Wait until it's fully started

2. **Start MySQL and RabbitMQ**
   ```powershell
   cd ReportGenerator
   docker-compose up -d
   ```

3. **Wait for services to be ready** (about 10-15 seconds)

4. **Build the project**
   ```powershell
   mvn clean install -DskipTests
   ```

5. **Run the application**
   ```powershell
   mvn spring-boot:run
   ```

## Verify Everything is Running

### Check Services
```powershell
# Check MySQL
Test-NetConnection -ComputerName localhost -Port 3306

# Check RabbitMQ
Test-NetConnection -ComputerName localhost -Port 5672

# Check Application
curl http://localhost:8085/api/reports/health
```

### Access Points

- **Application**: http://localhost:8085
- **Health Check**: http://localhost:8085/api/reports/health
- **Swagger UI**: http://localhost:8085/swagger-ui.html
- **RabbitMQ Management**: http://localhost:15672 (guest/guest)

## Troubleshooting

### Docker Desktop Not Starting
- Make sure Docker Desktop is installed
- Check if virtualization is enabled in BIOS
- Restart your computer if needed

### Port Already in Use
- MySQL (3306): Check if another MySQL instance is running
- RabbitMQ (5672): Check if another RabbitMQ instance is running
- Application (8085): Change port in `application.properties`

### Database Connection Issues
- Wait a bit longer for MySQL to fully start
- Check MySQL logs: `docker logs reportgenerator_mysql`
- Verify credentials in `application.properties`

### RabbitMQ Connection Issues
- Wait a bit longer for RabbitMQ to fully start
- Check RabbitMQ logs: `docker logs reportgenerator_rabbitmq`
- Access RabbitMQ Management UI to verify

## Next Steps

Once the application is running:
1. Test the health endpoint
2. Use the test scripts in the ReportGenerator directory
3. Check the Swagger UI for API documentation

