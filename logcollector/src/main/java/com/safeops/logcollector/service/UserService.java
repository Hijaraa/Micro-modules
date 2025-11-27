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
     * Met à jour le nom d'utilisateur avec rate limiting
     * - Maximum 3 changements par fenêtre de 60 jours
     */
    @Transactional
    public void updateUsername(String userId, String newUsername, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if new username already exists
        if (userRepository.existsByUsername(newUsername)) {
            throw new RuntimeException("Username already exists");
        }

        String oldUsername = user.getUsername();
        user.setUsername(newUsername);
        user.setUpdatedAt(LocalDateTime.now());
        
        // Update rate limiting tracking
        LocalDateTime now = LocalDateTime.now();
        if (user.getUsernameChangeWindowStart() == null || 
            user.getUsernameChangeWindowStart().plusDays(60).isBefore(now)) {
            // New window - reset count
            user.setUsernameChangeCount(1);
            user.setUsernameChangeWindowStart(now);
        } else {
            // Same window - increment count
            int currentCount = user.getUsernameChangeCount() != null ? user.getUsernameChangeCount() : 0;
            user.setUsernameChangeCount(currentCount + 1);
        }
        
        userRepository.save(user);

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.USERNAME_CHANGED,
                String.format("Username changed for user: %s -> %s", oldUsername, newUsername),
                user.getId(),
                oldUsername, // Use old username for audit log
                Map.of("oldUsername", oldUsername, "newUsername", newUsername, "changedBy", performedBy),
                request
        );

        log.info("Username updated for user: {} -> {} by {}", oldUsername, newUsername, performedBy);
    }

    /**
     * Supprime un utilisateur
     * Ne peut pas supprimer lui-même
     */
    @Transactional
    public void deleteUser(String userId, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Get current user to check if trying to delete self
        User currentUser = userRepository.findByUsername(performedBy)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        // Prevent self-deletion
        if (user.getId().equals(currentUser.getId())) {
            throw new RuntimeException("Cannot delete your own account");
        }

        // Prevent deleting the last ADMIN
        if (user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN)) {
            List<User> allAdmins = userRepository.findAll().stream()
                    .filter(u -> u.getRoles() != null && u.getRoles().contains(User.Role.ADMIN))
                    .collect(java.util.stream.Collectors.toList());
            
            if (allAdmins.size() <= 1) {
                throw new RuntimeException("Cannot delete the last ADMIN user. At least one ADMIN must exist.");
            }
        }

        String username = user.getUsername();
        String email = user.getEmail();
        
        // Log audit before deletion
        auditService.logAction(
                performedBy,
                AuditLog.ActionType.USER_DELETED,
                String.format("User deleted: %s (%s)", username, email),
                user.getId(),
                username,
                Map.of("deletedBy", performedBy, "deletedUsername", username, "deletedEmail", email),
                request
        );

        // Delete the user
        userRepository.delete(user);

        log.info("User deleted: {} by {}", username, performedBy);
    }

    /**
     * Vérifie si un utilisateur peut être modifié par un autre utilisateur
     */
    public boolean canModifyUser(User currentUser, User targetUser) {
        return rolePermissionService.canModifyUser(currentUser, targetUser);
    }
}

