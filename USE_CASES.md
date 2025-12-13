# SafeOps LogCollector – Simple Use Case Diagram Description

This document provides a simple, high‑level description of the system’s Use Case Diagram so stakeholders can quickly understand who interacts with the LogCollector and what they can do.

Actors
- DevOps Engineer (primary): Configures integrations and retrieves logs.
- Platform Admin: Manages users, roles, and security settings.
- Developer: Triggers collections for specific builds/pipelines and checks logs.
- External CI Platforms: GitHub, GitLab, Jenkins (send events via webhooks and provide logs via APIs).
- Monitoring/Operations: Observes health and metrics (can be a person or a monitoring system).

Primary Use Cases
- Configure Integrations
  - Set API credentials for GitHub, GitLab, Jenkins
  - Configure webhook secrets and endpoints
- Receive CI/CD Webhooks
  - Accept events from GitHub/GitLab/Jenkins
  - Validate signatures/secrets
  - Enqueue processing for async handling
- Collect Logs On Demand (API)
  - Fetch logs for a specific run/pipeline/build
  - Fetch recent runs/pipelines/builds per project/repo/job
- Store Logs
  - Persist raw logs and metadata in MongoDB
- View and Query Logs
  - Get logs by ID, platform, repository/project, or external reference
  - Get basic statistics (counts, statuses)
- Retry Failed Collections
  - Reprocess failed webhook events or collection attempts
- Monitor and Operate
  - Check health/metrics via Actuator endpoints
  - Observe Prometheus metrics
- Manage Access and Roles
  - Authenticate (JWT)
  - Request/approve role changes (e.g., USER, ADMIN)

Key Relationships (at a glance)
- DevOps Engineer includes: Configure Integrations, Collect Logs On Demand, View and Query Logs, Retry Failed Collections
- Platform Admin includes: Manage Access and Roles, Monitor and Operate
- Developer includes: Collect Logs On Demand, View and Query Logs
- External CI Platforms trigger: Receive CI/CD Webhooks
- Store Logs is included by both Receive CI/CD Webhooks and Collect Logs On Demand

Optional PlantUML Snippet (to generate a diagram)
```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle

actor "DevOps Engineer" as DevOps
actor "Platform Admin" as Admin
actor Developer as Dev
actor "GitHub/GitLab/Jenkins" as CI
actor "Monitoring System" as Mon

usecase "Configure Integrations" as UC_Config
usecase "Receive CI/CD Webhooks" as UC_Webhooks
usecase "Collect Logs On Demand" as UC_Collect
usecase "Store Logs" as UC_Store
usecase "View & Query Logs" as UC_Query
usecase "Retry Failed Collections" as UC_Retry
usecase "Monitor & Operate" as UC_Monitor
usecase "Manage Access & Roles" as UC_Access

DevOps --> UC_Config
DevOps --> UC_Collect
DevOps --> UC_Query
DevOps --> UC_Retry

Admin --> UC_Access
Admin --> UC_Monitor

Dev --> UC_Collect
Dev --> UC_Query

CI --> UC_Webhooks

UC_Webhooks --> UC_Store
UC_Collect  --> UC_Store

Mon --> UC_Monitor
@enduml
```

How to Use
- Read the actor and use case lists for a quick understanding of scope.
- If you need a visual diagram, copy the PlantUML block into any PlantUML renderer (or an IDE/plugin) to generate the image.
