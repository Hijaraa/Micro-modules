# Spring Boot Backend Integration - Quick Reference

## ✅ Configuration Complete!

Your Next.js frontend is now fully configured to work with your Spring Boot backend.

## 🔗 API Endpoints Mapping

| Frontend Route | Spring Boot Endpoint | Method |
|---------------|---------------------|--------|
| `/api/auth/login` | `http://localhost:9090/api/auth/login` | POST |
| `/api/auth/register` | `http://localhost:9090/api/auth/register` | POST |
| `/api/auth/me` | `http://localhost:9090/api/auth/me` | GET |
| `/api/auth/refresh` | `http://localhost:9090/api/auth/refresh` | POST |

## 🚀 Quick Start

1. **Start your API Gateway (Spring Cloud Gateway)**:
   ```bash
   # Make sure it's running on http://localhost:9090
   ```

2. **Start Next.js frontend**:
   ```bash
   npm run dev
   ```

3. **Test the integration**:
   - Go to `http://localhost:3000/auth`
   - Try logging in or registering
   - Check browser console and network tab for API calls

## 📋 Request/Response Examples

### Login
**Request:**
```json
POST /api/auth/login
{
  "username": "salah",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "user": {
    "id": "salah",
    "username": "salah",
    "email": ""
  },
  "authorities": [...]
}
```

### Register
**Request:**
```json
POST /api/auth/register
{
  "username": "salah",
  "email": "salah@safeops.com",
  "password": "password123",
  "fullName": "Salaheddine MCHICH"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "user": {
    "id": "salah",
    "username": "salah",
    "email": "salah@safeops.com",
    "fullName": "Salaheddine MCHICH"
  },
  "roles": ["USER"]
}
```

## 🔧 Configuration Files

- **`lib/api-config.ts`** - Backend URL and endpoints
- **`app/api/auth/*/route.ts`** - API route proxies
- **`lib/api-client.ts`** - Helper functions for authenticated requests

## ⚠️ Important Notes

1. **Password Requirements**:
   - Spring Boot: Minimum 6 characters
   - Frontend validation: 8+ characters with uppercase, lowercase, and number
   - Frontend validation is stricter (which is fine)

2. **Token Storage**:
   - Tokens are stored in `localStorage` with key `"token"`
   - Token format: JWT from Spring Boot
   - Token expiration: 24 hours (Spring Boot default)

3. **Auto-Login After Registration**:
   - The register endpoint automatically logs in after successful registration
   - This ensures the frontend receives a token immediately

4. **CORS**:
   - Make sure your Spring Boot backend allows CORS from `http://localhost:3000`
   - Add `@CrossOrigin(origins = "http://localhost:3000")` to your controller if needed

## 🐛 Troubleshooting

**Connection Refused:**
- Ensure the API Gateway is running on port 9090
- Check `API_BASE_URL` in `lib/api-config.ts`

**CORS Errors:**
- Add CORS configuration to Spring Boot controller
- Check browser console for specific error messages

**401 Unauthorized:**
- Check token is being sent in Authorization header
- Verify token hasn't expired
- Check Spring Boot logs for authentication errors

**400 Bad Request:**
- Verify request body matches Spring Boot DTO format
- Check validation requirements (username min 3 chars, email format, etc.)

## 📚 Next Steps

1. Test login and registration
2. Implement protected routes
3. Add token refresh logic
4. Add logout functionality
5. Create dashboard page (currently redirects to `/dashboard`)

