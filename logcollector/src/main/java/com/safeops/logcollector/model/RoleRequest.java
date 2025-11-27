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
 * Role Request entity for tracking role change requests
 *
 * EXPLICATION:
 * - Stocké dans MongoDB collection "role_requests"
 * - Permet aux utilisateurs de demander un changement de rôle
 * - Les admins peuvent approuver ou refuser les demandes
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "role_requests")
public class RoleRequest {

    @Id
    private String id;

    @Indexed
    private String userId;  // ID de l'utilisateur qui fait la demande

    @Indexed
    private String username;  // Username de l'utilisateur

    @Indexed
    private String email;  // Email de l'utilisateur

    @Indexed
    private User.Role currentRole;  // Rôle actuel

    @Indexed
    private User.Role requestedRole;  // Rôle demandé

    @Indexed
    private Status status;  // Statut de la demande

    private String reason;  // Raison de la demande

    private String managerEmail;  // Email du manager (optionnel, pour notification)

    private String adminNotes;  // Notes de l'admin (lors de l'approbation/refus)

    private String reviewedBy;  // Username de l'admin qui a traité la demande

    private LocalDateTime requestedAt;  // Date de la demande

    private LocalDateTime reviewedAt;  // Date de traitement

    /**
     * Statut de la demande
     */
    public enum Status {
        PENDING,    // En attente
        APPROVED,   // Approuvée
        DENIED,     // Refusée
        CANCELLED   // Annulée par l'utilisateur
    }
}




