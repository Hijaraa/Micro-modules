# 🔍 Verify Gateway Routes

## Quick Check: Is Gateway Running?

1. **Check if gateway is running on port 9090:**
   - Open browser: `http://localhost:9090/actuator/gateway/routes`
   - You should see all registered routes in JSON format
   - Look for `admin-service` in the list

2. **If you see 404 or connection refused:**
   - Gateway is not running
   - Start it: `cd api-gateway && ./mvnw spring-boot:run`

## Current Route Configuration

The admin route is configured as:
```yaml
- id: admin-service
  uri: http://localhost:9091
  predicates:
    - Path=/api/admin/**
  filters:
    - RewritePath=/api/admin/(?<segment>.*), /api/admin/${segment}
    - name: JwtAuthentication
```

## After Restart

Once restarted, you should see in the gateway logs:
- Routes being registered
- No errors about admin-service

Then test:
- `http://localhost:9090/api/admin/users` (should return 401/403 without token, not 404)

---

**The 404 will persist until the gateway is restarted!** ⚠️




