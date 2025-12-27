# Git Commands: Pull, Create Branch, and Create Pull Request

## Complete Workflow Commands

### Step 1: Pull Latest Changes from Main
```bash
# Fetch all latest changes from remote
git fetch origin

# Pull latest changes from main branch
git pull origin main
```

### Step 2: Create a New Branch from Main
```bash
# Create and switch to a new branch (replace 'your-branch-name' with your desired name)
git checkout -b feature/your-branch-name

# Example branch names:
# git checkout -b feature/fix-suggester-integration
# git checkout -b feature/add-vulndetector
# git checkout -b bugfix/fix-logging-issue
```

### Step 3: Stage and Commit Your Changes
```bash
# Add all changes (including new files)
git add .

# Or add specific files/directories:
# git add fix-suggester/
# git add vulndetect/
# git add safeOps-frontend/

# Commit your changes with a descriptive message
git commit -m "Add FixSuggester and VulnDetector microservices

- Add FixSuggester FastAPI service for automated security fix generation
- Add VulnDetector service for vulnerability detection
- Add frontend services and types for fix suggestion
- Update API configuration for new services"
```

### Step 4: Push Branch to Remote
```bash
# Push your branch to remote (first time - sets upstream)
git push -u origin feature/your-branch-name

# For subsequent pushes on the same branch:
# git push
```

### Step 5: Create Merge Request (Pull Request) in GitLab

#### Option A: Using GitLab Web Interface (Recommended)
1. After pushing, GitLab will show a banner with a link to create a merge request
2. Or go to: https://gitlab.com/safeops-team/SafeOps-LogMiner/-/merge_requests/new
3. Select your branch as source and `main` as target
4. Fill in title and description
5. Submit the merge request

#### Option B: Using GitLab CLI (if installed)
```bash
# Install GitLab CLI first: https://gitlab.com/gitlab-org/cli
# Then create MR:
glab mr create --title "Add FixSuggester and VulnDetector microservices" \
  --description "Adds FixSuggester service for automated security fix generation and VulnDetector for vulnerability detection" \
  --target-branch main
```

#### Option C: Using GitLab API with curl
```bash
# Replace YOUR_TOKEN with your GitLab personal access token
# Get token from: https://gitlab.com/-/user_settings/personal_access_tokens
curl -X POST "https://gitlab.com/api/v4/projects/safeops-team%2FSafeOps-LogMiner/merge_requests" \
  -H "PRIVATE-TOKEN: YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source_branch": "feature/your-branch-name",
    "target_branch": "main",
    "title": "Add FixSuggester and VulnDetector microservices",
    "description": "Adds FixSuggester service for automated security fix generation and VulnDetector for vulnerability detection"
  }'
```

## Quick One-Liner Sequence (Copy & Paste)

```bash
# Pull latest, create branch, add, commit, and push
git fetch origin && \
git pull origin main && \
git checkout -b feature/fix-suggester-integration && \
git add . && \
git commit -m "Add FixSuggester and VulnDetector microservices" && \
git push -u origin feature/fix-suggester-integration
```

Then create the merge request via GitLab web interface.

## Alternative: Exclude Unwanted Files

If you want to exclude certain files (logs, error files, venv), update `.gitignore` first:

```bash
# Add to .gitignore
echo "*.log" >> .gitignore
echo "hs_err_pid*.log" >> .gitignore
echo "venv/" >> .gitignore
echo "__pycache__/" >> .gitignore
echo "*.pyc" >> .gitignore
echo ".env" >> .gitignore

# Then add only what you want
git add fix-suggester/
git add vulndetect/
git add safeOps-frontend/
git add .gitignore
git commit -m "Add FixSuggester and VulnDetector services"
git push -u origin feature/fix-suggester-integration
```

