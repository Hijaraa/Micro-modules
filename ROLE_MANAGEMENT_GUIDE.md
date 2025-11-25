# Role Management System Guide

## 📋 Overview

This guide explains how the role-based access control (RBAC) system works in SafeOps-LogMiner.

## 🔐 Role Types

### 1. **ADMIN** (Administrator)
- **Full access** to everything in the platform
- Can manage all user accounts
- Can assign and remove any role
- Can enable/disable 2FA for any account
- Can modify password or security settings for any user
- Can create users with any role
- Can view audit logs

### 2. **DEVELOPER**
- Access to all features related to logs, webhooks, pipelines, integrations
- Can collect logs from GitHub, GitLab, Jenkins
- Can upload logs
- **Cannot** manage roles
- **Cannot** disable another user's account
- **Cannot** force password resets on other users

### 3. **USER** (Default Role)
- Normal usage of the platform
- Access to their own logs and configurations
- Can change their own password
- Can enable/disable their own 2FA
- Can upload logs
- **No access** to manage other users
- **No access** to developer tooling (log collection from external sources)

### 4. **VIEWER** (Read-Only)
- Read-only visibility
- Can view logs and statistics
- **Cannot** change anything
- **Cannot** modify account settings
- **Cannot** upload logs
- **Cannot** collect logs

## 🚀 Initial Setup - Creating the First Admin

### Step 1: Check if Setup is Needed
When you first start the application, visit:
```
http://localhost:3000/setup
```

Or the system will automatically check if an admin exists.

### Step 2: Create Initial Admin
If no admin exists, you'll see a setup page where you can:
1. Enter username
2. Enter email
3. Enter password
4. Enter full name (optional)
5. Click "Create Admin Account"

**Important**: This endpoint is **PUBLIC** but only works when **NO admin exists**. Once an admin is created, this endpoint is disabled.

### Step 3: Verify Email and Login
After creating the admin:
1. Check your email for verification code
2. Verify your email
3. Log in with your admin credentials

## 👥 User Registration

### Default Behavior
- **All new registrations automatically get the USER role**
- Users **CANNOT** choose their role during registration
- This is a security feature to prevent privilege escalation

### Registration Flow
1. User registers at `/auth` page
2. System creates account with **USER** role
3. User receives email verification code
4. User verifies email
5. User can now log in as **USER**

## 🔧 Admin User Management

### Accessing User Management
1. Log in as **ADMIN**
2. Navigate to **"Account Management"** in the sidebar (only visible to admins)
3. You'll see the user management dashboard

### Creating Users with Specific Roles

As an admin, you can create users with any role:

1. Click **"Create User"** button
2. Fill in the form:
   - Username
   - Email
   - Password
   - **Role** (dropdown: USER, DEVELOPER, VIEWER, or ADMIN)
   - Full Name (optional)
   - Enabled (checkbox)
   - 2FA Enabled (checkbox)
3. Click **"Create"**

### Managing Existing Users

For each user, admins can:
- **Change Roles**: Update user's role(s)
- **Enable/Disable Account**: Activate or deactivate user account
- **Reset Password**: Force password reset
- **Toggle 2FA**: Enable or disable 2FA for the user
- **Reset 2FA**: Reset 2FA if user lost access
- **View Audit Logs**: See all actions performed by/on this user

### Role Assignment Rules

1. **Multiple Roles**: Users can have multiple roles (e.g., USER + DEVELOPER)
2. **Last Admin Protection**: System prevents removing the last ADMIN role
3. **Role Hierarchy**: 
   - ADMIN > DEVELOPER > USER > VIEWER
   - Higher roles inherit permissions of lower roles

## 📊 Role Permissions Matrix

| Feature | VIEWER | USER | DEVELOPER | ADMIN |
|---------|--------|------|-----------|-------|
| View Logs | ✅ | ✅ | ✅ | ✅ |
| Upload Logs | ❌ | ✅ | ✅ | ✅ |
| Collect from GitHub/GitLab/Jenkins | ❌ | ❌ | ✅ | ✅ |
| Manage Webhooks | ❌ | ❌ | ✅ | ✅ |
| View Statistics | ✅ | ✅ | ✅ | ✅ |
| Delete Logs | ❌ | ❌ | ❌ | ✅ |
| Manage Own Account | ❌ | ✅ | ✅ | ✅ |
| Manage Other Users | ❌ | ❌ | ❌ | ✅ |
| Assign Roles | ❌ | ❌ | ❌ | ✅ |
| View Audit Logs | ❌ | ❌ | ❌ | ✅ |

