package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.security.JwtUtil;
import com.safeops.logcollector.service.AuditService;
import com.safeops.logcollector.service.SetupSecurityService;
import org.springframework.security.core.userdetails.UserDetailsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Setup Controller for initial system configuration
 * 
 * EXPLICATION:
 * - Public endpoints for initial setup
 * - Only accessible when no admin exists
 * - Used to create the first admin account
 */
@Slf4j
@RestController
@RequestMapping("/api/setup")
@RequiredArgsConstructor
@Tag(name = "Setup", description = "Initial system setup (public, only when no admin exists)")
public class SetupController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserDetailsService userDetailsService;
    private final SetupSecurityService setupSecurityService;
    private final AuditService auditService;

    /**
     * Check if system needs setup (no admin exists)
     */
    @GetMapping("/check")
    @Operation(
            summary = "Check if system needs initial setup",
            description = "Returns true if no admin user exists, indicating setup is needed."
    )
    public ResponseEntity<Map<String, Object>> checkSetup(HttpServletRequest request) {
        // Security check
        SetupSecurityService.SetupCheckResult securityCheck = setupSecurityService.checkSetupAllowed(request);
        
        if (!securityCheck.isAllowed()) {
            return ResponseEntity.status(securityCheck.isRateLimited() ? 429 : 403).body(Map.of(
                    "needsSetup", false,
                    "error", securityCheck.getReason(),
                    "rateLimited", securityCheck.isRateLimited()
            ));
        }

        long adminCount = userRepository.findAll().stream()
                .filter(user -> user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN))
                .count();

        boolean needsSetup = adminCount == 0;

        return ResponseEntity.ok(Map.of(
                "needsSetup", needsSetup,
                "adminCount", adminCount,
                "message", needsSetup 
                    ? "No admin found. Please create the first admin account." 
                    : "System is already set up."
        ));
    }

    /**
     * Create the first admin account
     * This is a PUBLIC endpoint that only works when no admin exists
     */
    @PostMapping("/create-admin")
    @Operation(
            summary = "Create the first admin account",
            description = "Creates the initial admin account. Only works if no admin exists. This is a public endpoint for initial setup."
    )
    public ResponseEntity<?> createInitialAdmin(
            @Valid @RequestBody CreateInitialAdminRequest request,
            HttpServletRequest httpRequest
    ) {
        // SECURITY: Check if setup is allowed (rate limiting, etc.)
        SetupSecurityService.SetupCheckResult securityCheck = setupSecurityService.checkSetupAllowed(httpRequest);
        
        if (!securityCheck.isAllowed()) {
            setupSecurityService.recordSetupAttempt(httpRequest, false);
            return ResponseEntity.status(securityCheck.isRateLimited() ? 429 : 403).body(Map.of(
                    "error", securityCheck.getReason(),
                    "rateLimited", securityCheck.isRateLimited()
            ));
        }

        // SECURITY: Validate password strength
        SetupSecurityService.PasswordValidationResult passwordValidation = 
                setupSecurityService.validatePassword(request.getPassword());
        
        if (!passwordValidation.isValid()) {
            setupSecurityService.recordSetupAttempt(httpRequest, false);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Password validation failed",
                    "message", passwordValidation.getMessage(),
                    "strength", passwordValidation.getStrength()
            ));
        }

        // Check if any admin already exists
        long adminCount = userRepository.findAll().stream()
                .filter(user -> user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN))
                .count();

        if (adminCount > 0) {
            setupSecurityService.recordSetupAttempt(httpRequest, false);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Admin already exists",
                    "message", "An admin account already exists. Please use the admin login or contact an existing admin."
            ));
        }

        // Check if username or email already exists
        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Username already exists",
                    "message", "This username is already taken."
            ));
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Email already exists",
                    "message", "This email is already registered."
            ));
        }

        // Create the admin user
        // IMPORTANT: For initial setup, we mark email as verified so admin can login immediately
        // This is secure because setup is a one-time process and the admin is creating their own account
        User admin = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(List.of(User.Role.ADMIN))
                .enabled(true)
                .emailVerified(true) // Initial admin email is auto-verified during setup
                .emailVerifiedAt(LocalDateTime.now()) // Set verification timestamp
                .twoFactorEnabled(false) // 2FA can be enabled later by the admin
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        userRepository.save(admin);

        // SECURITY: Record successful setup attempt
        setupSecurityService.recordSetupAttempt(httpRequest, true);

        // SECURITY: Log audit event
        String clientIp = extractClientIp(httpRequest);
        auditService.logAction(
                "SYSTEM_SETUP",
                AuditLog.ActionType.USER_CREATED,
                String.format("Initial admin account created during system setup: %s", admin.getUsername()),
                admin.getId(),
                admin.getUsername(),
                Map.of(
                        "setup", true,
                        "ipAddress", clientIp,
                        "userAgent", httpRequest.getHeader("User-Agent")
                ),
                httpRequest
        );

        log.warn("🔐 SECURITY EVENT: Initial admin account created: {} from IP: {}", 
                admin.getUsername(), clientIp);

        // Generate JWT token for the new admin
        UserDetails userDetails = userDetailsService.loadUserByUsername(admin.getUsername());
        String token = jwtUtil.generateToken(userDetails);

        return ResponseEntity.ok(Map.of(
                "message", "Initial admin account created successfully",
                "username", admin.getUsername(),
                "email", admin.getEmail(),
                "token", token,
                "role", "ADMIN",
                "expiresIn", "Never (admin token)",
                "createdAt", LocalDateTime.now().toString(),
                "nextStep", "Your admin token has been generated. Save it securely!",
                "securityNote", "This is a one-time setup. The setup endpoint is now disabled."
        ));
    }

    /**
     * Extract client IP address from request
     * Priority: X-Client-IP > X-Forwarded-For > X-Real-IP > Remote Address
     * Normalizes IPv6 localhost to IPv4 for better readability
     */
    private String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = null;

        // Priority 1: X-Client-IP (highest priority - sent by client/frontend with public IP)
        String clientIp = request.getHeader("X-Client-IP");
        if (clientIp != null && !clientIp.isEmpty() && !"unknown".equalsIgnoreCase(clientIp)) {
            ip = clientIp.trim();
        }

        // Priority 2: X-Forwarded-For (most common in proxied environments)
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isEmpty() && !"unknown".equalsIgnoreCase(forwardedFor)) {
                // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
                // Take the first one (original client IP)
                if (forwardedFor.contains(",")) {
                    ip = forwardedFor.split(",")[0].trim();
                } else {
                    ip = forwardedFor.trim();
                }
            }
        }

        // Priority 3: X-Real-IP
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isEmpty() && !"unknown".equalsIgnoreCase(realIp)) {
                ip = realIp.trim();
            }
        }

        // Priority 4: Fall back to remote address
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }

        // Normalize IPv6 localhost to IPv4 for better readability
        if (ip != null) {
            ip = normalizeLocalhost(ip);
        }

        return ip != null && !ip.isEmpty() ? ip : "unknown";
    }

    /**
     * Normalize localhost addresses for better readability
     * Converts IPv6 localhost (0:0:0:0:0:0:0:1 or ::1) to IPv4 (127.0.0.1)
     */
    private String normalizeLocalhost(String ip) {
        if (ip == null) {
            return ip;
        }
        
        // Normalize IPv6 localhost variants to IPv4
        if (ip.equals("0:0:0:0:0:0:0:1") || ip.equals("::1") || ip.equals("[::1]")) {
            return "127.0.0.1";
        }
        
        // Remove brackets from IPv6 addresses if present
        if (ip.startsWith("[") && ip.endsWith("]")) {
            return ip.substring(1, ip.length() - 1);
        }
        
        return ip;
    }

    @Data
    public static class CreateInitialAdminRequest {
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        private String username;

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must be at least 8 characters")
        private String password;

        @Size(max = 100, message = "Full name must be less than 100 characters")
        private String fullName;
    }
}

