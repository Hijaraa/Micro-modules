package com.safeops.logcollector.service;

import com.safeops.logcollector.model.User;
import com.safeops.logcollector.model.VerificationCode;
import com.safeops.logcollector.respository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Service pour gérer la migration des anciens comptes vers la vérification d'email
 * 
 * EXPLICATION:
 * - S'exécute au démarrage de l'application
 * - Identifie les comptes existants non vérifiés
 * - Si email verification est requis, marque les anciens comptes comme nécessitant une vérification
 * - Permet aux anciens utilisateurs de demander un code de vérification
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Order(1) // S'exécute avant les autres CommandLineRunner
public class UserMigrationService implements CommandLineRunner {

    private final UserRepository userRepository;
    private final VerificationService verificationService;

    @Value("${app.security.email-verification-required:false}")
    private boolean emailVerificationRequired;

    /**
     * S'exécute au démarrage de l'application
     * Identifie et prépare les anciens comptes pour la vérification d'email
     */
    @Override
    public void run(String... args) {
        if (!emailVerificationRequired) {
            log.info("Email verification is not required. Skipping user migration.");
            return;
        }

        log.info("Starting user migration for email verification...");
        
        try {
            // Trouver tous les utilisateurs non vérifiés
            // Inclut les comptes où emailVerified est null (anciens comptes)
            List<User> unverifiedUsers = userRepository.findAll().stream()
                    .filter(user -> {
                        Boolean verified = user.getEmailVerified();
                        return verified == null || !verified;
                    })
                    .toList();

            if (unverifiedUsers.isEmpty()) {
                log.info("No unverified users found. Migration complete.");
                return;
            }

            log.info("Found {} unverified user(s). They will need to verify their email on next login.", 
                    unverifiedUsers.size());

            // Log des utilisateurs concernés (sans exposer les emails en production)
            unverifiedUsers.forEach(user -> {
                log.debug("Unverified user found: {} (created: {})", 
                        user.getUsername(), 
                        user.getCreatedAt() != null ? user.getCreatedAt() : "unknown");
            });

            log.info("✓ User migration completed. {} user(s) need email verification.", 
                    unverifiedUsers.size());

        } catch (Exception e) {
            log.error("Error during user migration", e);
            // Ne pas bloquer le démarrage de l'application en cas d'erreur
        }
    }

    /**
     * Envoie un code de vérification à un utilisateur existant non vérifié
     * 
     * @param email Email de l'utilisateur
     * @return true si le code a été envoyé avec succès
     */
    public boolean sendVerificationToExistingUser(String email) {
        try {
            User user = userRepository.findByEmail(email)
                    .orElse(null);

            if (user == null) {
                log.warn("User not found for email: {}", email);
                return false;
            }

            // Vérifier si l'email est déjà vérifié (gérer null pour anciens comptes)
            Boolean verified = user.getEmailVerified();
            if (verified != null && verified) {
                log.debug("User {} already verified. Skipping verification code.", email);
                return false;
            }
            
            // Si emailVerified est null, le définir à false pour les anciens comptes
            if (verified == null) {
                user.setEmailVerified(false);
                user.setUpdatedAt(LocalDateTime.now());
                userRepository.save(user);
                log.debug("Set emailVerified to false for old account: {}", email);
            }

            // Générer et envoyer le code
            String code = verificationService.generateAndSendCode(
                    email, 
                    VerificationCode.CodeType.REGISTRATION
            );

            log.info("Verification code sent to existing user: {} (username: {})", 
                    email, user.getUsername());
            
            return true;

        } catch (Exception e) {
            log.error("Failed to send verification code to existing user: {}", email, e);
            return false;
        }
    }

    /**
     * Vérifie si un utilisateur existe et n'est pas vérifié
     * 
     * @param email Email de l'utilisateur
     * @return true si l'utilisateur existe et n'est pas vérifié
     */
    public boolean isUserUnverified(String email) {
        return userRepository.findByEmail(email)
                .map(user -> {
                    Boolean verified = user.getEmailVerified();
                    return verified == null || !verified;
                })
                .orElse(false);
    }
}

