# API Configuration Guide - Spring Boot Backend

This project is now configured to connect to your API Gateway (Spring Cloud Gateway) at `http://localhost:9090`, which forwards requests to the Spring Boot microservices.

## ✅ Current Configuration

### Backend API
- **Base URL**: `http://localhost:9090`
- **API Prefix**: `/api/auth`

### Configured Endpoints

1. **POST `/api/auth/login`**
   - Gateway → Spring Boot: `POST http://localhost:9090/api/auth/login`
   - Request: `{ username, password }`
   - Response: `{ token, username, authorities }`
   - Frontend receives: `{ token, user: { id, username, email }, authorities }`

2. **POST `/api/auth/register`**
   - Gateway → Spring Boot: `POST http://localhost:9090/api/auth/register`
   - Request: `{ username, email, password, fullName }`
   - Response: `{ message, username, email, roles }`
   - Frontend receives: `{ token, user: { id, username, email, fullName }, roles }`
   - **Note**: Automatically logs in after registration to get token

3. **GET `/api/auth/me`**
   - Gateway → Spring Boot: `GET http://localhost:9090/api/auth/me`
   - Requires: `Authorization: Bearer <token>` header
   - Response: `{ username, email, fullName, roles, enabled, createdAt, lastLoginAt }`

4. **POST `/api/auth/refresh`**
   - Gateway → Spring Boot: `POST http://localhost:9090/api/auth/refresh`
   - Requires: `Authorization: Bearer <token>` header
   - Response: `{ token, username }`

## 📁 File Structure

### API Route Files (Next.js API Routes - Proxies to Spring Boot)

1. **`app/api/auth/login/route.ts`** - Login endpoint proxy
   - Proxies to Spring Boot `/api/auth/login`
   - Transforms response for frontend compatibility

2. **`app/api/auth/register/route.ts`** - Registration endpoint proxy
   - Proxies to Spring Boot `/api/auth/register`
   - Auto-logs in after successful registration

3. **`app/api/auth/me/route.ts`** - Get current user proxy
   - Proxies to Spring Boot `/api/auth/me`
   - Requires Bearer token

4. **`app/api/auth/refresh/route.ts`** - Refresh token proxy
   - Proxies to Spring Boot `/api/auth/refresh`
   - Requires Bearer token

### Configuration Files

1. **`lib/api-config.ts`** - API configuration
   - Contains base URL and endpoint definitions
   - Set `API_BASE_URL` to change backend URL

2. **`lib/api-client.ts`** - API client utilities
   - Helper functions for authenticated requests
   - Token management utilities

## 🔧 How It Works

### Request Flow

```
Frontend Component
    ↓
Next.js API Route (/api/auth/login)
    ↓
API Gateway (http://localhost:9090/api/auth/login)
    ↓
Spring Boot microservice
    ↓
Response transformed for frontend
    ↓
Frontend Component
```

### Authentication Flow

1. **Login/Register**: User submits credentials
2. **Next.js Route**: Proxies request to the API Gateway
3. **Spring Boot**: Validates and returns JWT token (through the gateway)
4. **Frontend**: Stores token in `localStorage`
5. **Authenticated Requests**: Token sent in `Authorization: Bearer <token>` header

## 🔐 Token Management

Tokens are stored in `localStorage`:
- Key: `"token"`
- Format: JWT token from Spring Boot
- Used in: `Authorization: Bearer <token>` header

### Using Authenticated Requests

```typescript
import { authenticatedFetch, getCurrentUser } from "@/lib/api-client"

// Get current user
const userData = await getCurrentUser()

// Custom authenticated request
const response = await authenticatedFetch("/api/some-endpoint", {
  method: "POST",
  body: JSON.stringify({ data: "value" }),
})
```

## 🛠️ Customization

### Change Gateway URL

Edit `lib/api-config.ts`:

```typescript
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:9090"
```

Or set environment variable:

```env
NEXT_PUBLIC_API_BASE_URL=http://your-gateway-url:9090
```

### Add New Endpoints

1. Create new route file in `app/api/your-endpoint/route.ts`
2. Add endpoint to `lib/api-config.ts`:
   ```typescript
   export const API_ENDPOINTS = {
     // ... existing endpoints
     YOUR_ENDPOINT: "/api/your-endpoint",
   }
   ```
3. Proxy to Spring Boot backend using the same pattern

## 📝 Spring Boot API Requirements

### Password Requirements
- **Minimum**: 6 characters (Spring Boot)
- **Frontend Validation**: 8 characters with uppercase, lowercase, and number (stricter)

### Request/Response Formats

**Login Request:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Login Response:**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "username": "string",
  "authorities": [...]
}
```

**Register Request:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "fullName": "string"
}
```

**Register Response:**
```json
{
  "message": "User registered successfully",
  "username": "string",
  "email": "string",
  "roles": ["USER"]
}
```

## 🧪 Testing

1. **Start the API Gateway** on `http://localhost:9090` (LogCollector service listens on `9091`)
2. **Start Next.js frontend**: `npm run dev`
3. **Test login/register** through the UI
4. **Check browser console** for any errors
5. **Check Network tab** to see API calls

## 🐛 Troubleshooting

### CORS Issues
If you get CORS errors, ensure Spring Boot allows requests from `http://localhost:3000`:

```java
@CrossOrigin(origins = "http://localhost:3000")
```

### Connection Refused
- Ensure the API Gateway is running on port 9090
- Check `API_BASE_URL` in `lib/api-config.ts`

### Token Issues
- Check token is stored in `localStorage`
- Verify token format matches Spring Boot JWT
- Check token expiration (24h default)

## 📚 Next Steps

1. ✅ Backend is configured and ready
2. Test login/register functionality
3. Add more API endpoints as needed
4. Implement protected routes using token
5. Add token refresh logic for expired tokens
