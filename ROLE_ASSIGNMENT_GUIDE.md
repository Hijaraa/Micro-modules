# Role Assignment Guide - SafeOps LogMiner

## 🔐 Secure Admin Account Creation

### First-Time Setup Flow

When the application runs for the first time:

1. **Automatic Detection**: The system checks if any admin exists
2. **Setup Redirect**: If no admin exists, all visitors are redirected to `/setup`
3. **Secure Setup Process**:
   - Rate limiting (5 attempts per IP per hour)
   - Password strength validation (minimum 8 chars, uppercase, lowercase, number, special char)
   - IP-based tracking
   - Audit logging
   - One-time use (disabled after first admin is created)

### Security Features

- ✅ **Rate Limiting**: Maximum 5 setup attempts per IP address per hour
- ✅ **Time Throttling**: Minimum 10 seconds between attempts
- ✅ **Password Validation**: Enforced strong password requirements
- ✅ **IP Tracking**: All setup attempts logged with IP addresses
- ✅ **Audit Logging**: Complete audit trail of setup process
- ✅ **One-Time Use**: Setup endpoint automatically disabled after first admin creation

---

## 👥 Role Assignment Methods

### 1. **USER Role** (Default for New Registrations)

**How it works:**
- When a user registers at `/auth` (registration form)
- System automatically assigns `USER` role
- No admin intervention required
- User can immediately use the system with USER permissions

**Permissions:**
- ✅ View logs
- ✅ Collect logs
- ✅ Generate reports
- ❌ Delete logs
- ❌ Configure webhooks
- ❌ Manage users

---

### 2. **DEVELOPER Role**

**Assignment Methods:**

#### Method A: Admin Creates User (Recommended)
1. Admin goes to `/dashboard/admin`
2. Clicks "Create User" or "Invite User"
3. Selects role: `DEVELOPER`
4. User account created with DEVELOPER role

#### Method B: User Requests Role Change
1. User goes to `/dashboard/profile`
2. Clicks "Request Role Change"
3. Selects `DEVELOPER` role
4. Provides reason for request
5. Admin reviews at `/dashboard/admin` → Role Requests tab
6. Admin approves or denies
7. If approved, user's role is updated to DEVELOPER

**Permissions:**
- ✅ All USER permissions
- ✅ Delete logs
- ✅ Configure webhooks
- ✅ View audit logs
- ❌ Manage users
- ❌ Change system settings

---

### 3. **VIEWER Role**

**Assignment Methods:**

#### Method A: Admin Creates User
1. Admin goes to `/dashboard/admin`
2. Clicks "Create User" or "Invite User"
3. Selects role: `VIEWER`
4. User account created with VIEWER role

#### Method B: Admin Changes Existing User Role
1. Admin goes to `/dashboard/admin`
2. Finds user in Users tab
3. Clicks "Edit" button
4. Changes role to `VIEWER`
5. Saves changes

**Permissions:**
- ✅ View logs
- ✅ View reports
- ❌ Collect logs
- ❌ Delete logs
- ❌ Configure webhooks
- ❌ Manage users

---

### 4. **ADMIN Role**

**Assignment Methods:**

#### Method A: First-Time Setup (One-Time Only)
1. Application starts for first time
2. System detects no admin exists
3. Redirects to `/setup`
4. First user creates admin account
5. Receives admin token
6. Setup endpoint is permanently disabled

#### Method B: Existing Admin Creates New Admin
1. Admin goes to `/dashboard/admin`
2. Clicks "Create User" or "Invite User"
3. Selects role: `ADMIN`
4. User account created with ADMIN role

#### Method C: User Requests ADMIN Role
1. User goes to `/dashboard/profile`
2. Clicks "Request Role Change"
3. Selects `ADMIN` role
4. Provides detailed reason
5. Admin reviews and approves (with caution!)
6. User's role updated to ADMIN

**⚠️ Security Warning**: ADMIN role grants full system access. Only assign to trusted users.

**Permissions:**
- ✅ All permissions
- ✅ Manage users
- ✅ Change roles
- ✅ System settings
- ✅ Full audit access

---

## 📋 Role Assignment Summary

| Role | Default Registration | Admin Creates | User Requests | Admin Changes |
|------|---------------------|---------------|---------------|---------------|
| **USER** | ✅ Yes | ✅ Yes | ❌ No | ✅ Yes |
| **DEVELOPER** | ❌ No | ✅ Yes | ✅ Yes | ✅ Yes |
| **VIEWER** | ❌ No | ✅ Yes | ❌ No | ✅ Yes |
| **ADMIN** | ❌ No | ✅ Yes | ✅ Yes | ✅ Yes |

---

## 🔒 Security Best Practices

### For Admins:
1. **Verify Identity**: Always verify user identity before assigning elevated roles
2. **Review Requests**: Carefully review role change requests and reasons
3. **Audit Trail**: All role changes are logged in audit logs
4. **Principle of Least Privilege**: Assign minimum required permissions
5. **Regular Reviews**: Periodically review user roles and remove unnecessary permissions

### For Setup:
1. **Secure Environment**: Run setup in a secure, private network
2. **Strong Password**: Use a strong, unique password for the first admin
3. **Save Token**: Immediately save the generated admin token securely
4. **Verify Email**: Complete email verification after setup
5. **Change Password**: Consider changing password after first login

---

## 🚀 Quick Start Guide

### First-Time Setup:
1. Start the application
2. Visit the application URL
3. You'll be automatically redirected to `/setup`
4. Fill in the admin account form
5. Receive and save your admin token
6. You're ready to use the system!

### Creating Additional Users:
1. Login as ADMIN
2. Go to `/dashboard/admin`
3. Click "Invite User" or "Create User"
4. Fill in user details and select role
5. User receives invitation (if invited) or can login immediately

### Requesting Role Change:
1. Login as any user
2. Go to `/dashboard/profile`
3. Click "Request Role Change"
4. Select desired role and provide reason
5. Wait for admin approval
6. Receive notification when processed

---

## 📞 Support

If you encounter issues with role assignment or setup:
1. Check audit logs at `/dashboard/admin` → Audit Logs
2. Verify user permissions in profile
3. Contact system administrator
4. Review security logs for suspicious activity