## 🔒 Security Features

### 1. Role-Based Endpoint Protection
All API endpoints are protected with `@PreAuthorize` annotations:
- Only authorized roles can access specific endpoints
- Unauthorized access returns 403 Forbidden

### 2. Audit Logging
All security actions are logged:
- Role changes
- Password changes
- 2FA changes
- Account activation/deactivation
- Login attempts

### 3. Last Admin Protection
- System prevents removing the last ADMIN role
- Ensures system is never locked out

### 4. Email Verification
- All users (including admins) must verify email
- Prevents unauthorized account creation

## 🎯 Common Workflows

### Workflow 1: First Time Setup
```
1. Start application
2. Visit /setup
3. Create admin account
4. Verify email
5. Log in as admin
6. Create other users as needed
```

### Workflow 2: Promoting a User to Developer
```
1. Admin logs in
2. Go to Account Management
3. Find user
4. Click "Edit Roles"
5. Select "DEVELOPER" role
6. Save changes
```

### Workflow 3: Creating a New Developer Account
```
1. Admin logs in
2. Go to Account Management
3. Click "Create User"
4. Fill form with role = "DEVELOPER"
5. User receives email verification
6. User verifies and logs in
```

## 📝 API Endpoints

### Setup (Public)
- `GET /api/setup/check` - Check if setup is needed
- `POST /api/setup/create-admin` - Create first admin (only if no admin exists)

### Admin (ADMIN only)
- `GET /api/admin/users` - List all users
- `GET /api/admin/users/search?query=...` - Search users
- `GET /api/admin/users/{id}` - Get user details
- `POST /api/admin/users` - Create user with role
- `PUT /api/admin/users/{id}/roles` - Update user roles
- `PUT /api/admin/users/{id}/enable` - Enable/disable user
- `PUT /api/admin/users/{id}/password` - Reset password
- `PUT /api/admin/users/{id}/2fa` - Toggle 2FA
- `POST /api/admin/users/{id}/2fa/reset` - Reset 2FA
- `GET /api/admin/audit-logs` - View audit logs

### User Profile (Authenticated)
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/me/profile` - Update own profile
- `PUT /api/auth/me/password` - Change own password
- `PUT /api/auth/me/2fa` - Toggle own 2FA
- `GET /api/auth/me/login-history` - View own login history

## 🎨 Frontend Pages

### Setup Page
- **Route**: `/setup`
- **Access**: Public (only when no admin exists)
- **Purpose**: Create first admin account

### Admin Dashboard
- **Route**: `/dashboard/admin`
- **Access**: ADMIN only
- **Purpose**: User management interface

### User Profile
- **Route**: `/dashboard/profile`
- **Access**: Authenticated users
- **Purpose**: Manage own account settings

## ⚠️ Important Notes

1. **No Role Selection During Registration**: Users cannot choose their role. All registrations default to USER.

2. **Admin Creation**: The first admin must be created via `/setup` page. After that, only existing admins can create new admins.

3. **Role Changes**: Only ADMIN can change roles. Users cannot promote themselves.

4. **Security**: All role changes are logged in audit logs for compliance.

5. **Email Verification**: All users (including admins) must verify their email before full access.

## 🆘 Troubleshooting

### "No admin exists" but setup page doesn't work
- Check if `/api/setup/check` returns `needsSetup: true`
- Verify SecurityConfig allows `/api/setup/**` endpoints

### Cannot access admin features
- Verify your account has ADMIN role
- Check JWT token includes roles in claims
- Verify `@PreAuthorize("hasRole('ADMIN')")` is working

### Cannot remove ADMIN role
- Check if you're trying to remove the last ADMIN
- System prevents this to avoid lockout
- Ensure at least one other admin exists first

## 📚 Next Steps

1. **Create Initial Admin**: Visit `/setup` when starting fresh
2. **Set Up Users**: Create users with appropriate roles
3. **Configure Permissions**: Review and adjust role permissions as needed
4. **Monitor Audit Logs**: Regularly check audit logs for security

---

**Need Help?** Check the API documentation at `/swagger-ui.html` for detailed endpoint information.

