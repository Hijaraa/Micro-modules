# Webhook Signature Validation Fix Guide

## Problem
GitHub webhook signature validation is failing with "Invalid signature" errors.

## Root Cause
The webhook secret configured in GitHub doesn't match the one in your application configuration.

## Solution

### Step 1: Check Your Current Webhook Secret
Your application is configured with:
```yaml
app:
  github:
    webhook-secret: ${GITHUB_WEBHOOK_SECRET:my_super_secret_token_12345}
```

This means it's using:
- Environment variable `GITHUB_WEBHOOK_SECRET` if set, OR
- Default value: `my_super_secret_token_12345`

### Step 2: Update GitHub Webhook Secret
1. Go to your GitHub repository
2. Navigate to: **Settings** → **Webhooks** → Click on your webhook
3. Scroll down to **Secret** field
4. Make sure it matches exactly: `my_super_secret_token_12345`
5. Click **Update webhook**

### Step 3: Alternative - Update Application Secret
If you want to use a different secret:

**Option A: Update application.yaml**
```yaml
app:
  github:
    webhook-secret: YOUR_NEW_SECRET_HERE
```

**Option B: Set Environment Variable**
```bash
export GITHUB_WEBHOOK_SECRET=YOUR_NEW_SECRET_HERE
```

Then update the secret in GitHub webhook settings to match.

### Step 4: Verify
After updating, trigger a new webhook from GitHub. Check the logs:
- ✅ Success: `GitHub signature validation successful`
- ❌ Still failing: Check that secrets match exactly (no extra spaces, correct case)

## Important Notes

1. **Secrets must match exactly** - GitHub calculates the signature using the exact secret you provide
2. **Webhooks are still stored** - Even if validation fails, webhooks are stored in the database so you can see them in the UI
3. **You can manually collect logs** - Even if validation fails, you can still click "Collect" on webhook events that have the required metadata (run ID, etc.)

## Debugging

If validation still fails after matching secrets:
1. Check the logs for the calculated vs received signatures
2. Verify the raw body is being read correctly (check body length in logs)
3. Make sure there are no extra characters or encoding issues

## Current Status

✅ Webhooks are being received and stored
✅ Metadata is being extracted correctly
✅ UI shows webhook events in real-time
⚠️ Signature validation failing (but doesn't block webhook storage)

