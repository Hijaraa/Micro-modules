package com.safeops.api_gateway.filter;

import com.safeops.api_gateway.security.JwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * ✅ GATEWAY FILTER FACTORY pour JWT Authentication
 *
 * IMPORTANT: Le nom doit finir par "GatewayFilterFactory"
 * Spring enlève le suffixe pour obtenir "JwtAuthentication"
 */
@Slf4j
@Component
public class JwtAuthenticationGatewayFilterFactory
        extends AbstractGatewayFilterFactory<JwtAuthenticationGatewayFilterFactory.Config> {

    private final JwtUtil jwtUtil;

    public JwtAuthenticationGatewayFilterFactory(JwtUtil jwtUtil) {
        super(Config.class);
        this.jwtUtil = jwtUtil;
    }

    @Override
    public GatewayFilter apply(Config config) {
        return (exchange, chain) -> {
            ServerHttpRequest request = exchange.getRequest();

            log.debug("🔒 JWT Filter - Processing: {} {}", request.getMethod(), request.getURI());

            // 1. Vérifier si le header Authorization existe
            if (!request.getHeaders().containsKey(HttpHeaders.AUTHORIZATION)) {
                log.warn("❌ Missing Authorization header");
                return onError(exchange, "Missing Authorization header", HttpStatus.UNAUTHORIZED);
            }

            // 2. Extraire le token
            String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                log.warn("❌ Invalid Authorization header format");
                return onError(exchange, "Invalid Authorization header", HttpStatus.UNAUTHORIZED);
            }

            String token = authHeader.substring(7);
            log.debug("🔑 Token extracted: {}...", token.substring(0, Math.min(token.length(), 20)));

            // 3. Valider le token
            if (!jwtUtil.validateToken(token)) {
                log.warn("❌ Invalid or expired token");
                return onError(exchange, "Invalid or expired token", HttpStatus.UNAUTHORIZED);
            }

            // 4. Extraire le username
            String username = jwtUtil.extractUsername(token);
            log.debug("✅ Token validated for user: {}", username);

            // 5. Ajouter le username dans les headers pour les microservices
            ServerHttpRequest modifiedRequest = request.mutate()
                    .header("X-Username", username)
                    .header("X-Auth-Token", token)  // Optionnel: propager le token
                    .build();

            log.debug("📤 Forwarding request to downstream service with X-Username: {}", username);

            // 6. Continuer avec la requête modifiée
            return chain.filter(exchange.mutate().request(modifiedRequest).build());
        };
    }

    /**
     * Gère les erreurs d'authentification
     */
    private Mono<Void> onError(ServerWebExchange exchange, String err, HttpStatus httpStatus) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(httpStatus);

        log.error("🚫 Authentication error: {}", err);

        return response.setComplete();
    }

    /**
     * Classe de configuration (peut être étendue si nécessaire)
     */
    public static class Config {
        // Vous pouvez ajouter des propriétés de configuration ici
        // Par exemple: private boolean validateSignature = true;
    }
}