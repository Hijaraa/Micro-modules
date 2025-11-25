package com.safeops.logcollector.service;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Service pour la gestion des utilisateurs
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final RolePermissionService rolePermissionService;

    /**
     * Met à jour le mot de passe d'un utilisateur
     */
    @Transactional
    public void updatePassword(String userId, String newPassword, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.PASSWORD_CHANGED,
                String.format("Password changed for user: %s", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("changedBy", performedBy),
                request
        );

        log.info("Password updated for user: {} by {}", user.getUsername(), performedBy);
    }

    /**
     * Met à jour le nom complet d'un utilisateur
     */
    @Transactional
    public void updateFullName(String userId, String newFullName, String performedBy) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String oldFullName = user.getFullName();
        user.setFullName(newFullName);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.USER_UPDATED,
                String.format("Full name updated for user: %s", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("oldFullName", oldFullName, "newFullName", newFullName)
        );

        log.info("Full name updated for user: {} by {}", user.getUsername(), performedBy);
    }

    /**
     * Active ou désactive le 2FA pour un utilisateur
     */
    @Transactional
    public void toggleTwoFactor(String userId, boolean enabled, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean oldValue = user.getTwoFactorEnabled() != null && user.getTwoFactorEnabled();
        user.setTwoFactorEnabled(enabled);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        AuditLog.ActionType actionType = enabled 
                ? AuditLog.ActionType.TWO_FACTOR_ENABLED 
                : AuditLog.ActionType.TWO_FACTOR_DISABLED;

        auditService.logAction(
                performedBy,
                actionType,
                String.format("2FA %s for user: %s", enabled ? "enabled" : "disabled", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("enabled", enabled, "oldValue", oldValue),
                request
        );

        log.info("2FA {} for user: {} by {}", enabled ? "enabled" : "disabled", user.getUsername(), performedBy);
    }

    /**
     * Réinitialise le 2FA pour un utilisateur (ADMIN seulement)
     */
    @Transactional
    public void resetTwoFactor(String userId, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setTwoFactorEnabled(false);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.TWO_FACTOR_RESET,
                String.format("2FA reset for user: %s", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("resetBy", performedBy),
                request
        );

        log.info("2FA reset for user: {} by {}", user.getUsername(), performedBy);
    }

    /**
     * Met à jour les rôles d'un utilisateur
     */
    @Transactional
    public void updateRoles(String userId, List<User.Role> newRoles, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<User.Role> oldRoles = user.getRoles() != null ? List.copyOf(user.getRoles()) : List.of();

        // Vérifier qu'on ne supprime pas le dernier ADMIN
        if (oldRoles.contains(User.Role.ADMIN) && !newRoles.contains(User.Role.ADMIN)) {
            List<User> allUsers = userRepository.findAll();
            if (!rolePermissionService.canRemoveAdminRole(user, allUsers)) {
                throw new RuntimeException("Cannot remove the last ADMIN role. At least one ADMIN must exist.");
            }
        }

        user.setRoles(newRoles);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.ROLE_UPDATED,
                String.format("Roles updated for user: %s", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("oldRoles", oldRoles, "newRoles", newRoles),
                request
        );

        log.info("Roles updated for user: {} by {}: {} -> {}", 
                user.getUsername(), performedBy, oldRoles, newRoles);
    }

    /**
     * Active ou désactive un compte utilisateur
     */
    @Transactional
    public void toggleAccountEnabled(String userId, boolean enabled, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean oldValue = user.getEnabled() != null && user.getEnabled();
        user.setEnabled(enabled);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        AuditLog.ActionType actionType = enabled 
                ? AuditLog.ActionType.ACCOUNT_ENABLED 
                : AuditLog.ActionType.ACCOUNT_DISABLED;

        auditService.logAction(
                performedBy,
                actionType,
                String.format("Account %s for user: %s", enabled ? "enabled" : "disabled", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("enabled", enabled, "oldValue", oldValue),
                request
        );

        log.info("Account {} for user: {} by {}", enabled ? "enabled" : "disabled", user.getUsername(), performedBy);
    }

    /**
     * Vérifie si un utilisateur peut être modifié par un autre utilisateur
     */
    public boolean canModifyUser(User currentUser, User targetUser) {
        return rolePermissionService.canModifyUser(currentUser, targetUser);
    }
}

