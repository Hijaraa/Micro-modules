# Git Workflow Commands for SafeOps-LogMiner

## Step 1: Pull Latest Changes from Main
```bash
# Fetch all latest changes from remote
git fetch origin

# Pull latest changes from main branch
git pull origin main
```

## Step 2: Create a New Branch from Main
```bash
# Create and switch to a new branch (replace 'feature-name' with your branch name)
git checkout -b feature/fix-suggester-integration

# Or if you want to name it differently:
# git checkout -b feature/your-feature-name
```

## Step 3: Stage and Commit Your Changes
```bash
# Add all changes (including new files)
git add .

# Or add specific files/directories:
# git add fix-suggester/
# git add vulndetect/
# git add safeOps-frontend/

# Commit your changes
git commit -m "Add FixSuggester microservice and integration

- Add FixSuggester FastAPI service for automated security fix generation
- Add VulnDetector service integration
- Add frontend services and types for fix suggestion
- Update API configuration for new services"
```

## Step 4: Push Branch to Remote
```bash
# Push your branch to remote (first time)
git push -u origin feature/fix-suggester-integration

# For subsequent pushes:
# git push
```

## Step 5: Create Merge Request (GitLab)
After pushing, you can create a merge request:

### Option A: Using GitLab Web Interface
1. Go to: https://gitlab.com/safeops-team/SafeOps-LogMiner
2. You'll see a banner suggesting to create a merge request
3. Click "Create merge request"
4. Fill in title and description
5. Select target branch (usually `main`)
6. Submit

### Option B: Using GitLab CLI (if installed)
```bash
# Install GitLab CLI first: https://gitlab.com/gitlab-org/cli
glab mr create --title "Add FixSuggester microservice" --description "Adds FixSuggester service for automated security fix generation" --target-branch main
```

### Option C: Using GitLab API
```bash
# Create MR via curl (replace YOUR_TOKEN with your GitLab token)
curl -X POST "https://gitlab.com/api/v4/projects/safeops-team%2FSafeOps-LogMiner/merge_requests" \
  -H "PRIVATE-TOKEN: YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source_branch": "feature/fix-suggester-integration",
    "target_branch": "main",
    "title": "Add FixSuggester microservice",
    "description": "Adds FixSuggester service for automated security fix generation"
  }'
```

## Complete Workflow (All in One)
```bash
# 1. Pull latest
git fetch origin
git pull origin main

# 2. Create branch
git checkout -b feature/fix-suggester-integration

# 3. Add and commit
git add .
git commit -m "Add FixSuggester microservice and integration"

# 4. Push
git push -u origin feature/fix-suggester-integration

# 5. Then create MR via GitLab web interface or CLI
```

## Alternative: If You Want to Exclude Certain Files
If you want to exclude some files (like logs, error files), create/update `.gitignore`:

```bash
# Add to .gitignore
echo "*.log" >> .gitignore
echo "hs_err_pid*.log" >> .gitignore
echo "venv/" >> .gitignore
echo "__pycache__/" >> .gitignore
echo "*.pyc" >> .gitignore
```

Then add only what you want:
```bash
git add fix-suggester/
git add vulndetect/
git add safeOps-frontend/
git add .gitignore
git commit -m "Add FixSuggester and VulnDetector services"
```

