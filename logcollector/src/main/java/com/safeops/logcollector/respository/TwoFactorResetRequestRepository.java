package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.TwoFactorResetRequest;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository pour gérer les demandes de réinitialisation du 2FA
 */
@Repository
public interface TwoFactorResetRequestRepository extends MongoRepository<TwoFactorResetRequest, String> {

    /**
     * Trouve toutes les demandes en attente
     */
    List<TwoFactorResetRequest> findByStatusOrderByRequestedAtDesc(TwoFactorResetRequest.Status status);

    /**
     * Trouve toutes les demandes d'un utilisateur
     */
    List<TwoFactorResetRequest> findByUserIdOrderByRequestedAtDesc(String userId);

    /**
     * Trouve une demande en attente pour un utilisateur
     */
    Optional<TwoFactorResetRequest> findByUserIdAndStatus(String userId, TwoFactorResetRequest.Status status);

    /**
     * Compte les demandes en attente
     */
    long countByStatus(TwoFactorResetRequest.Status status);
}

