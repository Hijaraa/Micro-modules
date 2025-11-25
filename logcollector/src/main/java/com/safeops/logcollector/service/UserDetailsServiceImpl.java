package com.safeops.logcollector.service;

import com.safeops.logcollector.respository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Implémentation de UserDetailsService pour charger les users
 *
 * RÔLE:
 * - Appelé automatiquement par Spring Security lors du login
 * - Charge l'utilisateur depuis MongoDB
 * - Retourne un objet UserDetails
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    /**
     * Charge un utilisateur par son username
     *
     * PROCESSUS:
     * 1. Recherche dans MongoDB par username
     * 2. Si trouvé: retourne l'User (qui implémente UserDetails)
     * 3. Si pas trouvé: lance UsernameNotFoundException
     *
     * APPELÉ PAR:
     * - AuthenticationManager lors du login
     * - JwtAuthenticationFilter lors de la validation du token
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        log.debug("Loading user by username: {}", username);

        return userRepository.findByUsername(username)
                .orElseThrow(() -> {
                    log.error("User not found: {}", username);
                    return new UsernameNotFoundException("User not found: " + username);
                });
    }
}
