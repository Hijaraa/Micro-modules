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
     * Le premier admin ne peut pas être modifié par d'autres admins
     */
    @Transactional
    public void toggleTwoFactor(String userId, boolean enabled, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Get current user performing the action
        User currentUser = userRepository.findByUsername(performedBy)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        // CRITICAL: Prevent other admins from modifying the first admin's 2FA
        if (isFirstAdmin(userId) && !user.getId().equals(currentUser.getId())) {
            throw new RuntimeException("The first admin's 2FA settings cannot be modified by other users. Only the first admin can manage their own 2FA.");
        }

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
     * Utilisé par le premier admin pour approuver une demande de réinitialisation
     */
    @Transactional
    public void resetTwoFactor(String userId, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        log.info("Resetting 2FA for user: {} (ID: {}). Current toggleCount: {}, toggleWindowStart: {}", 
                user.getUsername(), userId, user.getTwoFactorToggleCount(), user.getTwoFactorToggleWindowStart());

        // Store old values for logging
        Integer oldToggleCount = user.getTwoFactorToggleCount();
        LocalDateTime oldWindowStart = user.getTwoFactorToggleWindowStart();
        
        // Reset all 2FA-related fields
        user.setTwoFactorEnabled(false);
        user.setTwoFactorResetCount(0);
        user.setTwoFactorResetWindowStart(null);
        user.setTwoFactorToggleCount(0);  // Reset to 0 so user gets 3 fresh attempts
        user.setTwoFactorToggleWindowStart(null);  // Clear the window so a new one starts on next toggle
        user.setUpdatedAt(LocalDateTime.now());
        
        // Save the user
        User savedUser = userRepository.save(user);
        
        // For MongoDB, save() should persist immediately, but let's reload to verify
        // Reload from database to verify the save persisted
        savedUser = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found after save"));
        
        log.info("2FA reset completed for user: {} (ID: {}). Old toggleCount: {} -> New: {}, Old windowStart: {} -> New: {}", 
                savedUser.getUsername(), savedUser.getId(), 
                oldToggleCount, savedUser.getTwoFactorToggleCount(),
                oldWindowStart, savedUser.getTwoFactorToggleWindowStart());
        
        // Final verification - log if there's still an issue
        if (savedUser.getTwoFactorToggleCount() != null && savedUser.getTwoFactorToggleCount() != 0) {
            log.error("WARNING: 2FA toggle count may not have been reset properly for user: {}. Database shows: {}. This may require manual database update.", 
                    savedUser.getUsername(), savedUser.getTwoFactorToggleCount());
        }

        auditService.logAction(
                performedBy,
                AuditLog.ActionType.TWO_FACTOR_RESET,
                String.format("2FA reset for user: %s. Rate limit counters reset - user can now toggle 2FA 3 times again", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("resetBy", performedBy, "toggleCountReset", true, "windowStartReset", true),
                request
        );

        log.info("2FA reset for user: {} by {}. User now has 3 fresh attempts to toggle 2FA", user.getUsername(), performedBy);
    }

    /**
     * Vérifie si un utilisateur peut réinitialiser son 2FA directement
     * Retourne true si moins de 3 tentatives, false sinon
     */
    public boolean canResetTwoFactorDirectly(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        final int MAX_RESET_ATTEMPTS = 3;
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = user.getTwoFactorResetWindowStart();
        Integer resetCount = user.getTwoFactorResetCount();

        // Si pas de fenêtre ou fenêtre expirée (30 jours), réinitialiser
        if (windowStart == null || windowStart.isBefore(now.minusDays(30))) {
            return true; // Can reset, window expired or never started
        }

        // Vérifier le nombre de tentatives
        if (resetCount == null || resetCount < MAX_RESET_ATTEMPTS) {
            return true;
        }

        return false; // Too many attempts
    }

    /**
     * Incrémente le compteur de tentatives de réinitialisation du 2FA
     */
    @Transactional
    public void incrementTwoFactorResetAttempt(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = user.getTwoFactorResetWindowStart();
        Integer resetCount = user.getTwoFactorResetCount();

        // Si pas de fenêtre ou fenêtre expirée (30 jours), créer une nouvelle fenêtre
        if (windowStart == null || windowStart.isBefore(now.minusDays(30))) {
            user.setTwoFactorResetCount(1);
            user.setTwoFactorResetWindowStart(now);
        } else {
            // Incrémenter le compteur dans la fenêtre actuelle
            int currentCount = resetCount != null ? resetCount : 0;
            user.setTwoFactorResetCount(currentCount + 1);
        }

        user.setUpdatedAt(now);
        userRepository.save(user);
    }

    /**
     * Met à jour les rôles d'un utilisateur
     * Le premier admin peut modifier ses propres rôles
     * Les autres admins ne peuvent pas modifier leurs propres rôles ni ceux du premier admin
     */
    @Transactional
    public void updateRoles(String userId, List<User.Role> newRoles, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Get current user performing the action
        User currentUser = userRepository.findByUsername(performedBy)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        boolean isFirstAdmin = isFirstAdmin(userId);
        boolean isCurrentUserFirstAdmin = isFirstAdmin(currentUser.getId());
        boolean isSelfModification = user.getId().equals(currentUser.getId());

        // CRITICAL: Prevent other admins from modifying the first admin
        if (isFirstAdmin && !isSelfModification) {
            throw new RuntimeException("The first admin's roles cannot be modified by other users. Only the first admin can modify their own roles.");
        }

        // Prevent non-first admins from modifying their own roles
        if (!isCurrentUserFirstAdmin && isSelfModification) {
            throw new RuntimeException("You cannot modify your own roles. Only the first admin can modify their own roles.");
        }

        List<User.Role> oldRoles = user.getRoles() != null ? List.copyOf(user.getRoles()) : List.of();

        // CRITICAL: Prevent removing ADMIN role from the first admin
        if (isFirstAdmin(userId) && oldRoles.contains(User.Role.ADMIN) && !newRoles.contains(User.Role.ADMIN)) {
            throw new RuntimeException("Cannot remove the ADMIN role from the first admin. The first admin must always have ADMIN role.");
        }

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
     * Trouve le premier admin (le plus ancien par date de création)
     */
    public User findFirstAdmin() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRoles() != null && u.getRoles().contains(User.Role.ADMIN))
                .filter(u -> u.getCreatedAt() != null)
                .min((u1, u2) -> u1.getCreatedAt().compareTo(u2.getCreatedAt()))
                .orElse(null);
    }

    /**
     * Vérifie si un utilisateur est le premier admin
     */
    public boolean isFirstAdmin(String userId) {
        User firstAdmin = findFirstAdmin();
        return firstAdmin != null && firstAdmin.getId().equals(userId);
    }

    /**
     * Active ou désactive un compte utilisateur
     * Le premier admin ne peut pas être désactivé par d'autres admins
     */
    @Transactional
    public void toggleAccountEnabled(String userId, boolean enabled, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Get current user performing the action
        User currentUser = userRepository.findByUsername(performedBy)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        // CRITICAL: Prevent other admins from disabling the first admin
        if (isFirstAdmin(userId) && !user.getId().equals(currentUser.getId())) {
            throw new RuntimeException("The first admin's account cannot be disabled by other users. Only the first admin can manage their own account status.");
        }

        // Prevent first admin from disabling their own account
        if (!enabled && isFirstAdmin(userId) && user.getId().equals(currentUser.getId())) {
            throw new RuntimeException("The first admin cannot disable their own account. This ensures system security and prevents lockout.");
        }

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
     * Le premier admin ne peut jamais être supprimé
     */
    @Transactional
    public void deleteUser(String userId, String performedBy, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Get current user to check if trying to delete self
        User currentUser = userRepository.findByUsername(performedBy)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        // CRITICAL: Prevent deletion of the first admin by anyone (including themselves)
        if (isFirstAdmin(userId)) {
            throw new RuntimeException("The first admin cannot be deleted. This ensures system security and prevents lockout.");
        }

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

