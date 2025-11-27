# 🔧 API Gateway Restart Instructions

## Issue
The `/api/admin/**` route returns **404 Not Found** because the gateway hasn't been restarted after adding the route.

## Solution: Restart API Gateway

### Step 1: Stop the Current Gateway
If the gateway is running, stop it:
- Press `Ctrl+C` in the terminal where it's running
- Or close the terminal window

### Step 2: Start the Gateway
Navigate to the gateway directory and start it:

```bash
cd api-gateway
./mvnw spring-boot:run
```

Or if using Maven directly:
```bash
cd api-gateway
mvn spring-boot:run
```

### Step 3: Verify the Route is Loaded
Once the gateway starts, you should see logs indicating routes are loaded. Look for:
- Route definitions being registered
- No errors about the admin route

### Step 4: Test the Route
After restart, the admin page should work. The route configuration is:

```yaml
- id: admin-service
  uri: http://localhost:9091  # LogCollector
  predicates:
    - Path=/api/admin/**
  filters:
    - RewritePath=/api/admin/(?<segment>.*), /api/admin/${segment}
    - name: JwtAuthentication
```

## Verification

After restarting, check:
1. Gateway is running on port **9090**
2. Backend (LogCollector) is running on port **9091**
3. Frontend can now access `/api/admin/users` without 404

## Expected Flow

```
Frontend (3000) 
  → Next.js API Route (/api/admin/users)
    → API Gateway (9090) 
      → Backend (9091) /api/admin/users
        → Returns user list
```

---

**The 404 error will be resolved once the gateway is restarted!** ✅




