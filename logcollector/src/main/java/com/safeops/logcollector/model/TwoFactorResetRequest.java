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
 * Two-Factor Authentication Reset Request entity
 *
 * EXPLICATION:
 * - Stocké dans MongoDB collection "two_factor_reset_requests"
 * - Permet aux utilisateurs de demander une réinitialisation du 2FA après 3 tentatives
 * - Seul le premier admin peut approuver les demandes
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "two_factor_reset_requests")
public class TwoFactorResetRequest {

    @Id
    private String id;

    @Indexed
    private String userId;  // ID de l'utilisateur qui fait la demande

    @Indexed
    private String username;  // Username de l'utilisateur

    @Indexed
    private String email;  // Email de l'utilisateur

    @Indexed
    private Status status;  // Statut de la demande

    private String reason;  // Raison/explication de la demande de réinitialisation

    private String ipAddress;  // Adresse IP de l'utilisateur au moment de la demande

    private String userAgent;  // User-Agent du navigateur au moment de la demande

    private String adminNotes;  // Notes de l'admin (lors de l'approbation/refus)

    private String reviewedBy;  // Username du premier admin qui a traité la demande

    private LocalDateTime requestedAt;  // Date de la demande

    private LocalDateTime reviewedAt;  // Date de traitement

    /**
     * Statut de la demande
     */
    public enum Status {
        PENDING,    // En attente
        APPROVED,   // Approuvée - 2FA réinitialisé
        DENIED,     // Refusée
        CANCELLED   // Annulée par l'utilisateur
    }
}

