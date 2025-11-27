package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.RoleRequest;
import com.safeops.logcollector.model.TwoFactorResetRequest;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.AuditLogRepository;
import com.safeops.logcollector.respository.RoleRequestRepository;
import com.safeops.logcollector.respository.TwoFactorResetRequestRepository;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.service.AuditService;
import com.safeops.logcollector.service.EmailService;
import com.safeops.logcollector.service.RolePermissionService;
import com.safeops.logcollector.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller pour la gestion administrative des utilisateurs
 *
 * EXPLICATION:
 * - Accessible uniquement aux ADMIN
 * - Permet de gérer les rôles des utilisateurs
 * - Permet de créer des comptes ADMIN
 */
@Slf4j
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "API d'administration des utilisateurs (ADMIN uniquement)")
@SecurityRequirement(name = "Bearer Authentication")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final RoleRequestRepository roleRequestRepository;
    private final TwoFactorResetRequestRepository twoFactorResetRequestRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserService userService;
    private final RolePermissionService rolePermissionService;
    private final AuditService auditService;
    private final EmailService emailService;

    // ========================================
    // 👥 GET ALL USERS
    // ========================================

    @GetMapping("/users")
    @Operation(
            summary = "Liste tous les utilisateurs",
            description = "Retourne la liste de tous les utilisateurs avec leurs rôles."
    )
    public ResponseEntity<List<UserSummary>> getAllUsers() {
        List<UserSummary> users = userRepository.findAll().stream()
                .map(this::toUserSummary)
                .collect(Collectors.toList());

        return ResponseEntity.ok(users);
    }

    /**
     * Helper method to convert User to UserSummary
     */
    private UserSummary toUserSummary(User user) {
        boolean isFirstAdmin = userService.isFirstAdmin(user.getId());
        boolean canReset2FADirectly = userService.canResetTwoFactorDirectly(user.getId());
        return UserSummary.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roles(user.getRoles())
                .enabled(user.getEnabled())
                .emailVerified(user.getEmailVerified())
                .twoFactorEnabled(user.getTwoFactorEnabled())
                .createdAt(user.getCreatedAt())
                .lastLoginAt(user.getLastLoginAt())
                .emailVerifiedAt(user.getEmailVerifiedAt())
                .isFirstAdmin(isFirstAdmin)
                .canReset2FADirectly(canReset2FADirectly)
                .twoFactorResetCount(user.getTwoFactorResetCount())
                .twoFactorResetWindowStart(user.getTwoFactorResetWindowStart())
                .build();
    }

    // ========================================
    // 👤 GET USER BY ID
    // ========================================

    @GetMapping("/users/{id}")
    @Operation(
            summary = "Récupère un utilisateur par ID",
            description = "Retourne les détails complets d'un utilisateur."
    )
    public ResponseEntity<UserSummary> getUserById(@PathVariable String id) {
        return userRepository.findById(id)
                .map(user -> {
                    boolean isFirstAdmin = userService.isFirstAdmin(user.getId());
                    boolean canReset2FADirectly = userService.canResetTwoFactorDirectly(user.getId());
                    return ResponseEntity.ok(UserSummary.builder()
                            .id(user.getId())
                            .username(user.getUsername())
                            .email(user.getEmail())
                            .fullName(user.getFullName())
                            .roles(user.getRoles())
                            .enabled(user.getEnabled())
                            .emailVerified(user.getEmailVerified())
                            .twoFactorEnabled(user.getTwoFactorEnabled())
                            .createdAt(user.getCreatedAt())
                            .lastLoginAt(user.getLastLoginAt())
                            .isFirstAdmin(isFirstAdmin)
                            .canReset2FADirectly(canReset2FADirectly)
                            .twoFactorResetCount(user.getTwoFactorResetCount())
                            .twoFactorResetWindowStart(user.getTwoFactorResetWindowStart())
                            .build());
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ========================================
    // 🔄 UPDATE USER ROLES
    // ========================================

    @PutMapping("/users/{id}/roles")
    @Operation(
            summary = "Met à jour les rôles d'un utilisateur",
            description = "Modifie les rôles d'un utilisateur. Seuls les ADMIN peuvent effectuer cette action."
    )
    public ResponseEntity<?> updateUserRoles(
            @PathVariable String id,
            @Valid @RequestBody UpdateRolesRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        // Valider les rôles
        List<User.Role> validRoles = request.getRoles().stream()
                .map(roleName -> {
                    try {
                        return User.Role.valueOf(roleName.toUpperCase());
                    } catch (IllegalArgumentException e) {
                        return null;
                    }
                })
                .filter(role -> role != null)
                .collect(Collectors.toList());

        if (validRoles.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "No valid roles provided"));
        }

        try {
            userService.updateRoles(id, validRoles, currentUser.getUsername(), httpRequest);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }

        return ResponseEntity.ok(Map.of(
                "message", "Roles updated successfully",
                "username", user.getUsername(),
                "roles", validRoles
        ));
    }

    // ========================================
    // ✅ ENABLE/DISABLE USER
    // ========================================

    @PutMapping("/users/{id}/enable")
    @Operation(
            summary = "Active ou désactive un compte utilisateur",
            description = "Permet d'activer ou désactiver un compte utilisateur."
    )
    public ResponseEntity<?> toggleUserEnabled(
            @PathVariable String id,
            @Valid @RequestBody ToggleEnabledRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        userService.toggleAccountEnabled(id, request.getEnabled(), currentUser.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "User " + (request.getEnabled() ? "enabled" : "disabled") + " successfully",
                "username", user.getUsername(),
                "enabled", user.getEnabled()
        ));
    }

    // ========================================
    // 🔐 PASSWORD MANAGEMENT
    // ========================================

    @PutMapping("/users/{id}/password")
    @Operation(
            summary = "Réinitialise le mot de passe d'un utilisateur",
            description = "Permet à un ADMIN de réinitialiser le mot de passe d'un utilisateur."
    )
    public ResponseEntity<?> resetUserPassword(
            @PathVariable String id,
            @Valid @RequestBody ResetPasswordRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        userService.updatePassword(id, request.getNewPassword(), currentUser.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "Password reset successfully",
                "username", user.getUsername()
        ));
    }

    // ========================================
    // 🔒 2FA MANAGEMENT
    // ========================================

    @PutMapping("/users/{id}/2fa")
    @Operation(
            summary = "Active ou désactive le 2FA pour un utilisateur",
            description = "Permet à un ADMIN de gérer le 2FA d'un utilisateur."
    )
    public ResponseEntity<?> toggleUser2FA(
            @PathVariable String id,
            @Valid @RequestBody Toggle2FARequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        userService.toggleTwoFactor(id, request.getEnabled(), currentUser.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "2FA " + (request.getEnabled() ? "enabled" : "disabled") + " successfully",
                "username", user.getUsername(),
                "twoFactorEnabled", user.getTwoFactorEnabled()
        ));
    }

    @PostMapping("/users/{id}/2fa/reset")
    @Operation(
            summary = "Réinitialise le 2FA pour un utilisateur (Direct reset - limited to 3 attempts)",
            description = "Permet à un ADMIN de réinitialiser le 2FA directement. After 3 attempts, user must request admin approval."
    )
    public ResponseEntity<?> resetUser2FA(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        // Check if user can reset directly (less than 3 attempts)
        // For admin-initiated resets, we still track attempts but allow it
        // This is for the direct reset button in admin panel
        boolean canResetDirectly = userService.canResetTwoFactorDirectly(user.getId());
        
        if (!canResetDirectly) {
            return ResponseEntity.status(429).body(Map.of(
                    "error", "Too many reset attempts",
                    "message", "This user has reached the maximum number of direct 2FA reset attempts (3). They must request admin approval through the 2FA reset request system.",
                    "requiresRequest", true
            ));
        }

        // Increment attempt counter
        userService.incrementTwoFactorResetAttempt(user.getId());

        // Reset 2FA
        userService.resetTwoFactor(id, currentUser.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "2FA reset successfully",
                "username", user.getUsername()
        ));
    }

    // ========================================
    // 🗑️ DELETE USERS
    // ========================================

    @DeleteMapping("/users/{id}")
    @Operation(
            summary = "Delete a user",
            description = "Deletes a user account. Cannot delete yourself or the last ADMIN."
    )
    public ResponseEntity<?> deleteUser(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(id)
                .orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        // Prevent self-deletion
        if (user.getUsername().equals(currentUser.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Cannot delete yourself",
                    "message", "You cannot delete your own account."
            ));
        }

        try {
            userService.deleteUser(id, currentUser.getUsername(), httpRequest);
            return ResponseEntity.ok(Map.of(
                    "message", "User deleted successfully",
                    "username", user.getUsername()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Cannot delete user",
                    "message", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/users/bulk")
    @Operation(
            summary = "Delete multiple users",
            description = "Deletes multiple users at once. Cannot delete yourself or the last ADMIN."
    )
    public ResponseEntity<?> deleteUsersBulk(
            @RequestBody BulkDeleteRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        if (request.getUserIds() == null || request.getUserIds().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "No users specified",
                    "message", "Please provide at least one user ID to delete."
            ));
        }

        List<String> deletedUsers = new java.util.ArrayList<>();
        List<String> errors = new java.util.ArrayList<>();

        for (String userId : request.getUserIds()) {
            User user = userRepository.findById(userId).orElse(null);
            if (user == null) {
                errors.add("User with ID " + userId + " not found");
                continue;
            }

            // Prevent self-deletion
            if (user.getUsername().equals(currentUser.getUsername())) {
                errors.add("Cannot delete yourself (" + user.getUsername() + ")");
                continue;
            }

            try {
                userService.deleteUser(userId, currentUser.getUsername(), httpRequest);
                deletedUsers.add(user.getUsername());
            } catch (RuntimeException e) {
                errors.add(user.getUsername() + ": " + e.getMessage());
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("deleted", deletedUsers);
        response.put("deletedCount", deletedUsers.size());
        if (!errors.isEmpty()) {
            response.put("errors", errors);
        }

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/users/all")
    @Operation(
            summary = "Delete all users except yourself",
            description = "Deletes all users except the current admin. Cannot delete yourself or the last ADMIN."
    )
    public ResponseEntity<?> deleteAllUsers(
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        User currentUserEntity = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        List<User> allUsers = userRepository.findAll();
        List<String> deletedUsers = new java.util.ArrayList<>();
        List<String> errors = new java.util.ArrayList<>();

        for (User user : allUsers) {
            // Skip self
            if (user.getId().equals(currentUserEntity.getId())) {
                continue;
            }

            try {
                userService.deleteUser(user.getId(), currentUser.getUsername(), httpRequest);
                deletedUsers.add(user.getUsername());
            } catch (RuntimeException e) {
                errors.add(user.getUsername() + ": " + e.getMessage());
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("deleted", deletedUsers);
        response.put("deletedCount", deletedUsers.size());
        if (!errors.isEmpty()) {
            response.put("errors", errors);
        }

        return ResponseEntity.ok(response);
    }

    // ========================================
    // 🔐 2FA RESET REQUESTS (First Admin Only)
    // ========================================

    @GetMapping("/2fa-reset-requests")
    @Operation(
            summary = "Get all pending 2FA reset requests",
            description = "Returns all pending 2FA reset requests. Only the first admin can access this."
    )
    public ResponseEntity<?> get2FAResetRequests(
            @AuthenticationPrincipal UserDetails currentUser
    ) {
        // Verify that current user is the first admin
        User currentUserEntity = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        if (!userService.isFirstAdmin(currentUserEntity.getId())) {
            return ResponseEntity.status(403).body(Map.of(
                    "error", "Access denied",
                    "message", "Only the first admin can view 2FA reset requests."
            ));
        }

        List<TwoFactorResetRequest> requests = twoFactorResetRequestRepository
                .findByStatusOrderByRequestedAtDesc(TwoFactorResetRequest.Status.PENDING);

        List<Map<String, Object>> summaries = requests.stream()
                .map(request -> {
                    Map<String, Object> summary = new HashMap<>();
                    summary.put("id", request.getId());
                    summary.put("userId", request.getUserId());
                    summary.put("username", request.getUsername());
                    summary.put("email", request.getEmail());
                    summary.put("reason", request.getReason());
                    summary.put("status", request.getStatus());
                    summary.put("requestedAt", request.getRequestedAt());
                    return summary;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
                "requests", summaries,
                "total", summaries.size()
        ));
    }

    @PostMapping("/2fa-reset-requests/{id}/approve")
    @Operation(
            summary = "Approve a 2FA reset request",
            description = "Approves a 2FA reset request and resets the user's 2FA. Only the first admin can approve requests."
    )
    public ResponseEntity<?> approve2FAResetRequest(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        // Verify that current user is the first admin
        User currentUserEntity = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        if (!userService.isFirstAdmin(currentUserEntity.getId())) {
            return ResponseEntity.status(403).body(Map.of(
                    "error", "Access denied",
                    "message", "Only the first admin can approve 2FA reset requests."
            ));
        }

        TwoFactorResetRequest request = twoFactorResetRequestRepository.findById(id)
                .orElse(null);

        if (request == null) {
            return ResponseEntity.notFound().build();
        }

        if (request.getStatus() != TwoFactorResetRequest.Status.PENDING) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Request already processed",
                    "message", "This request has already been processed."
            ));
        }

        User user = userRepository.findById(request.getUserId())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "User not found",
                    "message", "The user associated with this request no longer exists."
            ));
        }

        // Reset 2FA - this will reset toggleCount to 0 and clear the window
        try {
            userService.resetTwoFactor(user.getId(), currentUser.getUsername(), httpRequest);
        } catch (RuntimeException e) {
            log.error("Failed to reset 2FA for user: {}", user.getUsername(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Failed to reset 2FA",
                    "message", e.getMessage()
            ));
        }
        
        // Reload user to verify the reset worked
        User updatedUser = userRepository.findById(user.getId())
                .orElse(null);
        
        if (updatedUser != null) {
            // Verify the reset worked
            if (updatedUser.getTwoFactorToggleCount() != null && updatedUser.getTwoFactorToggleCount() != 0) {
                log.error("CRITICAL: 2FA toggle count was not reset after approval! User: {}, toggleCount: {}. Attempting direct database update...", 
                        updatedUser.getUsername(), updatedUser.getTwoFactorToggleCount());
                // Force reset one more time with explicit null check
                updatedUser.setTwoFactorToggleCount(0);
                updatedUser.setTwoFactorToggleWindowStart(null);
                updatedUser.setTwoFactorResetCount(0);
                updatedUser.setTwoFactorResetWindowStart(null);
                updatedUser.setUpdatedAt(LocalDateTime.now());
                userRepository.save(updatedUser);
                
                // Reload again to verify
                updatedUser = userRepository.findById(user.getId()).orElse(null);
                if (updatedUser != null && updatedUser.getTwoFactorToggleCount() != null && updatedUser.getTwoFactorToggleCount() != 0) {
                    log.error("CRITICAL: Force update also failed! User: {}, toggleCount: {}. Manual database update required.", 
                            updatedUser.getUsername(), updatedUser.getTwoFactorToggleCount());
                } else {
                    log.info("Force update successful. User: {}, toggleCount reset to: {}", 
                            updatedUser != null ? updatedUser.getUsername() : "unknown",
                            updatedUser != null ? updatedUser.getTwoFactorToggleCount() : "unknown");
                }
            } else {
                log.info("2FA reset verified successfully. User: {}, toggleCount: {}", 
                        updatedUser.getUsername(), updatedUser.getTwoFactorToggleCount());
            }
        }

        // Update request status
        request.setStatus(TwoFactorResetRequest.Status.APPROVED);
        request.setReviewedBy(currentUser.getUsername());
        request.setReviewedAt(LocalDateTime.now());
        twoFactorResetRequestRepository.save(request);

        // Send email notification to user
        try {
            send2FAResetApprovalEmail(user);
        } catch (Exception e) {
            log.error("Failed to send 2FA reset approval email to: {}", user.getEmail(), e);
            // Continue even if email fails
        }

        return ResponseEntity.ok(Map.of(
                "message", "2FA reset request approved and 2FA has been reset",
                "username", user.getUsername(),
                "requestId", request.getId()
        ));
    }

    @PostMapping("/2fa-reset-requests/{id}/deny")
    @Operation(
            summary = "Deny a 2FA reset request",
            description = "Denies a 2FA reset request. Only the first admin can deny requests."
    )
    public ResponseEntity<?> deny2FAResetRequest(
            @PathVariable String id,
            @Valid @RequestBody Deny2FAResetRequest denyRequest,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        // Verify that current user is the first admin
        User currentUserEntity = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        if (!userService.isFirstAdmin(currentUserEntity.getId())) {
            return ResponseEntity.status(403).body(Map.of(
                    "error", "Access denied",
                    "message", "Only the first admin can deny 2FA reset requests."
            ));
        }

        TwoFactorResetRequest request = twoFactorResetRequestRepository.findById(id)
                .orElse(null);

        if (request == null) {
            return ResponseEntity.notFound().build();
        }

        if (request.getStatus() != TwoFactorResetRequest.Status.PENDING) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Request already processed",
                    "message", "This request has already been processed."
            ));
        }

        User user = userRepository.findById(request.getUserId())
                .orElse(null);

        // Update request status
        request.setStatus(TwoFactorResetRequest.Status.DENIED);
        request.setReviewedBy(currentUser.getUsername());
        request.setReviewedAt(LocalDateTime.now());
        request.setAdminNotes(denyRequest.getReason());
        twoFactorResetRequestRepository.save(request);

        // Send email notification to user
        if (user != null) {
            try {
                send2FAResetDenialEmail(user, denyRequest.getReason());
            } catch (Exception e) {
                log.error("Failed to send 2FA reset denial email to: {}", user.getEmail(), e);
                // Continue even if email fails
            }
        }

        // Log audit
        auditService.logAction(
                currentUser.getUsername(),
                AuditLog.ActionType.TWO_FACTOR_RESET,
                String.format("2FA reset request denied for user: %s", request.getUsername()),
                request.getUserId(),
                request.getUsername(),
                Map.of("requestId", request.getId(), "reason", denyRequest.getReason()),
                httpRequest
        );

        return ResponseEntity.ok(Map.of(
                "message", "2FA reset request denied",
                "requestId", request.getId()
        ));
    }

    /**
     * Send email to user when 2FA reset request is denied
     */
    private void send2FAResetDenialEmail(User user, String reason) {
        String subject = "2FA Reset Request Denied";
        String htmlBody = build2FAResetDenialEmailBody(user, reason);
        emailService.sendHtmlEmail(user.getEmail(), subject, htmlBody);
    }

    /**
     * Build HTML email body for 2FA reset denial notification
     */
    private String build2FAResetDenialEmailBody(User user, String reason) {
        return String.format("""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #f44336 0%%, #d32f2f 100%%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                    .info-box { background: #ffebee; border-left: 4px solid #f44336; padding: 15px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>2FA Reset Request Denied</h1>
                    </div>
                    <div class="content">
                        <p>Hello %s,</p>
                        <div class="info-box">
                            <strong>Your 2FA reset request has been denied.</strong>
                        </div>
                        <p><strong>Reason:</strong></p>
                        <p>%s</p>
                        <p>If you believe this is an error or need further assistance, please contact support.</p>
                        <p>Thank you,<br>SafeOps LogMiner Team</p>
                    </div>
                </div>
            </body>
            </html>
            """,
            user.getFullName() != null ? user.getFullName() : user.getUsername(),
            reason != null ? reason : "No reason provided"
        );
    }

    /**
     * Send email to user when 2FA reset is approved
     */
    private void send2FAResetApprovalEmail(User user) {
        String subject = "Your 2FA Has Been Reset";
        String htmlBody = build2FAResetApprovalEmailBody(user);
        emailService.sendHtmlEmail(user.getEmail(), subject, htmlBody);
    }

    /**
     * Build HTML email body for 2FA reset approval notification
     */
    private String build2FAResetApprovalEmailBody(User user) {
        return String.format("""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                    .info-box { background: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; margin: 20px 0; }
                    .warning-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>2FA Reset Approved</h1>
                    </div>
                    <div class="content">
                        <p>Hello %s,</p>
                        <div class="info-box">
                            <strong>Your 2FA has been successfully reset.</strong>
                        </div>
                        <p>Your two-factor authentication (2FA) has been reset by the administrator. You can now:</p>
                        <ul>
                            <li>Log in to your account without 2FA</li>
                            <li>Set up a new 2FA method from your profile settings</li>
                        </ul>
                        <div class="warning-box">
                            <strong>Security Notice:</strong><br>
                            If you did not request this reset, please contact support immediately and secure your account.
                        </div>
                        <p>Thank you,<br>SafeOps LogMiner Team</p>
                    </div>
                </div>
            </body>
            </html>
            """,
            user.getFullName() != null ? user.getFullName() : user.getUsername()
        );
    }

    // ========================================
    // 🔍 SEARCH USERS
    // ========================================

    @GetMapping("/users/search")
    @Operation(
            summary = "Recherche des utilisateurs",
            description = "Recherche des utilisateurs par username ou email."
    )
    public ResponseEntity<List<UserSummary>> searchUsers(
            @RequestParam(required = false) String query
    ) {
        List<UserSummary> users;
        
        if (query == null || query.trim().isEmpty()) {
            users = userRepository.findAll().stream()
                    .map(this::toUserSummary)
                    .collect(Collectors.toList());
        } else {
            String searchQuery = query.trim().toLowerCase();
            users = userRepository.findAll().stream()
                    .filter(user -> 
                            (user.getUsername() != null && user.getUsername().toLowerCase().contains(searchQuery)) ||
                            (user.getEmail() != null && user.getEmail().toLowerCase().contains(searchQuery)) ||
                            (user.getFullName() != null && user.getFullName().toLowerCase().contains(searchQuery))
                    )
                    .map(this::toUserSummary)
                    .collect(Collectors.toList());
        }

        return ResponseEntity.ok(users);
    }

    // ========================================
    // 📋 AUDIT LOGS
    // ========================================

    @GetMapping("/audit-logs")
    @Operation(
            summary = "Récupère les logs d'audit",
            description = "Retourne les logs d'audit pour la traçabilité des actions."
    )
    public ResponseEntity<List<AuditLogSummary>> getAuditLogs(
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String actionType,
            @RequestParam(required = false, defaultValue = "100") int limit
    ) {
        List<com.safeops.logcollector.model.AuditLog> logs;

        if (userId != null && !userId.isEmpty()) {
            logs = auditLogRepository.findByTargetUserIdOrderByTimestampDesc(userId);
        } else if (actionType != null && !actionType.isEmpty()) {
            try {
                com.safeops.logcollector.model.AuditLog.ActionType type = 
                        com.safeops.logcollector.model.AuditLog.ActionType.valueOf(actionType.toUpperCase());
                logs = auditLogRepository.findByActionTypeOrderByTimestampDesc(type);
            } catch (IllegalArgumentException e) {
                logs = auditLogRepository.findAll();
            }
        } else {
            logs = auditLogRepository.findAll();
        }

        // Limiter les résultats
        logs = logs.stream()
                .limit(limit)
                .collect(Collectors.toList());

        List<AuditLogSummary> summaries = logs.stream()
                .map(log -> AuditLogSummary.builder()
                        .id(log.getId())
                        .performedBy(log.getPerformedBy())
                        .targetUserId(log.getTargetUserId())
                        .targetUsername(log.getTargetUsername())
                        .actionType(log.getActionType())
                        .description(log.getDescription())
                        .timestamp(log.getTimestamp())
                        .details(log.getDetails())
                        .build())
                .collect(Collectors.toList());

        return ResponseEntity.ok(summaries);
    }

    // ========================================
    // 🔐 CREATE ADMIN USER
    // ========================================

    /**
     * Create a new user with specified role (ADMIN only)
     * This allows admin to create users with any role (USER, DEVELOPER, VIEWER, or ADMIN)
     */
    @PostMapping("/users")
    @Operation(
            summary = "Create a new user with specified role",
            description = "Allows ADMIN to create a new user account with any role (USER, DEVELOPER, VIEWER, or ADMIN)."
    )
    public ResponseEntity<?> createUser(
            @Valid @RequestBody CreateUserRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        // Validate role
        User.Role role;
        try {
            role = User.Role.valueOf(request.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid role",
                    "message", "Role must be one of: USER, DEVELOPER, VIEWER, ADMIN"
            ));
        }

        // Check if username or email already exists
        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already exists"));
        }

        // Create the user
        User newUser = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(List.of(role))
                .enabled(request.getEnabled() != null ? request.getEnabled() : true)
                .emailVerified(false) // User must verify email
                .twoFactorEnabled(request.getTwoFactorEnabled() != null ? request.getTwoFactorEnabled() : true)
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        userRepository.save(newUser);

        // Log audit
        auditService.logAction(
                currentUser.getUsername(),
                AuditLog.ActionType.USER_CREATED,
                String.format("User created with role %s: %s", role, newUser.getUsername()),
                newUser.getId(),
                newUser.getUsername(),
                Map.of("role", role.name(), "createdBy", currentUser.getUsername()),
                httpRequest
        );

        log.info("User created by {}: {} with role {}", currentUser.getUsername(), newUser.getUsername(), role);

        return ResponseEntity.ok(Map.of(
                "message", "User created successfully",
                "username", newUser.getUsername(),
                "email", newUser.getEmail(),
                "role", role.name(),
                "id", newUser.getId()
        ));
    }

    // ========================================
    // 📧 USER INVITATION
    // ========================================

    @PostMapping("/users/invite")
    @Operation(
            summary = "Invite a new user",
            description = "Creates a new user account and sends an invitation email with a temporary password."
    )
    public ResponseEntity<?> inviteUser(
            @Valid @RequestBody InviteUserRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        // Validate role
        User.Role role;
        try {
            role = User.Role.valueOf(request.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid role",
                    "message", "Role must be one of: USER, DEVELOPER, VIEWER, ADMIN"
            ));
        }

        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            // Find the existing user to provide more context
            User existingUser = userRepository.findByEmail(request.getEmail()).orElse(null);
            String existingUsername = existingUser != null ? existingUser.getUsername() : "unknown";
            String existingRoles = existingUser != null && existingUser.getRoles() != null 
                    ? existingUser.getRoles().stream()
                            .map(User.Role::name)
                            .collect(java.util.stream.Collectors.joining(", "))
                    : "unknown";
            
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Email already exists",
                    "message", String.format(
                            "A user with the email '%s' already exists in the system. " +
                            "Username: %s, Role(s): %s. " +
                            "Please use a different email address or contact the existing user.",
                            request.getEmail(), existingUsername, existingRoles
                    ),
                    "field", "email",
                    "existingUsername", existingUsername,
                    "existingRoles", existingRoles
            ));
        }

        // Generate temporary password
        String tempPassword = generateTemporaryPassword();
        String encodedPassword = passwordEncoder.encode(tempPassword);

        // Generate unique username from email
        String baseUsername = request.getEmail().split("@")[0];
        String generatedUsername = baseUsername + "_" + System.currentTimeMillis() % 10000;
        
        // Ensure username is unique (very unlikely but check anyway)
        int attempts = 0;
        while (userRepository.existsByUsername(generatedUsername) && attempts < 10) {
            generatedUsername = baseUsername + "_" + (System.currentTimeMillis() % 100000) + "_" + attempts;
            attempts++;
        }
        
        if (userRepository.existsByUsername(generatedUsername)) {
            log.error("Failed to generate unique username for email: {}", request.getEmail());
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Failed to create user",
                    "message", "Unable to generate a unique username. Please try again or contact support."
            ));
        }

        // Create the user
        // For invited users: email is considered verified since admin invited them via email
        LocalDateTime now = LocalDateTime.now();
        User newUser = User.builder()
                .username(generatedUsername)
                .email(request.getEmail())
                .password(encodedPassword)
                .fullName(request.getFullName() != null ? request.getFullName() : "")
                .roles(List.of(role))
                .enabled(true)
                .emailVerified(true) // Email is verified for invited users (admin sent invitation to this email)
                .emailVerifiedAt(now) // Set verification timestamp
                .twoFactorEnabled(false) // Will be set up on first login
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .createdAt(now)
                .updatedAt(now)
                .build();

        userRepository.save(newUser);

        // Send invitation email
        try {
            sendInvitationEmail(newUser, tempPassword, request.getPersonalMessage(), role);
        } catch (Exception e) {
            log.error("Failed to send invitation email to: {}", request.getEmail(), e);
            // Continue even if email fails - user can still be created
        }

        // Log audit
        auditService.logAction(
                currentUser.getUsername(),
                AuditLog.ActionType.USER_CREATED,
                String.format("User invited with role %s: %s", role, newUser.getEmail()),
                newUser.getId(),
                newUser.getUsername(),
                Map.of("role", role.name(), "invitedBy", currentUser.getUsername(), "invitation", true),
                httpRequest
        );

        log.info("User invited by {}: {} with role {}", currentUser.getUsername(), newUser.getEmail(), role);

        return ResponseEntity.ok(Map.of(
                "message", "User invitation sent successfully",
                "email", newUser.getEmail(),
                "role", role.name(),
                "id", newUser.getId(),
                "username", newUser.getUsername(),
                "note", "Invitation email sent with temporary password"
        ));
    }

    /**
     * Generate a temporary password for invited users
     */
    private String generateTemporaryPassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        java.util.Random random = new java.util.Random();
        StringBuilder password = new StringBuilder();
        for (int i = 0; i < 12; i++) {
            password.append(chars.charAt(random.nextInt(chars.length())));
        }
        return password.toString();
    }

    /**
     * Send invitation email to new user
     */
    private void sendInvitationEmail(User user, String tempPassword, String personalMessage, User.Role role) {
        try {
            String subject = "You've been invited to SafeOps LogMiner";
            String htmlBody = buildInvitationEmailBody(user, tempPassword, personalMessage, role);
            
            // Send the email using EmailService
            emailService.sendHtmlEmail(user.getEmail(), subject, htmlBody);
            
            log.info("✓ Invitation email sent successfully to: {} with temp password: {}", user.getEmail(), tempPassword);
        } catch (Exception e) {
            log.error("✗ Error sending invitation email to: {}", user.getEmail(), e);
            throw new RuntimeException("Failed to send invitation email: " + e.getMessage(), e);
        }
    }

    /**
     * Build invitation email HTML body
     */
    private String buildInvitationEmailBody(User user, String tempPassword, String personalMessage, User.Role role) {
        String greeting = user.getFullName() != null && !user.getFullName().trim().isEmpty() 
                ? "Hi " + user.getFullName() + "," 
                : "Hi,";
        
        String roleDescription = switch (role) {
            case ADMIN -> "Administrator (Full system access)";
            case DEVELOPER -> "Developer (Full access except user management)";
            case USER -> "User (Standard access)";
            case VIEWER -> "Viewer (Read-only access)";
        };
        
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>You've been invited to SafeOps LogMiner</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
                <table role="presentation" style="width: 100%%; border-collapse: collapse; background-color: #f5f5f5; padding: 20px;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 100%%; max-width: 600px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                                <!-- Header -->
                                <tr>
                                    <td style="background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); padding: 40px 30px; text-align: center;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">
                                            You've been invited!
                                        </h1>
                                    </td>
                                </tr>
                                
                                <!-- Content -->
                                <tr>
                                    <td style="padding: 40px 30px;">
                                        <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.6;">
                                            %s
                                        </p>
                                        %s
                                        <p style="margin: 20px 0; color: #333333; font-size: 16px; line-height: 1.6;">
                                            You've been invited to join <strong>SafeOps LogMiner</strong> as a <strong>%s</strong> (%s).
                                        </p>
                                        
                                        <!-- Credentials Box -->
                                        <div style="background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;">
                                            <p style="margin: 0 0 15px 0; color: #ffffff; font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">
                                                Your Login Credentials
                                            </p>
                                            <div style="background-color: rgba(255, 255, 255, 0.2); border-radius: 8px; padding: 20px; margin: 15px 0;">
                                                <p style="margin: 0 0 10px 0; color: #ffffff; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">
                                                    Username
                                                </p>
                                                <p style="margin: 0 0 20px 0; color: #ffffff; font-size: 18px; font-weight: 600; font-family: 'Courier New', monospace;">
                                                    %s
                                                </p>
                                                <p style="margin: 0 0 10px 0; color: #ffffff; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">
                                                    Temporary Password
                                                </p>
                                                <p style="margin: 0; color: #ffffff; font-size: 18px; font-weight: 600; font-family: 'Courier New', monospace;">
                                                    %s
                                                </p>
                                            </div>
                                        </div>
                                        
                                        <!-- Action Button -->
                                        <div style="text-align: center; margin: 30px 0;">
                                            <a href="http://localhost:3000/auth" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);">
                                                Log in to SafeOps
                                            </a>
                                        </div>
                                        
                                        <!-- Info Box -->
                                        <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 15px 20px; margin: 30px 0; border-radius: 4px;">
                                            <p style="margin: 0; color: #666666; font-size: 14px; line-height: 1.6;">
                                                <strong style="color: #333333;">✅ Your account is ready!</strong><br>
                                                Your email has been verified by the administrator. You can log in immediately with the credentials above.<br><br>
                                                <strong style="color: #333333;">🔒 Security Notice:</strong><br>
                                                Please change your temporary password immediately after your first login. 
                                                For security reasons, please do not share your credentials with anyone.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                                
                                <!-- Footer -->
                                <tr>
                                    <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #e9ecef;">
                                        <p style="margin: 0; color: #999999; font-size: 12px; line-height: 1.6;">
                                            This is an automated invitation from <strong>SafeOps LogMiner</strong><br>
                                            Please do not reply to this email.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
            """.formatted(
                greeting,
                personalMessage != null && !personalMessage.trim().isEmpty() 
                    ? "<p style=\"margin: 20px 0; color: #333333; font-size: 16px; line-height: 1.6; font-style: italic; padding: 15px; background-color: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px;\">" + personalMessage + "</p>" 
                    : "",
                role.name(),
                roleDescription,
                user.getUsername(),
                tempPassword
            );
    }

    // ========================================
    // 📋 ROLE REQUEST MANAGEMENT
    // ========================================

    @GetMapping("/role-requests")
    @Operation(
            summary = "List all role requests",
            description = "Returns all role change requests, optionally filtered by status."
    )
    public ResponseEntity<List<RoleRequestSummary>> getRoleRequests(
            @RequestParam(required = false) String status
    ) {
        List<RoleRequest> requests;
        
        if (status != null && !status.trim().isEmpty()) {
            try {
                RoleRequest.Status requestStatus = RoleRequest.Status.valueOf(status.toUpperCase());
                requests = roleRequestRepository.findByStatusOrderByRequestedAtDesc(requestStatus);
            } catch (IllegalArgumentException e) {
                requests = roleRequestRepository.findAll();
            }
        } else {
            requests = roleRequestRepository.findAll();
        }

        List<RoleRequestSummary> summaries = requests.stream()
                .map(this::toRoleRequestSummary)
                .collect(Collectors.toList());

        return ResponseEntity.ok(summaries);
    }

    @GetMapping("/role-requests/pending")
    @Operation(
            summary = "Get pending role requests count",
            description = "Returns the count of pending role requests for dashboard notifications."
    )
    public ResponseEntity<Map<String, Object>> getPendingRoleRequestsCount() {
        long count = roleRequestRepository.countByStatus(RoleRequest.Status.PENDING);
        return ResponseEntity.ok(Map.of(
                "count", count,
                "hasPending", count > 0
        ));
    }

    @GetMapping("/role-requests/{id}")
    @Operation(
            summary = "Get role request by ID",
            description = "Returns details of a specific role request."
    )
    public ResponseEntity<RoleRequestSummary> getRoleRequestById(@PathVariable String id) {
        return roleRequestRepository.findById(id)
                .map(request -> ResponseEntity.ok(toRoleRequestSummary(request)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/role-requests/{id}/approve")
    @Operation(
            summary = "Approve a role request",
            description = "Approves a role change request and updates the user's role."
    )
    public ResponseEntity<?> approveRoleRequest(
            @PathVariable String id,
            @Valid @RequestBody(required = false) ApproveRoleRequestRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        RoleRequest roleRequest = roleRequestRepository.findById(id)
                .orElse(null);

        if (roleRequest == null) {
            return ResponseEntity.notFound().build();
        }

        if (roleRequest.getStatus() != RoleRequest.Status.PENDING) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Request already processed",
                    "message", "This role request has already been " + roleRequest.getStatus().name().toLowerCase() + "."
            ));
        }

        User user = userRepository.findById(roleRequest.getUserId())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "User not found"));
        }

        // Update user role
        userService.updateRoles(
                user.getId(),
                List.of(roleRequest.getRequestedRole()),
                currentUser.getUsername(),
                httpRequest
        );

        // Update role request
        roleRequest.setStatus(RoleRequest.Status.APPROVED);
        roleRequest.setReviewedBy(currentUser.getUsername());
        roleRequest.setReviewedAt(LocalDateTime.now());
        if (request != null && request.getAdminNotes() != null) {
            roleRequest.setAdminNotes(request.getAdminNotes());
        }
        roleRequestRepository.save(roleRequest);

        log.info("Role request approved: {} -> {} for user {}", 
                roleRequest.getCurrentRole(), 
                roleRequest.getRequestedRole(), 
                user.getUsername());

        return ResponseEntity.ok(Map.of(
                "message", "Role request approved successfully",
                "userId", user.getId(),
                "username", user.getUsername(),
                "newRole", roleRequest.getRequestedRole().name()
        ));
    }

    @PostMapping("/role-requests/{id}/deny")
    @Operation(
            summary = "Deny a role request",
            description = "Denies a role change request."
    )
    public ResponseEntity<?> denyRoleRequest(
            @PathVariable String id,
            @Valid @RequestBody DenyRoleRequestRequest request,
            @AuthenticationPrincipal UserDetails currentUser,
            HttpServletRequest httpRequest
    ) {
        RoleRequest roleRequest = roleRequestRepository.findById(id)
                .orElse(null);

        if (roleRequest == null) {
            return ResponseEntity.notFound().build();
        }

        if (roleRequest.getStatus() != RoleRequest.Status.PENDING) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Request already processed",
                    "message", "This role request has already been " + roleRequest.getStatus().name().toLowerCase() + "."
            ));
        }

        // Update role request
        roleRequest.setStatus(RoleRequest.Status.DENIED);
        roleRequest.setReviewedBy(currentUser.getUsername());
        roleRequest.setReviewedAt(LocalDateTime.now());
        roleRequest.setAdminNotes(request.getReason());
        roleRequestRepository.save(roleRequest);

        // Log audit
        auditService.logAction(
                currentUser.getUsername(),
                AuditLog.ActionType.ROLE_UPDATED,
                String.format("Role request denied for user: %s (requested: %s)", 
                        roleRequest.getUsername(), 
                        roleRequest.getRequestedRole()),
                roleRequest.getUserId(),
                roleRequest.getUsername(),
                Map.of(
                        "requestedRole", roleRequest.getRequestedRole().name(),
                        "currentRole", roleRequest.getCurrentRole().name(),
                        "denialReason", request.getReason()
                ),
                httpRequest
        );

        log.info("Role request denied: {} -> {} for user {}", 
                roleRequest.getCurrentRole(), 
                roleRequest.getRequestedRole(), 
                roleRequest.getUsername());

        return ResponseEntity.ok(Map.of(
                "message", "Role request denied",
                "userId", roleRequest.getUserId(),
                "username", roleRequest.getUsername()
        ));
    }

    /**
     * Helper method to convert RoleRequest to RoleRequestSummary
     */
    private RoleRequestSummary toRoleRequestSummary(RoleRequest request) {
        return RoleRequestSummary.builder()
                .id(request.getId())
                .userId(request.getUserId())
                .username(request.getUsername())
                .email(request.getEmail())
                .currentRole(request.getCurrentRole())
                .requestedRole(request.getRequestedRole())
                .status(request.getStatus())
                .reason(request.getReason())
                .managerEmail(request.getManagerEmail())
                .adminNotes(request.getAdminNotes())
                .reviewedBy(request.getReviewedBy())
                .requestedAt(request.getRequestedAt())
                .reviewedAt(request.getReviewedAt())
                .build();
    }

    // ========================================
    // 📊 DTOs
    // ========================================

    @Data
    @lombok.Builder
    public static class UserSummary {
        private String id;
        private String username;
        private String email;
        private String fullName;
        private List<User.Role> roles;
        private Boolean enabled;
        private Boolean emailVerified;
        private Boolean twoFactorEnabled;
        private LocalDateTime createdAt;
        private LocalDateTime lastLoginAt;
        private LocalDateTime emailVerifiedAt;
        private Boolean isFirstAdmin; // Indicates if this user is the first admin (oldest admin by creation date)
        private Boolean canReset2FADirectly; // Can reset 2FA directly (less than 3 attempts)
        private Integer twoFactorResetCount; // Number of 2FA reset attempts
        private LocalDateTime twoFactorResetWindowStart; // Start of reset attempt window
    }

    @Data
    public static class UpdateRolesRequest {
        @NotEmpty(message = "Roles are required")
        private List<String> roles;
    }

    @Data
    public static class ToggleEnabledRequest {
        @NotNull(message = "Enabled flag is required")
        private Boolean enabled;
    }

    @Data
    public static class CreateUserRequest {
        @NotBlank(message = "Username is required")
        private String username;

        @NotBlank(message = "Email is required")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        @NotBlank(message = "Role is required")
        private String role; // USER, DEVELOPER, VIEWER, or ADMIN

        private String fullName;
        private Boolean enabled;
        private Boolean twoFactorEnabled;
    }

    @Data
    public static class ResetPasswordRequest {
        @NotBlank(message = "New password is required")
        private String newPassword;
    }

    @Data
    public static class Toggle2FARequest {
        // Use @NotNull for Boolean instead of @NotBlank (which is for Strings)
        @NotNull(message = "Enabled flag is required")
        private Boolean enabled;
    }

    @Data
    @lombok.Builder
    public static class AuditLogSummary {
        private String id;
        private String performedBy;
        private String targetUserId;
        private String targetUsername;
        private AuditLog.ActionType actionType;
        private String description;
        private LocalDateTime timestamp;
        private Map<String, Object> details;
    }

    @Data
    @lombok.Builder
    public static class RoleRequestSummary {
        private String id;
        private String userId;
        private String username;
        private String email;
        private User.Role currentRole;
        private User.Role requestedRole;
        private RoleRequest.Status status;
        private String reason;
        private String managerEmail;
        private String adminNotes;
        private String reviewedBy;
        private LocalDateTime requestedAt;
        private LocalDateTime reviewedAt;
    }

    @Data
    public static class ApproveRoleRequestRequest {
        private String adminNotes;
    }

    @Data
    public static class DenyRoleRequestRequest {
        @NotBlank(message = "Reason is required")
        private String reason;
    }

    @Data
    public static class InviteUserRequest {
        @NotBlank(message = "Email is required")
        private String email;

        @NotBlank(message = "Role is required")
        private String role; // USER, DEVELOPER, VIEWER, or ADMIN

        private String fullName;
        private String personalMessage; // Optional personal message for invitation email
    }

    @Data
    public static class BulkDeleteRequest {
        @NotNull(message = "User IDs are required")
        private List<String> userIds;
    }

    @Data
    public static class Deny2FAResetRequest {
        @NotBlank(message = "Reason is required")
        private String reason;
    }
}

