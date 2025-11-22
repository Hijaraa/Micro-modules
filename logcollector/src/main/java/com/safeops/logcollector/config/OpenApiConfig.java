package com.safeops.logcollector.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.info.License;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "SafeOps LogCollector API",
                version = "1.0.0",
                description = """
                        API de collection de logs CI/CD (GitHub Actions, GitLab CI, Jenkins).
                        
                        ## 🔐 Authentification
                        1. Créer un compte: `POST /api/auth/register`
                        2. Se connecter: `POST /api/auth/login` → Copier le token
                        3. Cliquer sur 🔓 Authorize → Coller le token (sans "Bearer")
                        
                        ## 📚 Endpoints Principaux
                        - `/api/auth/**` - Authentification (public)
                        - `/api/logs/**` - Gestion des logs (authentifié)
                        - `/api/webhooks/**` - Webhooks CI/CD (public)
                        - `/api/admin/**` - Administration (ADMIN uniquement)
                        """,
                contact = @Contact(
                        name = "Salaheddine MCHICH",
                        email = "salah@safeops.com"
                ),
                license = @License(
                        name = "MIT License",
                        url = "https://opensource.org/licenses/MIT"
                )
        ),
        servers = {
                @Server(
                        description = "Local Development",
                        url = "http://localhost:8081"
                ),
                @Server(
                        description = "Production",
                        url = "https://api.safeops.com"
                )
        }
)
@SecurityScheme(
        name = "Bearer Authentication",
        description = "Entrez le token JWT (sans 'Bearer')",
        scheme = "bearer",
        type = SecuritySchemeType.HTTP,
        bearerFormat = "JWT",
        in = SecuritySchemeIn.HEADER
)
public class OpenApiConfig {
    // Configuration automatique via annotations
}