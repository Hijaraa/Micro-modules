package com.safeops.logcollector.service;

import com.safeops.logcollector.model.VerificationCode;
import com.safeops.logcollector.respository.VerificationCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Service pour la gestion des codes de vérification
 *
 * EXPLICATION:
 * - Génère des codes à 6 chiffres
 * - Gère l'expiration et la validation
 * - Nettoie les codes expirés automatiquement
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class VerificationService {

    private final VerificationCodeRepository verificationCodeRepository;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();

    /**
     * Lightweight status holder for email sending attempts.
     */
    public record VerificationSendResult(String code, boolean emailSent, String failureReason) {}

    /**
     * Génère et envoie un code de vérification
     * 
     * Rate limiting: Ne permet pas d'envoyer un nouveau code dans les 60 secondes suivant le dernier envoi
     *
     * @param email Email de l'utilisateur
     * @param type  Type de code
     * @return Le code généré
     */
    public String generateAndSendCode(String email, VerificationCode.CodeType type) {
        VerificationSendResult result = generateAndSendCodeWithStatus(email, type);
        if (!result.emailSent()) {
            log.warn("Verification email not sent to {} (type: {}). Reason: {}", email, type, result.failureReason());
        }
        return result.code();
    }

    /**
     * Generate and attempt to send a verification code, but never fail the caller if the email send fails.
     * This keeps the code stored so the frontend can display it in dev environments.
     */
    public VerificationSendResult generateAndSendCodeWithStatus(String email, VerificationCode.CodeType type) {
        try {
            log.debug("Generating verification code for: {} (type: {})", email, type);
            
            // Rate limiting: Vérifier si un code a été envoyé récemment (dans les 60 dernières secondes)
            Optional<VerificationCode> recentCode = verificationCodeRepository
                    .findFirstByEmailAndTypeAndUsedFalseOrderByCreatedAtDesc(email, type);
            
            if (recentCode.isPresent()) {
                VerificationCode lastCode = recentCode.get();
                LocalDateTime now = LocalDateTime.now();
                LocalDateTime lastSent = lastCode.getCreatedAt();
                
                // Vérifier si le dernier code a été envoyé il y a moins de 60 secondes
                long secondsSinceLastCode = java.time.Duration.between(lastSent, now).getSeconds();
                if (secondsSinceLastCode < 60) {
                    long remainingSeconds = 60 - secondsSinceLastCode;
                    log.warn("Code already sent recently for: {} (type: {}). Please wait {} seconds.", 
                            email, type, remainingSeconds);
                    throw new RuntimeException(
                            String.format("Please wait %d seconds before requesting a new code.", remainingSeconds)
                    );
                }
                
                // Si le code précédent est expiré, le marquer comme utilisé pour éviter la confusion
                if (!lastCode.isValid() && !lastCode.getUsed()) {
                    lastCode.markAsUsed();
                    verificationCodeRepository.save(lastCode);
                    log.debug("Marked expired code as used for: {}", email);
                }
            }
            
            // Générer un code à 6 chiffres
            String code = String.format("%06d", random.nextInt(1000000));

            // Créer et sauvegarder le code
            VerificationCode verificationCode = VerificationCode.builder()
                    .email(email)
                    .code(code)
                    .type(type)
                    .used(false)
                    .createdAt(LocalDateTime.now())
                    .expiresAt(LocalDateTime.now().plusMinutes(10))
                    .build();

            verificationCodeRepository.save(verificationCode);
            log.debug("Verification code saved to database for: {}", email);

            // Envoyer par email (best effort)
            try {
                emailService.sendVerificationCode(email, code, type);
                log.info("✓ Verification code generated and sent for: {} (type: {})", email, type);
                return new VerificationSendResult(code, true, null);
            } catch (Exception e) {
                log.error("Failed to send email, but code is saved. Code: {}", code, e);
                return new VerificationSendResult(code, false, e.getMessage());
            }
        } catch (RuntimeException e) {
            // Re-throw rate limiting exceptions
            throw e;
        } catch (Exception e) {
            log.error("✗ Error generating verification code for: {} (type: {})", email, type, e);
            throw new RuntimeException("Failed to generate verification code: " + e.getMessage(), e);
        }
    }

    /**
     * Vérifie un code de vérification
     *
     * @param email Email de l'utilisateur
     * @param code  Code à vérifier
     * @param type  Type de code
     * @return true si le code est valide
     */
    public boolean verifyCode(String email, String code, VerificationCode.CodeType type) {
        Optional<VerificationCode> verificationCodeOpt = verificationCodeRepository
                .findByEmailAndCodeAndTypeAndUsedFalse(email, code, type);

        if (verificationCodeOpt.isEmpty()) {
            log.warn("Invalid verification code for: {} (type: {})", email, type);
            return false;
        }

        VerificationCode verificationCode = verificationCodeOpt.get();

        if (!verificationCode.isValid()) {
            log.warn("Expired verification code for: {} (type: {})", email, type);
            return false;
        }

        // Marquer comme utilisé
        verificationCode.markAsUsed();
        verificationCodeRepository.save(verificationCode);

        log.info("Verification code validated for: {} (type: {})", email, type);
        return true;
    }

    /**
     * Nettoie les codes expirés (exécuté toutes les heures)
     */
    @Scheduled(fixedRate = 3600000) // 1 heure
    public void cleanupExpiredCodes() {
        LocalDateTime now = LocalDateTime.now();
        verificationCodeRepository.deleteByExpiresAtBefore(now);
        log.debug("Cleaned up expired verification codes");
    }
}

