# 🔧 Setup Endpoint Fix - Complete Guide

## Issues Found

### 1. Port Mismatch
- **Backend runs on**: Port `9091` (from `application.yaml`)
- **Frontend configured for**: Port `9090`
- **Fix**: Updated `lib/api-config.ts` to use port `9091`

### 2. WebFlux Still Active
- **Problem**: Logs show WebFlux handlers (`HttpWebHandlerAdapter`, `ResourceWebHandler`)
- **Cause**: Application needs restart after excluding `WebFluxAutoConfiguration`
- **Fix**: Already applied exclusion, but **application must be restarted**

## What Was Fixed

### Frontend (`lib/api-config.ts`)
```typescript
// BEFORE:
export const API_BASE_URL = "http://localhost:9090"

// AFTER:
export const API_BASE_URL = "http://localhost:9091"
```

### Backend (`LogcollectorApplication.java`)
```java
// Already fixed - excludes WebFluxAutoConfiguration
@SpringBootApplication(exclude = {WebFluxAutoConfiguration.class})
```

### API Route (`app/api/setup/create-admin/route.ts`)
- Added better error handling
- Added connection error detection
- Added logging for debugging

## Steps to Fix

### Step 1: Restart Backend Application

**IMPORTANT**: The backend must be restarted for the WebFlux exclusion to take effect.

```bash
# Stop the current backend (Ctrl+C)

# Rebuild and restart
cd logcollector
./mvnw clean package -DskipTests
./mvnw spring-boot:run
```

### Step 2: Verify Backend is Using MVC

After restart, check the logs. You should see:
```
DispatcherServlet - Initializing Servlet 'dispatcherServlet'
```

**NOT**:
```
HttpWebHandlerAdapter
ResourceWebHandler
```

### Step 3: Verify Backend Port

Check that backend is running on port **9091**:
```bash
# Check if port 9091 is listening
netstat -an | findstr 9091
# Or on Linux/Mac:
lsof -i :9091
```

### Step 4: Test the Endpoint Directly

Test the backend endpoint directly:
```bash
curl -X POST http://localhost:9091/api/setup/create-admin \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testadmin",
    "email": "test@example.com",
    "password": "Test123!",
    "fullName": "Test Admin"
  }'
```

Should return:
- **200 OK** if no admin exists (admin created)
- **400 Bad Request** if admin already exists
- **NOT 404** (which means endpoint is found)

### Step 5: Test from Frontend

1. **Restart Frontend** (if needed):
   ```bash
   cd safeOps-frontend
   npm run dev
   ```

2. **Visit Setup Page**:
   - Go to `http://localhost:3000/setup`
   - Fill in the admin form
   - Click "Next Step"

3. **Check Browser Console**:
   - Open DevTools (F12)
   - Check Console tab for any errors
   - Check Network tab to see the request/response

4. **Expected Behavior**:
   - Request goes to: `http://localhost:3000/api/setup/create-admin` (Next.js route)
   - Next.js proxies to: `http://localhost:9091/api/setup/create-admin` (Spring Boot)
   - Should get 200 OK with token response

## Troubleshooting

### Issue: Still Getting 404

**Check 1**: Is backend running?
```bash
curl http://localhost:9091/actuator/health
```

**Check 2**: Is backend using MVC?
- Look for `DispatcherServlet` in logs, not `HttpWebHandlerAdapter`

**Check 3**: Is the endpoint registered?
- Check logs for: `Mapped "{[/api/setup/create-admin],methods=[POST]}"`

**Check 4**: Port mismatch?
- Backend: `http://localhost:9091`
- Frontend config: Should point to `9091`

### Issue: Connection Refused

**Solution**: Backend is not running or wrong port
- Start backend: `./mvnw spring-boot:run`
- Verify port: Check `application.yaml` for `server.port`

### Issue: Still Using WebFlux

**Solution**: 
1. Make sure you restarted the application
2. Verify exclusion is in `LogcollectorApplication.java`:
   ```java
   @SpringBootApplication(exclude = {WebFluxAutoConfiguration.class})
   ```
3. Check if there are other auto-configuration classes enabling WebFlux

### Issue: CORS Error

**Solution**: CORS is already configured in `CorsConfig.java` to allow `http://localhost:3000`

## Verification Checklist

- [ ] Backend restarted after WebFlux exclusion
- [ ] Backend logs show `DispatcherServlet` (not WebFlux)
- [ ] Backend running on port 9091
- [ ] Frontend configured to use port 9091
- [ ] Direct curl to backend works (not 404)
- [ ] Frontend setup form works
- [ ] Admin account created successfully
- [ ] Token received and stored

## Expected Flow

```
1. User fills setup form → Clicks "Next Step"
   ↓
2. Frontend sends POST to: http://localhost:3000/api/setup/create-admin
   ↓
3. Next.js API route receives request
   ↓
4. Next.js proxies to: http://localhost:9091/api/setup/create-admin
   ↓
5. Spring Boot MVC receives request (DispatcherServlet)
   ↓
6. SetupController.createInitialAdmin() processes request
   ↓
7. Admin created, token generated
   ↓
8. Response returned to Next.js
   ↓
9. Next.js returns response to frontend
   ↓
10. Frontend displays token, saves to localStorage
```

---

**After restarting the backend, everything should work!** ✅




