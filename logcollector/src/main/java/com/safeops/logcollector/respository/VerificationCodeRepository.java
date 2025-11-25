package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.VerificationCode;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository pour les codes de vérification
 */
@Repository
public interface VerificationCodeRepository extends MongoRepository<VerificationCode, String> {

    /**
     * Trouve un code de vérification valide par email et code
     */
    Optional<VerificationCode> findByEmailAndCodeAndTypeAndUsedFalse(
            String email,
            String code,
            VerificationCode.CodeType type
    );

    /**
     * Trouve le dernier code non utilisé pour un email et type donné
     */
    Optional<VerificationCode> findFirstByEmailAndTypeAndUsedFalseOrderByCreatedAtDesc(
            String email,
            VerificationCode.CodeType type
    );

    /**
     * Supprime les codes expirés (nettoyage périodique)
     */
    void deleteByExpiresAtBefore(java.time.LocalDateTime dateTime);
}


