package com.safeops.logcollector.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filtre JWT pour authentifier les requêtes
 *
 * RÔLE:
 * - S'exécute UNE FOIS par requête (OncePerRequestFilter)
 * - Extrait et valide le token JWT
 * - Configure le contexte de sécurité Spring
 *
 * FLOW:
 * 1. Requête HTTP arrive
 * 2. Filter intercepte
 * 3. Extrait token du header "Authorization"
 * 4. Valide le token
 * 5. Charge l'utilisateur
 * 6. Configure SecurityContext
 * 7. Passe au contrôleur
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserDetailsService userDetailsService;

    /**
     * Méthode principale du filtre
     *
     * EXÉCUTÉ POUR CHAQUE REQUÊTE HTTP
     */
    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        // 1. Récupérer le header Authorization
        final String authorizationHeader = request.getHeader("Authorization");

        log.debug("Processing request to: {} {}", request.getMethod(), request.getRequestURI());

        String username = null;
        String jwt = null;

        // 2. Vérifier si le header contient "Bearer [TOKEN]"
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            // Extraire le token (retire "Bearer " du début)
            jwt = authorizationHeader.substring(7);

            try {
                // 3. Extraire le username depuis le token
                username = jwtUtil.extractUsername(jwt);
                log.debug("JWT token found for user: {}", username);
            } catch (Exception e) {
                // Token invalide ou expiré
                log.error("Error extracting username from JWT: {}", e.getMessage());
            }
        } else {
            log.debug("No JWT token found in request");
        }

        // 4. Si username extrait ET user pas encore authentifié
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {

            // 5. Charger les détails de l'utilisateur depuis la DB
            UserDetails userDetails = userDetailsService.loadUserByUsername(username);

            // 6. Valider le token
            if (jwtUtil.validateToken(jwt, userDetails)) {
                log.debug("JWT token is valid for user: {}", username);

                // 7. Créer un objet d'authentification
                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,  // Principal (l'utilisateur)
                                null,         // Credentials (pas besoin, déjà validé)
                                userDetails.getAuthorities()  // Roles/Permissions
                        );

                // 8. Ajouter les détails de la requête
                authToken.setDetails(
                        new WebAuthenticationDetailsSource().buildDetails(request)
                );

                // 9. Définir l'authentification dans le contexte Spring Security
                SecurityContextHolder.getContext().setAuthentication(authToken);

                log.debug("User {} authenticated successfully", username);
            } else {
                log.warn("JWT token validation failed for user: {}", username);
            }
        }

        // 10. Continuer la chaîne de filtres (passer au contrôleur)
        filterChain.doFilter(request, response);
    }
}