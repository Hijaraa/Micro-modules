package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.AuditLogRepository;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.service.AuditService;
import com.safeops.logcollector.service.RolePermissionService;
import com.safeops.logcollector.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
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
    private final PasswordEncoder passwordEncoder;
    private final UserService userService;
    private final RolePermissionService rolePermissionService;
    private final AuditService auditService;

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
                .map(user -> ResponseEntity.ok(UserSummary.builder()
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
                        .build()))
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
            summary = "Réinitialise le 2FA pour un utilisateur",
            description = "Permet à un ADMIN de réinitialiser le 2FA si un utilisateur a perdu l'accès."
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

        userService.resetTwoFactor(id, currentUser.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "2FA reset successfully",
                "username", user.getUsername()
        ));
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
    }

    @Data
    public static class UpdateRolesRequest {
        @NotEmpty(message = "Roles are required")
        private List<String> roles;
    }

    @Data
    public static class ToggleEnabledRequest {
        @NotBlank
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
        @NotBlank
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
}

