# API Endpoints Update - Spring Boot Integration

## ✅ Updated API Service to Match Spring Boot Backend

All API endpoints in `lib/services/logs.service.ts` have been updated to match the actual Spring Boot controller endpoints.

## 📋 Changes Made

### 1. **GitHub Collection** ✅
**Before:** `POST /api/logs/github/collect` (with body)
**After:**
- Single run: `POST /api/logs/github/{owner}/{repo}/{runId}`
- Recent runs: `POST /api/logs/github/{owner}/{repo}/recent?limit=10`

**Response:** Single `LogResponse` for single run, `List<LogResponse>` for recent

### 2. **GitLab Collection** ✅
**Before:** `POST /api/logs/gitlab/collect` (with body)
**After:**
- Single pipeline: `POST /api/logs/gitlab/{projectId}/{pipelineId}`
- Recent pipelines: `POST /api/logs/gitlab/{projectId}/recent?limit=10`

**Response:** Single `LogResponse` for single pipeline, `List<LogResponse>` for recent

### 3. **Jenkins Collection** ✅
**Before:** `POST /api/logs/jenkins/collect` (with body)
**After:**
- Single build: `POST /api/logs/jenkins/{jobName}/{buildNumber}`
- Recent builds: `POST /api/logs/jenkins/{jobName}/recent?limit=10`

**Response:** Single `LogResponse` for single build, `List<LogResponse>` for recent

### 4. **Jenkins Jobs** ✅
**Before:** Expected `List<JenkinsJob>` with `{name, url}`
**After:** Backend returns `List<String>` (job names only)
- Service now converts `string[]` to `JenkinsJob[]` format

### 5. **Get All Logs** ✅
**Before:** Expected `GET /api/logs` with filters
**After:** Backend doesn't have unified endpoint
- Uses `/api/logs/platform/{platform}` if platform filter is set
- Uses `/api/logs/repository/{repository}` if repository filter is set
- Fetches all platforms and combines if no filters
- Applies status filter and pagination client-side

### 6. **Get Logs by Platform** ✅
**Before:** Expected paginated response
**After:** `GET /api/logs/platform/{platform}` returns `List<LogResponse>` (not paginated)
- Removed pagination parameter
- Pagination handled client-side if needed

### 7. **Get Log by External ID** ✅
**Before:** `GET /api/logs/external/{logId}?platform={platform}`
**After:** `GET /api/logs/external/{logId}` (no platform query param)

### 8. **Statistics** ✅
**Before:** Expected `LogStats` interface directly
**After:** Backend returns `Map<String, Object>`
- Service transforms map to `LogStats` interface
- Calculates `total_logs`, `success_rate`, `failure_rate`
- Handles missing fields with defaults

## 🔧 Implementation Details

### Collection Functions
All collection functions now:
- Use path parameters instead of request body
- Handle both single and recent collection
- Return arrays (normalize single response to array)
- Properly encode URL parameters

### Get Logs Function
The `getLogs()` function now:
- Checks for repository filter first → uses repository endpoint
- Checks for platform filter → uses platform endpoint
- Otherwise → fetches all platforms and combines
- Applies status filter client-side
- Applies pagination client-side

### Statistics Function
The `getLogStats()` function now:
- Receives `Map<String, Object>` from backend
- Transforms to `LogStats` interface
- Calculates aggregated totals
- Calculates success/failure rates
- Provides defaults for missing values

## ✅ All Endpoints Now Match Backend

| Frontend Function | Backend Endpoint | Method | Status |
|------------------|------------------|--------|--------|
| `collectGitHubLogs()` | `/api/logs/github/{owner}/{repo}/{runId}` | POST | ✅ |
| `collectGitHubLogs()` (recent) | `/api/logs/github/{owner}/{repo}/recent` | POST | ✅ |
| `collectGitLabLogs()` | `/api/logs/gitlab/{projectId}/{pipelineId}` | POST | ✅ |
| `collectGitLabLogs()` (recent) | `/api/logs/gitlab/{projectId}/recent` | POST | ✅ |
| `collectJenkinsLogs()` | `/api/logs/jenkins/{jobName}/{buildNumber}` | POST | ✅ |
| `collectJenkinsLogs()` (recent) | `/api/logs/jenkins/{jobName}/recent` | POST | ✅ |
| `getJenkinsJobs()` | `/api/logs/jenkins/jobs` | GET | ✅ |
| `getLogs()` | Uses platform/repository endpoints | GET | ✅ |
| `getLogsByPlatform()` | `/api/logs/platform/{platform}` | GET | ✅ |
| `getLogsByRepository()` | `/api/logs/repository/{repository}` | GET | ✅ |
| `getLogById()` | `/api/logs/{id}` | GET | ✅ |
| `getLogByExternalId()` | `/api/logs/external/{logId}` | GET | ✅ |
| `deleteLog()` | `/api/logs/{id}` | DELETE | ✅ |
| `getLogStats()` | `/api/logs/stats` | GET | ✅ |
| `uploadLog()` | `/api/logs/upload` | POST | ✅ |

## 🎯 Ready for Testing

All API calls now match the Spring Boot backend endpoints. The frontend should work correctly with your backend API.

