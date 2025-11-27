# 🔧 Gateway & Redirect Fix - Complete Solution

## Issues Fixed

### 1. ✅ API Gateway Port Configuration
**Problem**: Frontend was pointing to port 9091 (direct API) instead of 9090 (gateway).

**Fix**: 
- Updated `lib/api-config.ts` to use port **9090** (gateway)
- Gateway forwards requests to port 9091 (actual API)

### 2. ✅ Missing Gateway Route for Setup
**Problem**: Gateway didn't have a route for `/api/setup/**`, so setup requests weren't being forwarded.

**Fix**: 
- Added `/api/setup/**` route to `api-gateway/src/main/resources/application.yaml`
- Route forwards to `http://localhost:9091` (LogCollector service)

### 3. ✅ Dashboard Layout Still Calling Setup Check
**Problem**: Dashboard layout was calling setup check even when token exists.

**Fix**: 
- Made token check more robust
- Added early return when token exists
- Added clear logging to track flow
- **CRITICAL**: If token exists, setup check is NEVER called

---

## Changes Made

### 1. Frontend API Config (`lib/api-config.ts`)
```typescript
// Changed from 9091 to 9090 (gateway)
export const API_BASE_URL = "http://localhost:9090"
```

### 2. API Gateway Routes (`api-gateway/src/main/resources/application.yaml`)
```yaml
# Added new route for setup
- id: setup-service
  uri: http://localhost:9091  # LogCollector
  predicates:
    - Path=/api/setup/**
  filters:
    - RewritePath=/api/setup/(?<segment>.*), /api/setup/${segment}
```

### 3. Dashboard Layout (`app/dashboard/layout.tsx`)
```typescript
// Token check FIRST with early return
const token = localStorage.getItem("token")

if (token && token.trim().length > 0) {
  // Token exists - fetch user info, NO setup check
  fetchUserRoles()
  return // Exit early, never check setup
}

// Only check setup if NO token
checkSetup()
```

---

## Architecture

```
Frontend (port 3000)
    ↓
API Gateway (port 9090) ← Frontend points here
    ↓
LogCollector API (port 9091) ← Gateway forwards here
```

### Request Flow:
1. Frontend → `http://localhost:9090/api/setup/check`
2. Gateway → Forwards to `http://localhost:9091/api/setup/check`
3. LogCollector → Processes request
4. Response → Gateway → Frontend

---

## Testing Steps

### Step 1: Restart API Gateway
**IMPORTANT**: Gateway must be restarted to load the new `/api/setup/**` route.

```bash
# Stop gateway (Ctrl+C)
cd api-gateway
./mvnw spring-boot:run
```

### Step 2: Verify Gateway Route
Check gateway logs for route registration:
```
Route matched: setup-service
```

### Step 3: Test Setup Flow
1. Visit `http://localhost:3000`
2. Should redirect to `/setup`
3. Create admin account
4. Token displayed
5. Click "Continue to Dashboard"
6. Should redirect to `/dashboard` **WITHOUT** calling setup check

### Step 4: Verify No Setup Check Calls
After clicking "Continue to Dashboard":
- Check browser console:
  - Should see: "Dashboard layout - ✅ Token found, SKIPPING setup check"
  - Should NOT see: "Dashboard layout - ⚠️ No token found"
- Check Network tab:
  - Should see `/api/auth/me` call
  - Should NOT see `/api/setup/check` call

---

## Expected Behavior

### After Admin Creation:
1. **Token stored** in localStorage
2. **Click "Continue to Dashboard"** → Hard redirect to `/dashboard`
3. **Dashboard loads**:
   - Checks token FIRST
   - Token exists → Skip setup check
   - Fetch user info with `/api/auth/me`
   - Load dashboard content
4. **No setup check calls** when token exists

### Console Logs (Success):
```
Setup page - Redirecting to dashboard with token: eyJhbGciOiJIUzUxMiJ9...
Dashboard layout - ✅ Token found, SKIPPING setup check, fetching user info
Dashboard layout - ✅ User authenticated: admin Roles: ['ADMIN']
```

### Console Logs (Failure - if token missing):
```
Dashboard layout - ⚠️ No token found, checking setup status
Dashboard layout - Setup check result: {needsSetup: false, ...}
```

---

## Troubleshooting

### Issue: Still seeing setup check calls

**Check 1**: Is token in localStorage?
```javascript
// Open browser console (F12)
localStorage.getItem("token")
// Should return a JWT token string
```

**Check 2**: Is gateway running on port 9090?
```bash
# Check if port 9090 is listening
netstat -an | findstr 9090
```

**Check 3**: Does gateway have setup route?
- Check `api-gateway/src/main/resources/application.yaml`
- Should have `setup-service` route

**Check 4**: Is gateway restarted?
- Gateway must be restarted after adding new route
- Check gateway logs for route registration

### Issue: 404 on setup endpoints

**Solution**: 
- Gateway route not configured → Add `/api/setup/**` route
- Gateway not restarted → Restart gateway
- Wrong port → Frontend should use 9090, not 9091

### Issue: Redirect not working

**Check**:
1. Token is in localStorage
2. Console shows "Token found, SKIPPING setup check"
3. No errors in console
4. Network tab shows `/api/auth/me` call (not `/api/setup/check`)

---

## Verification Checklist

- [ ] Frontend points to port 9090 (gateway)
- [ ] Gateway has `/api/setup/**` route configured
- [ ] Gateway is running on port 9090
- [ ] Gateway is restarted after route addition
- [ ] LogCollector API is running on port 9091
- [ ] Token is stored in localStorage after admin creation
- [ ] Dashboard layout checks token first
- [ ] Setup check is NOT called when token exists
- [ ] Redirect to dashboard works after admin creation

---

**After restarting the gateway, everything should work correctly!** ✅




