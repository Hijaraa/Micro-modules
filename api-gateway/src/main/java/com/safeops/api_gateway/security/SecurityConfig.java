package com.safeops.api_gateway.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

/**
 * Configuration de sécurité pour le Gateway
 *
 * IMPORTANT:
 * - Le Gateway ne gère PAS l'authentification par défaut
 * - L'authentification JWT est gérée par le JwtAuthenticationFilter
 * - Cette config désactive la sécurité par défaut de Spring
 */
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
        http
                // Désactiver CSRF (car on utilise JWT)
                .csrf(ServerHttpSecurity.CsrfSpec::disable)

                // Autoriser TOUTES les requêtes
                // (l'authentification JWT est gérée par JwtAuthenticationFilter)
                .authorizeExchange(exchange -> exchange
                        .anyExchange().permitAll()
                );

        return http.build();
    }
}