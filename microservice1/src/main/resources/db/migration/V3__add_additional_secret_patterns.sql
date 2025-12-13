-- V3__add_additional_secret_patterns.sql
-- Ajout de patterns supplémentaires pour une couverture complète des secrets CI/CD

INSERT INTO secret_patterns(name, regex, enabled, severity, example)
VALUES
    -- CI/CD Platforms
    ('CircleCI Token', $$ccp_[A-Za-z0-9]{64}$$, true, 'HIGH', 'ccp_...'),
    ('CircleCI Personal Token', $$(?i)CIRCLE_TOKEN\s*[:=]\s*[A-Za-z0-9]{40,}$$, true, 'HIGH', 'CIRCLE_TOKEN=...'),
    ('Travis CI Token', $$(?i)TRAVIS_TOKEN\s*[:=]\s*[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'TRAVIS_TOKEN=...'),
    ('Bitbucket App Password', $$(?i)BITBUCKET_PASSWORD\s*[:=]\s*[A-Za-z0-9_\-]{16,}$$, true, 'HIGH', 'BITBUCKET_PASSWORD=...'),
    ('Bitbucket Access Token', $$(?i)BITBUCKET_TOKEN\s*[:=]\s*[A-Za-z0-9_\-]{32,}$$, true, 'HIGH', 'BITBUCKET_TOKEN=...'),
    ('Drone CI Token', $$(?i)DRONE_TOKEN\s*[:=]\s*[A-Za-z0-9]{32,}$$, true, 'HIGH', 'DRONE_TOKEN=...'),
    ('TeamCity Token', $$(?i)TEAMCITY_TOKEN\s*[:=]\s*[A-Za-z0-9]{16,}$$, true, 'HIGH', 'TEAMCITY_TOKEN=...'),

    -- Artifact Repositories
    ('SonarQube Token', $$sqp_[A-Za-z0-9]{40}$$, true, 'HIGH', 'sqp_...'),
    ('SonarCloud Token', $$squ_[A-Za-z0-9]{40}$$, true, 'HIGH', 'squ_...'),
    ('SonarQube Legacy Token', $$(?i)SONAR_TOKEN\s*[:=]\s*[A-Za-z0-9]{40,}$$, true, 'HIGH', 'SONAR_TOKEN=...'),
    ('Nexus Repository Password', $$(?i)NEXUS_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{8,})["']?$$, true, 'HIGH', 'NEXUS_PASSWORD=...'),
    ('Nexus Repository Token', $$(?i)NEXUS_TOKEN\s*[:=]\s*[A-Za-z0-9]{32,}$$, true, 'HIGH', 'NEXUS_TOKEN=...'),
    ('JFrog Artifactory Token', $$(?i)ARTIFACTORY_TOKEN\s*[:=]\s*[A-Za-z0-9]{64,}$$, true, 'HIGH', 'ARTIFACTORY_TOKEN=...'),
    ('JFrog Artifactory API Key', $$AKC[a-zA-Z0-9]{10,}$$, true, 'HIGH', 'AKC...'),
    ('Maven Repository Password', $$(?i)<password>([^<]{8,})</password>$$, true, 'HIGH', 'settings.xml password'),
    ('CodeClimate Token', $$(?i)CODECLIMATE_TOKEN\s*[:=]\s*[A-Za-z0-9]{64,}$$, true, 'MEDIUM', 'CODECLIMATE_TOKEN=...'),
    ('Codecov Token', $$(?i)CODECOV_TOKEN\s*[:=]\s*[A-Za-z0-9\-]{36,}$$, true, 'MEDIUM', 'CODECOV_TOKEN=...'),

    -- Cloud Providers
    ('DigitalOcean Token', $$dop_v1_[A-Za-z0-9]{64}$$, true, 'HIGH', 'dop_v1_...'),
    ('DigitalOcean Personal Token', $$(?i)DIGITALOCEAN_TOKEN\s*[:=]\s*[A-Za-z0-9]{64}$$, true, 'HIGH', 'DIGITALOCEAN_TOKEN=...'),
    ('Cloudflare API Token', $$(?i)CF_API_TOKEN\s*[:=]\s*[A-Za-z0-9_-]{40}$$, true, 'HIGH', 'CF_API_TOKEN=...'),
    ('Cloudflare Global API Key', $$(?i)CF_API_KEY\s*[:=]\s*[a-f0-9]{37}$$, true, 'HIGH', 'CF_API_KEY=...'),
    ('Linode API Token', $$(?i)LINODE_TOKEN\s*[:=]\s*[A-Za-z0-9]{64}$$, true, 'HIGH', 'LINODE_TOKEN=...'),
    ('Alibaba Cloud Access Key', $$LTAI[A-Za-z0-9]{12,20}$$, true, 'HIGH', 'LTAI...'),
    ('Alibaba Cloud Secret Key', $$(?i)ALIBABA_SECRET\s*[:=]\s*[A-Za-z0-9]{30}$$, true, 'CRITICAL', 'ALIBABA_SECRET=...'),
    ('Oracle Cloud API Key', $$(?i)OCI_API_KEY\s*[:=]\s*[A-Za-z0-9+/=]{100,}$$, true, 'HIGH', 'OCI_API_KEY=...'),
    ('IBM Cloud API Key', $$(?i)IBMCLOUD_API_KEY\s*[:=]\s*[A-Za-z0-9_\-]{44}$$, true, 'HIGH', 'IBMCLOUD_API_KEY=...'),

    -- Container Registries
    ('Docker Registry Token', $$(?i)DOCKER_TOKEN\s*[:=]\s*[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'DOCKER_TOKEN=...'),
    ('GitHub Container Registry Token', $$ghcr_[A-Za-z0-9_]{36}$$, true, 'HIGH', 'ghcr_...'),
    ('GitLab Container Registry Token', $$(?i)CI_REGISTRY_PASSWORD\s*[:=]\s*[A-Za-z0-9_\-]{20,}$$, true, 'HIGH', 'CI_REGISTRY_PASSWORD=...'),
    ('Quay.io Robot Token', $$(?i)QUAY_ROBOT_TOKEN\s*[:=]\s*[A-Za-z0-9+/=]{100,}$$, true, 'HIGH', 'QUAY_ROBOT_TOKEN=...'),
    ('Harbor Registry Password', $$(?i)HARBOR_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'HARBOR_PASSWORD=...'),
    ('JFrog Container Registry Token', $$(?i)JFROG_DOCKER_TOKEN\s*[:=]\s*[A-Za-z0-9]{40,}$$, true, 'HIGH', 'JFROG_DOCKER_TOKEN=...'),

    -- Package Managers
    ('PyPI Token', $$pypi-AgEIcHlwaS5vcmc[A-Za-z0-9\-_]{50,}$$, true, 'HIGH', 'pypi-AgE...'),
    ('PyPI Upload Token', $$(?i)TWINE_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{20,}$$, true, 'HIGH', 'TWINE_PASSWORD=...'),
    ('RubyGems API Key', $$(?i)RUBYGEMS_API_KEY\s*[:=]\s*[a-f0-9]{32}$$, true, 'HIGH', 'RUBYGEMS_API_KEY=...'),
    ('Cargo Token (Rust)', $$(?i)CARGO_TOKEN\s*[:=]\s*[A-Za-z0-9\-_]{22}$$, true, 'HIGH', 'CARGO_TOKEN=...'),
    ('NuGet API Key', $$(?i)NUGET_API_KEY\s*[:=]\s*[A-Za-z0-9\-]{32,}$$, true, 'HIGH', 'NUGET_API_KEY=...'),
    ('Composer Token (PHP)', $$(?i)COMPOSER_TOKEN\s*[:=]\s*[A-Za-z0-9]{40}$$, true, 'HIGH', 'COMPOSER_TOKEN=...'),
    ('Gradle Publish Key', $$(?i)GRADLE_PUBLISH_KEY\s*[:=]\s*[A-Za-z0-9]{32,}$$, true, 'HIGH', 'GRADLE_PUBLISH_KEY=...'),

    -- Communication
    ('Discord Bot Token', $$[MN][A-Za-z\d]{23,25}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{27,38}$$, true, 'HIGH', 'Discord bot token'),
    ('Discord Webhook', $$https://discord(app)?\.com/api/webhooks/\d+/[A-Za-z0-9_-]+$$, true, 'HIGH', 'Discord webhook URL'),
    ('Discord Client Secret', $$(?i)DISCORD_CLIENT_SECRET\s*[:=]\s*[A-Za-z0-9_\-]{32}$$, true, 'HIGH', 'DISCORD_CLIENT_SECRET=...'),
    ('Telegram Bot Token', $$\d{8,10}:[A-Za-z0-9_-]{35}$$, true, 'HIGH', '123456789:ABC...'),
    ('Telegram API Hash', $$(?i)TELEGRAM_API_HASH\s*[:=]\s*[a-f0-9]{32}$$, true, 'HIGH', 'TELEGRAM_API_HASH=...'),
    ('Microsoft Teams Webhook', $$https://[a-z0-9]+\.webhook\.office\.com/webhookb2/[A-Za-z0-9@/\-]+$$, true, 'HIGH', 'MS Teams webhook'),
    ('Twilio Auth Token', $$(?i)TWILIO_AUTH_TOKEN\s*[:=]\s*[a-f0-9]{32}$$, true, 'HIGH', 'TWILIO_AUTH_TOKEN=...'),

    -- Infrastructure
    ('Kubernetes Service Account Token', $$eyJhbGciOiJSUzI1NiIsImtpZCI6[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+$$, true, 'CRITICAL', 'K8s SA token (JWT)'),
    ('kubectl Config Certificate', $$(?i)certificate-authority-data:\s*[A-Za-z0-9+/=]{100,}$$, true, 'CRITICAL', 'kubectl config cert'),
    ('kubectl Client Certificate', $$(?i)client-certificate-data:\s*[A-Za-z0-9+/=]{100,}$$, true, 'CRITICAL', 'kubectl client cert'),
    ('kubectl Client Key', $$(?i)client-key-data:\s*[A-Za-z0-9+/=]{100,}$$, true, 'CRITICAL', 'kubectl client key'),
    ('Ansible Vault Password', $$\$ANSIBLE_VAULT;[0-9.]+;AES256$$, true, 'HIGH', 'Ansible Vault encrypted'),
    ('Ansible Vault ID', $$(?i)ANSIBLE_VAULT_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'ANSIBLE_VAULT_PASSWORD=...'),
    ('HashiCorp Vault Token', $$hvs\.[A-Za-z0-9_\-]{90,}$$, true, 'CRITICAL', 'hvs...'),
    ('Vault Root Token', $$s\.[A-Za-z0-9]{24}$$, true, 'CRITICAL', 's.xyz... (root token)'),
    ('Vault Unwrap Token', $$(?i)VAULT_TOKEN\s*[:=]\s*[A-Za-z0-9.\-_]{20,}$$, true, 'CRITICAL', 'VAULT_TOKEN=...'),
    ('Consul ACL Token', $$(?i)CONSUL_HTTP_TOKEN\s*[:=]\s*[a-f0-9\-]{36}$$, true, 'HIGH', 'CONSUL_HTTP_TOKEN=...'),
    ('Nomad Secret ID', $$(?i)NOMAD_TOKEN\s*[:=]\s*[a-f0-9\-]{36}$$, true, 'HIGH', 'NOMAD_TOKEN=...'),
    ('Chef Client Key', $$(?i)CHEF_CLIENT_KEY\s*[:=]\s*-----BEGIN RSA PRIVATE KEY-----$$, true, 'CRITICAL', 'Chef client key'),

    -- Databases
    ('Apache Cassandra Password', $$(?i)CASSANDRA_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{8,})["']?$$, true, 'HIGH', 'CASSANDRA_PASSWORD=...'),
    ('Elasticsearch Password', $$(?i)ELASTIC_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{8,})["']?$$, true, 'HIGH', 'ELASTIC_PASSWORD=...'),
    ('Elasticsearch API Key', $$(?i)ELASTIC_API_KEY\s*[:=]\s*[A-Za-z0-9_\-=]{20,}$$, true, 'HIGH', 'ELASTIC_API_KEY=...'),
    ('RabbitMQ Password', $$(?i)RABBITMQ_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{8,})["']?$$, true, 'HIGH', 'RABBITMQ_PASSWORD=...'),
    ('RabbitMQ Erlang Cookie', $$(?i)RABBITMQ_ERLANG_COOKIE\s*[:=]\s*[A-Za-z0-9]{20,}$$, true, 'HIGH', 'RABBITMQ_ERLANG_COOKIE=...'),
    ('InfluxDB Token', $$(?i)INFLUXDB_TOKEN\s*[:=]\s*[A-Za-z0-9_\-=]{88}$$, true, 'HIGH', 'INFLUXDB_TOKEN=...'),
    ('CouchDB Admin Password', $$(?i)COUCHDB_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'COUCHDB_PASSWORD=...'),
    ('Neo4j Password', $$(?i)NEO4J_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'HIGH', 'NEO4J_PASSWORD=...'),
    ('Oracle Database Password', $$(?i)ORACLE_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.@#$%]{8,}$$, true, 'HIGH', 'ORACLE_PASSWORD=...'),
    ('Microsoft SQL Server Password', $$(?i)MSSQL_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.@#$%]{8,}$$, true, 'HIGH', 'MSSQL_PASSWORD=...'),

    -- Monitoring
    ('Datadog API Key', $$(?i)DATADOG_API_KEY\s*[:=]\s*[a-f0-9]{32}$$, true, 'HIGH', 'DATADOG_API_KEY=...'),
    ('Datadog Application Key', $$(?i)DATADOG_APP_KEY\s*[:=]\s*[a-f0-9]{40}$$, true, 'HIGH', 'DATADOG_APP_KEY=...'),
    ('New Relic License Key', $$NRAK-[A-Z0-9]{27}$$, true, 'HIGH', 'NRAK-...'),
    ('New Relic API Key', $$(?i)NEW_RELIC_API_KEY\s*[:=]\s*NRAK-[A-Z0-9]{27}$$, true, 'HIGH', 'NEW_RELIC_API_KEY=...'),
    ('New Relic Insights Insert Key', $$NRII-[A-Za-z0-9_\-]{32}$$, true, 'HIGH', 'NRII-...'),
    ('Sentry DSN', $$https://[a-f0-9]{32}@[a-z0-9.-]+/\d+$$, true, 'MEDIUM', 'Sentry DSN URL'),
    ('Sentry Auth Token', $$(?i)SENTRY_AUTH_TOKEN\s*[:=]\s*[a-f0-9]{64}$$, true, 'HIGH', 'SENTRY_AUTH_TOKEN=...'),
    ('PagerDuty API Token', $$(?i)PAGERDUTY_TOKEN\s*[:=]\s*[a-z]{1,}\+[a-zA-Z0-9_\-]{19}$$, true, 'MEDIUM', 'PAGERDUTY_TOKEN=...'),
    ('Grafana API Key', $$eyJrIjoi[A-Za-z0-9_\-]{40,}$$, true, 'HIGH', 'Grafana API Key (JWT-like)'),
    ('Grafana Service Account Token', $$glsa_[A-Za-z0-9_]{32}_[a-f0-9]{8}$$, true, 'HIGH', 'glsa_...'),
    ('Prometheus Basic Auth', $$(?i)prometheus.*basic_auth_password\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'MEDIUM', 'Prometheus basic auth'),
    ('Splunk Token', $$(?i)SPLUNK_TOKEN\s*[:=]\s*[A-Za-z0-9\-]{36}$$, true, 'HIGH', 'SPLUNK_TOKEN=...'),
    ('AppDynamics API Key', $$(?i)APPDYNAMICS_API_KEY\s*[:=]\s*[a-f0-9\-]{36}$$, true, 'HIGH', 'APPDYNAMICS_API_KEY=...'),

    -- Email Services
    ('Mailgun API Key', $$key-[0-9a-zA-Z]{32}$$, true, 'HIGH', 'key-...'),
    ('Mailgun Private Key', $$(?i)MAILGUN_API_KEY\s*[:=]\s*key-[0-9a-zA-Z]{32}$$, true, 'HIGH', 'MAILGUN_API_KEY=...'),
    ('Mailchimp API Key', $$[0-9a-f]{32}-us\d+$$, true, 'HIGH', 'Mailchimp API key with region'),
    ('Postmark API Token', $$(?i)POSTMARK_API_TOKEN\s*[:=]\s*[a-f0-9\-]{36}$$, true, 'HIGH', 'POSTMARK_API_TOKEN=...'),
    ('Amazon SES SMTP Password', $$(?i)SES_SMTP_PASSWORD\s*[:=]\s*[A-Za-z0-9+/=]{44}$$, true, 'HIGH', 'SES_SMTP_PASSWORD=...'),

    -- Payment Gateways
    ('Stripe Test Secret Key', $$sk_test_[0-9a-zA-Z]{24,}$$, true, 'MEDIUM', 'sk_test_... (test mode)'),
    ('Stripe Test Publishable Key', $$pk_test_[0-9a-zA-Z]{24,}$$, true, 'LOW', 'pk_test_... (public, test)'),
    ('PayPal Client Secret', $$(?i)PAYPAL_CLIENT_SECRET\s*[:=]\s*[A-Za-z0-9\-_]{32,}$$, true, 'CRITICAL', 'PAYPAL_CLIENT_SECRET=...'),
    ('PayPal Braintree Token', $$access_token\$production\$[a-z0-9]{16}\$[a-f0-9]{32}$$, true, 'CRITICAL', 'PayPal Braintree'),
    ('Square Access Token', $$sq0atp-[0-9A-Za-z\-_]{22}$$, true, 'HIGH', 'sq0atp-...'),
    ('Square OAuth Secret', $$sq0csp-[0-9A-Za-z\-_]{43}$$, true, 'CRITICAL', 'sq0csp-...'),
    ('Adyen API Key', $$(?i)ADYEN_API_KEY\s*[:=]\s*[A-Za-z0-9]{32,}$$, true, 'HIGH', 'ADYEN_API_KEY=...'),

    -- Security & Certificates
    ('SSL Certificate', '-----BEGIN CERTIFICATE-----', true, 'MEDIUM', 'SSL Certificate'),
    ('Java Keystore Password', $$(?i)KEYSTORE_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{6,})["']?$$, true, 'HIGH', 'KEYSTORE_PASSWORD=...'),
    ('Java Truststore Password', $$(?i)TRUSTSTORE_PASSWORD\s*[:=]\s*["']?([A-Za-z0-9\-_.@#$%]{6,})["']?$$, true, 'HIGH', 'TRUSTSTORE_PASSWORD=...'),
    ('PKCS12 Certificate', '-----BEGIN PKCS12-----', true, 'HIGH', '-----BEGIN PKCS12-----'),

    -- OAuth & SSO
    ('OAuth Client Secret', $$(?i)CLIENT_SECRET\s*[:=]\s*["']?([A-Za-z0-9\-_.~]{20,})["']?$$, true, 'CRITICAL', 'CLIENT_SECRET=...'),
     ('OAuth Refresh Token', $$(?i)REFRESH_TOKEN\s*[:=]\s*["']?([A-Za-z0-9\-_.~+/=]{20,})["']?$$, true, 'HIGH', 'REFRESH_TOKEN=...'),
    ('Auth0 Client Secret', $$(?i)AUTH0_CLIENT_SECRET\s*[:=]\s*[A-Za-z0-9\-_]{32,}$$, true, 'CRITICAL', 'AUTH0_CLIENT_SECRET=...'),
    ('Auth0 Management Token', $$(?i)AUTH0_TOKEN\s*[:=]\s*eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+$$, true, 'HIGH', 'AUTH0_TOKEN=...'),
    ('Okta API Token', $$(?i)OKTA_TOKEN\s*[:=]\s*[A-Za-z0-9]{42}$$, true, 'HIGH', 'OKTA_TOKEN=...'),
    ('Okta Client Secret', $$(?i)OKTA_CLIENT_SECRET\s*[:=]\s*[A-Za-z0-9\-_]{64}$$, true, 'CRITICAL', 'OKTA_CLIENT_SECRET=...'),
    ('Keycloak Client Secret', $$(?i)KEYCLOAK_CLIENT_SECRET\s*[:=]\s*[A-Za-z0-9\-]{36}$$, true, 'CRITICAL', 'KEYCLOAK_CLIENT_SECRET=...'),

    -- Version Control
    ('GitLab Runner Registration Token', $$GR1348941[A-Za-z0-9_\-]{20}$$, true, 'HIGH', 'GitLab runner token'),
    ('Bitbucket Server Token', $$(?i)BITBUCKET_SERVER_TOKEN\s*[:=]\s*[A-Za-z0-9]{40,}$$, true, 'HIGH', 'BITBUCKET_SERVER_TOKEN=...'),
    ('Gitea Access Token', $$(?i)GITEA_TOKEN\s*[:=]\s*[a-f0-9]{40}$$, true, 'HIGH', 'GITEA_TOKEN=...'),

    -- Mobile Development
    ('Firebase Cloud Messaging Key', $$(?i)FCM_SERVER_KEY\s*[:=]\s*[A-Za-z0-9:_\-]{100,}$$, true, 'HIGH', 'FCM_SERVER_KEY=...'),
    ('Firebase Web API Key', $$(?i)FIREBASE_API_KEY\s*[:=]\s*AIza[0-9A-Za-z\-_]{35}$$, true, 'HIGH', 'FIREBASE_API_KEY=...'),
    ('Apple App Store Connect Key', $$(?i)APP_STORE_CONNECT_KEY\s*[:=]\s*[A-Z0-9]{10}$$, true, 'HIGH', 'APP_STORE_CONNECT_KEY=...'),
    ('Google Play Service Account', $$"type"\s*:\s*"service_account".*"project_id"$$, true, 'CRITICAL', 'Google Play service account JSON'),

    -- Testing & QA
    ('BrowserStack Access Key', $$(?i)BROWSERSTACK_ACCESS_KEY\s*[:=]\s*[A-Za-z0-9]{20}$$, true, 'MEDIUM', 'BROWSERSTACK_ACCESS_KEY=...'),
    ('Sauce Labs Access Key', $$(?i)SAUCE_ACCESS_KEY\s*[:=]\s*[a-f0-9\-]{36}$$, true, 'MEDIUM', 'SAUCE_ACCESS_KEY=...'),
    ('Selenium Grid Password', $$(?i)GRID_PASSWORD\s*[:=]\s*[A-Za-z0-9\-_.]{8,}$$, true, 'LOW', 'GRID_PASSWORD=...'),

    -- Miscellaneous
    ('Mapbox Access Token', $$pk\.[a-zA-Z0-9]{60,}$$, true, 'MEDIUM', 'pk.ey... Mapbox token'),
    ('Mapbox Secret Token', $$sk\.[a-zA-Z0-9]{60,}$$, true, 'HIGH', 'sk.ey... Mapbox secret'),
    ('Algolia API Key', $$(?i)ALGOLIA_API_KEY\s*[:=]\s*[a-f0-9]{32}$$, true, 'HIGH', 'ALGOLIA_API_KEY=...'),
    ('Contentful Delivery Token', $$(?i)CONTENTFUL_ACCESS_TOKEN\s*[:=]\s*[A-Za-z0-9\-_]{43}$$, true, 'MEDIUM', 'CONTENTFUL_ACCESS_TOKEN=...'),
    ('Airtable API Key', $$key[a-zA-Z0-9]{14}$$, true, 'HIGH', 'keyXXX... Airtable'),
    ('Notion API Token', $$secret_[A-Za-z0-9]{43}$$, true, 'HIGH', 'secret_... Notion'),
    ('Asana Personal Access Token', $$0/[a-f0-9]{32}$$, true, 'MEDIUM', '0/... Asana PAT'),
    ('Linear API Key', $$lin_api_[A-Za-z0-9]{40}$$, true, 'MEDIUM', 'lin_api_...'),
    ('Jira API Token', $$(?i)JIRA_API_TOKEN\s*[:=]\s*[A-Za-z0-9]{24}$$, true, 'HIGH', 'JIRA_API_TOKEN=...'),
    ('Confluence API Token', $$(?i)CONFLUENCE_TOKEN\s*[:=]\s*[A-Za-z0-9]{24}$$, true, 'HIGH', 'CONFLUENCE_TOKEN=...');
