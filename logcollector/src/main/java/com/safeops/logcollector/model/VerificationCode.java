package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Verification Code entity for email-based 2FA
 *
 * EXPLICATION:
 * - Stocké dans MongoDB collection "verification_codes"
 * - Code à 6 chiffres envoyé par email
 * - Expire après 10 minutes
 * - Utilisé une seule fois
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "verification_codes")
public class VerificationCode {

    @Id
    private String id;

    @Indexed
    private String email;  // Email de l'utilisateur

    @Indexed
    private String code;  // Code à 6 chiffres

    @Indexed
    private CodeType type;  // Type de code (REGISTRATION, LOGIN, PASSWORD_RESET)

    @Builder.Default
    private Boolean used = false;  // Code déjà utilisé?

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();  // Date de création

    @Builder.Default
    private LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);  // Expire après 10 min

    /**
     * Vérifie si le code est valide (non utilisé et non expiré)
     */
    public boolean isValid() {
        return !used && LocalDateTime.now().isBefore(expiresAt);
    }

    /**
     * Marque le code comme utilisé
     */
    public void markAsUsed() {
        this.used = true;
    }

    /**
     * Types de codes de vérification
     */
    public enum CodeType {
        REGISTRATION,    // Pour vérifier l'email lors de l'inscription
        LOGIN,          // Pour 2FA lors de la connexion (seulement si 2FA activé)
        PASSWORD_RESET,  // Pour réinitialiser le mot de passe
        ACCOUNT_CHANGE   // Pour les changements de compte (password, profile, etc.) - toujours requis
    }
}


