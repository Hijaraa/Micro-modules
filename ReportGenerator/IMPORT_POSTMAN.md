# How to Import Postman Collection

## Quick Import Steps

### Method 1: Direct Import

1. **Open Postman**
2. Click **Import** button (top left corner)
3. Drag and drop `ReportGenerator.postman_collection.json` file
4. Click **Import**

### Method 2: From File

1. **Open Postman**
2. Click **Import**
3. Click **Upload Files**
4. Select `ReportGenerator.postman_collection.json`
5. Click **Import**

### Method 3: From URL (if hosted)

1. **Open Postman**
2. Click **Import**
3. Click **Link** tab
4. Paste the URL to the collection JSON
5. Click **Continue** → **Import**

## After Import

1. **Set Environment Variables:**
   - Click **Environments** (left sidebar)
   - Create new environment: `ReportGenerator Local`
   - Add variable: `base_url` = `http://localhost:8085`
   - Add variable: `report_id` = `test-report-123`
   - Add variable: `project_name` = `test-project`
   - Save and select it

2. **Start Testing:**
   - Expand "Health & Status" folder
   - Click "Health Check"
   - Click **Send**
   - Should see: `"Report Generator Service is running"`

## Collection Structure

```
ReportGenerator API
├── Health & Status
│   ├── Health Check
│   ├── Actuator Health
│   ├── Actuator Info
│   └── Actuator Metrics
├── Reports
│   ├── Get Report by ID (PDF)
│   ├── Get Report by ID (HTML)
│   ├── Get Report by ID (SARIF)
│   └── Get Reports by Project
└── Documentation
    ├── Swagger UI
    └── OpenAPI JSON
```

## Variables

The collection uses these variables:
- `{{base_url}}` - Base URL (default: http://localhost:8085)
- `{{report_id}}` - Report ID to test with
- `{{project_name}}` - Project name to query

Update these in your Postman environment!

---

**Ready to test! Import the collection and start testing! 🎉**


