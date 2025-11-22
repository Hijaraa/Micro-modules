package com.safeops.api_gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.function.Function;

/**
 * Utilitaire JWT pour le Gateway
 *
 * VERSION SIMPLIFIÉE:
 * - Validation de token SANS UserDetails
 * - Extraction username et expiration
 * - Compatible avec JJWT 0.12.5
 */
@Slf4j
@Component
public class JwtUtil {

    @Value("${app.security.jwt.secret}")
    private String secret;

    /**
     * Génère la clé de signature
     */
    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Extrait le username du token
     */
    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    /**
     * Extrait la date d'expiration
     */
    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    /**
     * ✅ VALIDE LE TOKEN (VERSION GATEWAY - SANS UserDetails)
     *
     * VÉRIFIE:
     * 1. Token peut être parsé (signature valide)
     * 2. Token n'est pas expiré
     * 3. Username existe
     *
     * USAGE dans le filter:
     * if (!jwtUtil.validateToken(token)) { ... }
     */
    public boolean validateToken(String token) {
        try {
            // Extraire username
            String username = extractUsername(token);

            // Vérifier que username existe et token pas expiré
            boolean isValid = (username != null && !username.isEmpty() && !isTokenExpired(token));

            if (isValid) {
                log.debug("Token validated successfully for user: {}", username);
            } else {
                log.warn("Token validation failed - expired or no username");
            }

            return isValid;

        } catch (io.jsonwebtoken.ExpiredJwtException e) {
            log.warn("Token expired: {}", e.getMessage());
            return false;
        } catch (io.jsonwebtoken.security.SignatureException e) {
            log.warn("Invalid token signature: {}", e.getMessage());
            return false;
        } catch (io.jsonwebtoken.MalformedJwtException e) {
            log.warn("Malformed token: {}", e.getMessage());
            return false;
        } catch (Exception e) {
            log.error("Token validation error: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Vérifie si le token est expiré
     */
    private boolean isTokenExpired(String token) {
        try {
            return extractExpiration(token).before(new Date());
        } catch (Exception e) {
            log.error("Error checking token expiration: {}", e.getMessage());
            return true;
        }
    }

    /**
     * Extrait un claim spécifique
     */
    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    /**
     * ✅ VERSION CORRIGÉE pour JJWT 0.12.5
     * Extrait tous les claims du token
     */
    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}