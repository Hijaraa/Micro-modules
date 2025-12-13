-- V2__insert_default_patterns.sql
INSERT INTO secret_patterns(name, regex, enabled, severity, example)
VALUES
    -- AWS
    ('AWS Access Key ID', 'AKIA[0-9A-Z]{16}', true, 'CRITICAL', 'AKIA...'),
    ('AWS Secret Access Key', $$(?i)aws_secret_access_key\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})["']?$$, true, 'CRITICAL', 'aws_secret_access_key=...'),
    ('AWS Session Token', $$(?i)aws_session_token\s*[:=]\s*[A-Za-z0-9/+=]{100,}$$, true, 'HIGH', 'aws_session_token=...'),

    -- GitHub
    ('GitHub Personal Access Token (ghp_)', 'ghp_[A-Za-z0-9_]{36}', true, 'CRITICAL', 'ghp_...'),
    ('GitHub OAuth Token (gho_)', 'gho_[A-Za-z0-9_]{36}', true, 'HIGH', 'gho_...'),
    ('GitHub App Token (ghs_)', 'ghs_[A-Za-z0-9_]{36}', true, 'HIGH', 'ghs_...'),
    ('GitHub Refresh Token (ghr_)', 'ghr_[A-Za-z0-9_]{36}', true, 'HIGH', 'ghr_...'),
    ('GitHub Actions Token', $$(?i)GITHUB_TOKEN\s*[:=]\s*[A-Za-z0-9_\-]{20,}$$, true, 'MEDIUM', 'GITHUB_TOKEN=...'),

    -- GitLab
    ('GitLab Personal Access Token', $$glpat-[A-Za-z0-9_\-]{20,}$$, true, 'CRITICAL', 'glpat-...'),
    ('GitLab Pipeline Token', $$glptt-[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'glptt-...'),
    ('GitLab Runner Token', $$glrt-[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'glrt-...'),
    ('GitLab Deploy Token', $$(?i)GITLAB_TOKEN\s*[:=]\s*[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'GITLAB_TOKEN=...'),

    -- Jenkins
    ('Jenkins API Token', $$(?i)JENKINS_TOKEN\s*[:=]\s*[A-Za-z0-9]{32,}$$, true, 'HIGH', 'JENKINS_TOKEN=...'),
    ('Jenkins Crumb', $$Jenkins-Crumb:\s*[A-Za-z0-9]{32,}$$, true, 'MEDIUM', 'Jenkins-Crumb:...'),

    -- Google Cloud Platform
    ('GCP API Key', $$AIza[0-9A-Za-z\-_]{35}$$, true, 'CRITICAL', 'AIza...'),
    ('GCP Service Account', $$"type"\s*:\s*"service_account"$$, true, 'CRITICAL', 'service_account JSON'),
    ('GCP OAuth Token', $$ya29\.[0-9A-Za-z\-_]+$$, true, 'HIGH', 'ya29...'),

    -- Azure
    ('Azure Client Secret', $$(?i)azure_client_secret\s*[:=]\s*[A-Za-z0-9\-_.~]{30,}$$, true, 'CRITICAL', 'AZURE_CLIENT_SECRET=...'),
    ('Azure Storage Key', $$(?i)AccountKey\s*=\s*[A-Za-z0-9+/=]{88}$$, true, 'CRITICAL', 'AccountKey=...'),
    ('Azure SAS Token', $$sig=[A-Za-z0-9%]+$$, true, 'HIGH', 'sig=...'),

    -- Private Keys
    ('RSA Private Key', '-----BEGIN RSA PRIVATE KEY-----', true, 'CRITICAL', '-----BEGIN RSA PRIVATE KEY-----'),
    ('OpenSSH Private Key', '-----BEGIN OPENSSH PRIVATE KEY-----', true, 'CRITICAL', '-----BEGIN OPENSSH PRIVATE KEY-----'),
     ('EC Private Key', '-----BEGIN EC PRIVATE KEY-----', true, 'CRITICAL', '-----BEGIN EC PRIVATE KEY-----'),
     ('PGP Private Key', '-----BEGIN PGP PRIVATE KEY BLOCK-----', true, 'CRITICAL', '-----BEGIN PGP PRIVATE KEY BLOCK-----'),
     ('Generic Private Key', '-----BEGIN PRIVATE KEY-----', true, 'CRITICAL', '-----BEGIN PRIVATE KEY-----'),

        -- Docker
     ('Docker Hub Token', $$dckr_pat_[A-Za-z0-9_-]{40,}$$, true, 'HIGH', 'dckr_pat_...'),
     ('Docker Config Auth', $$"auth"\s*:\s*"[A-Za-z0-9+/=]{20,}"$$, true, 'HIGH', '"auth":"..."'),
     ('Container Registry Password', $$(?i)REGISTRY_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'REGISTRY_PASSWORD=...'),

        -- NPM
     ('NPM Token', $$npm_[A-Za-z0-9]{36}$$, true, 'HIGH', 'npm_...'),
     ('NPM Auth Token', $$_authToken\s*=\s*[A-Za-z0-9\-._]{20,}$$, true, 'HIGH', '_authToken=...'),

        -- Slack
     ('Slack Webhook URL', $$https://hooks\.slack\.com/services/[A-Z0-9]+/[A-Z0-9]+/[A-Za-z0-9]+$$, true, 'HIGH', 'https://hooks.slack.com/services/...'),
     ('Slack Bot Token', $$xoxb-[0-9]{10,13}-[0-9]{10,13}-[A-Za-z0-9]{24}$$, true, 'CRITICAL', 'xoxb-...'),
     ('Slack User Token', $$xoxp-[0-9]{10,13}-[0-9]{10,13}-[A-Za-z0-9]{24}$$, true, 'HIGH', 'xoxp-...'),
     ('Slack App Token', $$xapp-[A-Za-z0-9\-]+$$, true, 'HIGH', 'xapp-...'),

        -- Database
     ('PostgreSQL Connection String', $$postgres://[^:]+:([^@\s]+)@$$, true, 'CRITICAL', 'postgres://user:pass@...'),
     ('MySQL Connection String', $$mysql://[^:]+:([^@\s]+)@$$, true, 'CRITICAL', 'mysql://user:pass@...'),
     ('MongoDB Connection String', $$mongodb(\+srv)?://[^:]+:([^@\s]+)@$$, true, 'CRITICAL', 'mongodb://user:pass@...'),
     ('Redis Password', $$(?i)redis.*password\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'redis password=...'),

        -- JWT & Tokens
     ('JWT Token', $$eyJ[A-Za-z0-9_-]*\.eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*$$, true, 'HIGH', 'eyJ...'),
     ('Bearer Token', $$(?i)bearer\s+[A-Za-z0-9\-._~+/]+=*$$, true, 'HIGH', 'Bearer ...'),
     ('Basic Auth', $$(?i)basic\s+[A-Za-z0-9+/=]{20,}$$, true, 'MEDIUM', 'Basic ...'),

        -- Generic
     ('Generic API Key Pattern', $$(?i)(api[_-]?key|apikey|api[_-]?token)\s*[:=]\s*["']?([A-Za-z0-9\-_.]{20,})["']?$$, true, 'HIGH', 'api_key=...'),
    ('Generic Secret Pattern', $$(?i)(secret|password|passwd|pwd)\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%^&*]{8,})["']?$$, true, 'MEDIUM', 'password=...'),

         -- Other services
         ('Heroku API Key', $$[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$$, true, 'HIGH', 'UUID format'),
      ('Stripe Secret Key', $$sk_live_[0-9a-zA-Z]{24,}$$, true, 'CRITICAL', 'sk_live_...'),
      ('Stripe Restricted Key', $$rk_live_[0-9a-zA-Z]{24,}$$, true, 'HIGH', 'rk_live_...'),
      ('Twilio API Key', $$SK[0-9a-f]{32}$$, true, 'HIGH', 'SK...'),
      ('Twilio Account SID', $$AC[0-9a-f]{32}$$, true, 'MEDIUM', 'AC...'),
      ('SendGrid API Key', $$SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$$, true, 'HIGH', 'SG...'),
      ('Terraform Cloud Token', $$[A-Za-z0-9]{14}\.atlasv1\.[A-Za-z0-9\-_]{60,}$$, true, 'HIGH', '...atlasv1...'),
      ('SSH Private Key (DSA)', '-----BEGIN DSA PRIVATE KEY-----', true, 'CRITICAL', '-----BEGIN DSA PRIVATE KEY-----'),
      ('High Entropy String (Base64)', $$[A-Za-z0-9+/]{40,}={0,2}$$, false, 'LOW', 'Long base64 (disabled by default)'),
      ('Long Hex String', $$\b[a-f0-9]{64,}\b$$, true, 'MEDIUM', '64+ hex chars');
