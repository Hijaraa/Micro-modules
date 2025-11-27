package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.RoleRequest;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository pour gérer les demandes de changement de rôle
 */
@Repository
public interface RoleRequestRepository extends MongoRepository<RoleRequest, String> {

    /**
     * Trouve toutes les demandes en attente
     */
    List<RoleRequest> findByStatusOrderByRequestedAtDesc(RoleRequest.Status status);

    /**
     * Trouve toutes les demandes d'un utilisateur
     */
    List<RoleRequest> findByUserIdOrderByRequestedAtDesc(String userId);

    /**
     * Trouve une demande en attente pour un utilisateur et un rôle spécifique
     */
    Optional<RoleRequest> findByUserIdAndRequestedRoleAndStatus(
            String userId, 
            com.safeops.logcollector.model.User.Role requestedRole, 
            RoleRequest.Status status
    );

    /**
     * Compte les demandes en attente
     */
    long countByStatus(RoleRequest.Status status);
}




