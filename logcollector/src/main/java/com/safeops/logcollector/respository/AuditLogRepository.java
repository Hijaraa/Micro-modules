package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.AuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository pour les logs d'audit
 */
@Repository
public interface AuditLogRepository extends MongoRepository<AuditLog, String> {

    /**
     * Trouve tous les logs d'audit pour un utilisateur spécifique
     */
    List<AuditLog> findByPerformedByOrderByTimestampDesc(String performedBy);

    /**
     * Trouve tous les logs d'audit pour un utilisateur cible
     */
    List<AuditLog> findByTargetUserIdOrderByTimestampDesc(String targetUserId);

    /**
     * Trouve tous les logs d'audit d'un type spécifique
     */
    List<AuditLog> findByActionTypeOrderByTimestampDesc(AuditLog.ActionType actionType);

    /**
     * Trouve tous les logs d'audit dans une période donnée
     */
    List<AuditLog> findByTimestampBetweenOrderByTimestampDesc(
            LocalDateTime start,
            LocalDateTime end
    );

    /**
     * Trouve les logs d'audit récents (dernières 24h)
     */
    List<AuditLog> findByTimestampAfterOrderByTimestampDesc(LocalDateTime timestamp);
}

