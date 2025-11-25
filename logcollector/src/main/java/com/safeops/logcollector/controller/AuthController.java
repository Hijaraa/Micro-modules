package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.model.VerificationCode;
import com.safeops.logcollector.respository.AuditLogRepository;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.security.JwtUtil;
import com.safeops.logcollector.service.AuditService;
import com.safeops.logcollector.service.UserMigrationService;
import com.safeops.logcollector.service.UserService;
import com.safeops.logcollector.service.VerificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Authentication and User Management Controller
 */
@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "API for user authentication and account management")
public class AuthController {

    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final VerificationService verificationService;
    private final UserMigrationService userMigrationService;
    private final UserService userService;
    private final AuditService auditService;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtUtil jwtUtil;

    @Value("${app.security.email-verification-required:true}")
    private Boolean emailVerificationRequired;

    @Value("${app.security.two-factor-required:true}")
    private Boolean twoFactorRequired;

    // ========================================
    // 📝 REGISTER
    // ========================================

    @PostMapping("/register")
    @Operation(
            summary = "Register a new user",
            description = "Creates a new user account with USER role. Email verification is required."
    )
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        try {
            // Check if username exists
            if (userRepository.existsByUsername(request.getUsername())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Username already exists",
                        "field", "username"
                ));
            }

            // Check if email exists
            if (userRepository.existsByEmail(request.getEmail())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Email already exists",
                        "field", "email"
                ));
            }

            // Create user with USER role (default)
            User user = User.builder()
                    .username(request.getUsername())
                    .email(request.getEmail())
                    .password(passwordEncoder.encode(request.getPassword()))
                    .fullName(request.getFullName())
                    .roles(List.of(User.Role.USER)) // Always USER role for new registrations
                    .enabled(true)
                    .emailVerified(false) // Must verify email
                    .twoFactorEnabled(twoFactorRequired)
                    .accountNonExpired(true)
                    .accountNonLocked(true)
                    .credentialsNonExpired(true)
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();

            userRepository.save(user);

            // Send verification code
            try {
                verificationService.generateAndSendCode(user.getEmail(), VerificationCode.CodeType.REGISTRATION);
                log.info("Verification code sent to: {}", user.getEmail());
            } catch (Exception e) {
                log.error("Failed to send verification code: {}", e.getMessage(), e);
                return ResponseEntity.status(500).body(Map.of(
                        "error", "Failed to send verification code",
                        "message", "Account created but verification email could not be sent. Please contact support."
                ));
            }

            log.info("User registered: {} (email: {})", user.getUsername(), user.getEmail());

            return ResponseEntity.ok(Map.of(
                    "message", "Registration successful. Please check your email for verification code.",
                    "username", user.getUsername(),
                    "email", user.getEmail(),
                    "emailVerified", false,
                    "requiresVerification", true
            ));

        } catch (Exception e) {
            log.error("Registration error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Registration failed",
                    "message", e.getMessage()
            ));
        }
    }

    // ========================================
    // 🔐 LOGIN
    // ========================================

    @PostMapping("/login")
    @Operation(
            summary = "User login",
            description = "Authenticates user and returns JWT token. Requires email verification and 2FA if enabled."
    )
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        try {
            User user = userRepository.findByUsername(request.getUsername())
                    .orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).body(Map.of(
                        "error", "Invalid credentials",
                        "message", "Username or password is incorrect."
                ));
            }

            // Check if account is enabled
            if (!user.getEnabled()) {
                return ResponseEntity.status(403).body(Map.of(
                        "error", "Account disabled",
                        "message", "Your account has been disabled. Please contact an administrator."
                ));
            }

            // Verify password
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                // Log audit for failed login
                auditService.logAction(
                        user.getUsername(),
                        AuditLog.ActionType.LOGIN_FAILED,
                        String.format("Failed login attempt for user: %s", user.getUsername()),
                        user.getId(),
                        user.getUsername(),
                        Map.of("reason", "Invalid password"),
                        null
                );
                return ResponseEntity.status(401).body(Map.of(
                        "error", "Invalid credentials",
                        "message", "Username or password is incorrect."
                ));
            }

            // Check email verification
            if (emailVerificationRequired && !user.getEmailVerified()) {
                return ResponseEntity.status(403).body(Map.of(
                        "error", "Email verification required",
                        "message", "Please verify your email address before logging in.",
                        "requiresVerification", true,
                        "email", user.getEmail(),
                        "isOldAccount", false,
                        "endpoints", Map.of(
                                "verify", "/api/auth/verify-email",
                                "resend", "/api/auth/resend-verification"
                        )
                ));
            }

            // Check 2FA - only require if explicitly enabled (not null and true)
            boolean twoFactorEnabled = user.getTwoFactorEnabled() != null && user.getTwoFactorEnabled();
            log.debug("2FA check for user {}: enabled={}, twoFactorEnabled={}", 
                    user.getUsername(), user.getTwoFactorEnabled(), twoFactorEnabled);
            
            if (twoFactorEnabled && request.getVerificationCode() == null) {
                // Send 2FA code - only when 2FA is enabled
                try {
                    verificationService.generateAndSendCode(user.getEmail(), VerificationCode.CodeType.LOGIN);
                    log.info("2FA code sent to: {} (2FA is enabled)", user.getEmail());
                } catch (RuntimeException e) {
                    // Rate limiting
                    return ResponseEntity.ok(Map.of(
                            "requiresTwoFactor", true,
                            "email", user.getEmail(),
                            "rateLimited", true,
                            "message", e.getMessage()
                    ));
                } catch (Exception e) {
                    log.error("Failed to send 2FA code: {}", e.getMessage(), e);
                    return ResponseEntity.status(500).body(Map.of(
                            "error", "Failed to send verification code",
                            "message", "Could not send 2FA code. Please try again later."
                    ));
                }

                return ResponseEntity.ok(Map.of(
                        "requiresTwoFactor", true,
                        "email", user.getEmail(),
                        "message", "Please enter the verification code sent to your email.",
                        "endpoints", Map.of(
                                "verify", "/api/auth/login",
                                "resend", "/api/auth/resend-verification"
                        )
                ));
            }

            // Validate 2FA code if provided (only when 2FA is enabled)
            if (twoFactorEnabled && request.getVerificationCode() != null) {
                boolean isValid = verificationService.verifyCode(
                        user.getEmail(),
                        request.getVerificationCode(),
                        VerificationCode.CodeType.LOGIN
                );

                if (!isValid) {
                    log.warn("Invalid 2FA code for user: {}", user.getUsername());
                    return ResponseEntity.status(401).body(Map.of(
                            "error", "Invalid verification code",
                            "message", "The verification code is incorrect or has expired. Please try again.",
                            "field", "verificationCode"
                    ));
                }
                log.info("2FA code validated for user: {}", user.getUsername());
            } else if (!twoFactorEnabled && request.getVerificationCode() != null) {
                // User provided a code but 2FA is disabled - ignore it and proceed
                log.debug("Verification code provided but 2FA is disabled for user: {}, proceeding without code", user.getUsername());
            }

            // Load user details
            UserDetails userDetails = userDetailsService.loadUserByUsername(request.getUsername());

            // Generate JWT token (includes roles)
            String token = jwtUtil.generateToken(userDetails);

            // Update last login
            user.setLastLoginAt(LocalDateTime.now());
            userRepository.save(user);

            // Extract IP address
            String ipAddress = extractIpAddress(httpRequest);

            // Log audit with IP address
            Map<String, Object> auditDetails = new HashMap<>();
            auditDetails.put("roles", user.getRoles());
            auditDetails.put("ipAddress", ipAddress);
            
            auditService.logAction(
                    user.getUsername(),
                    AuditLog.ActionType.LOGIN_SUCCESS,
                    String.format("User logged in successfully: %s from IP: %s", user.getUsername(), ipAddress),
                    user.getId(),
                    user.getUsername(),
                    auditDetails,
                    httpRequest
            );

            log.info("User logged in successfully: {} (roles: {})", user.getUsername(), user.getRoles());

            return ResponseEntity.ok(LoginResponse.builder()
                    .token(token)
                    .username(userDetails.getUsername())
                    .authorities(userDetails.getAuthorities())
                    .build());

        } catch (org.springframework.security.core.AuthenticationException e) {
            log.error("Authentication exception for user: {} - {}",
                    request.getUsername(), e.getMessage());
            return ResponseEntity.status(401).body(Map.of(
                    "error", "Authentication failed",
                    "message", "Invalid credentials."
            ));
        } catch (Exception e) {
            log.error("Login error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Login failed",
                    "message", "An error occurred during login. Please try again."
            ));
        }
    }

    // ========================================
    // ✅ VERIFY EMAIL
    // ========================================

    @PostMapping("/verify-email")
    @Operation(
            summary = "Verify email address",
            description = "Verifies email address using the code sent to the user."
    )
    public ResponseEntity<?> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        try {
            User user = userRepository.findByEmail(request.getEmail())
                    .orElse(null);

            if (user == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "User not found",
                        "message", "No account found with this email address."
                ));
            }

            if (user.getEmailVerified()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Email already verified",
                        "message", "This email is already verified."
                ));
            }

            boolean isValid = verificationService.verifyCode(
                    request.getEmail(),
                    request.getCode(),
                    VerificationCode.CodeType.REGISTRATION
            );

            if (!isValid) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid verification code",
                        "message", "The verification code is incorrect or has expired."
                ));
            }

            user.setEmailVerified(true);
            user.setEmailVerifiedAt(LocalDateTime.now());
            user.setUpdatedAt(LocalDateTime.now());
            userRepository.save(user);

            log.info("Email verified for user: {}", user.getUsername());

            return ResponseEntity.ok(Map.of(
                    "message", "Email verified successfully",
                    "username", user.getUsername(),
                    "emailVerified", true
            ));

        } catch (Exception e) {
            log.error("Email verification error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Verification failed",
                    "message", "An error occurred during verification."
            ));
        }
    }

    // ========================================
    // 📧 RESEND VERIFICATION CODE
    // ========================================

    @PostMapping("/resend-verification")
    @Operation(
            summary = "Resend verification code",
            description = "Resends the email verification code to the user."
    )
    public ResponseEntity<?> resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        try {
            User user = userRepository.findByEmail(request.getEmail())
                    .orElse(null);

            if (user == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "User not found",
                        "message", "No account found with this email address."
                ));
            }

            if (user.getEmailVerified()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Email already verified",
                        "message", "This email is already verified."
                ));
            }

            try {
                verificationService.generateAndSendCode(user.getEmail(), VerificationCode.CodeType.REGISTRATION);
                log.info("Verification code resent to: {}", user.getEmail());

                return ResponseEntity.ok(Map.of(
                        "message", "Verification code sent successfully",
                        "email", user.getEmail()
                ));
            } catch (RuntimeException e) {
                // Rate limiting
                return ResponseEntity.ok(Map.of(
                        "error", "Rate limited",
                        "message", e.getMessage(),
                        "rateLimited", true
                ));
            }

        } catch (Exception e) {
            log.error("Resend verification error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Failed to resend verification code",
                    "message", "An error occurred. Please try again later."
            ));
        }
    }

    // ========================================
    // 👤 GET CURRENT USER
    // ========================================

    @GetMapping("/me")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Get current user profile",
            description = "Returns the profile of the currently authenticated user."
    )
    public ResponseEntity<?> getCurrentUser(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return userRepository.findByUsername(userDetails.getUsername())
                .map(user -> {
                    // Get last login IP from audit logs
                    String lastLoginIp = "unknown";
                    List<AuditLog> loginLogs = auditLogRepository.findByTargetUserIdOrderByTimestampDesc(user.getId())
                            .stream()
                            .filter(log -> log.getActionType() == AuditLog.ActionType.LOGIN_SUCCESS)
                            .limit(1)
                            .collect(java.util.stream.Collectors.toList());
                    
                    if (!loginLogs.isEmpty() && loginLogs.get(0).getIpAddress() != null) {
                        lastLoginIp = loginLogs.get(0).getIpAddress();
                    }
                    
                    return ResponseEntity.ok(UserProfile.builder()
                            .username(user.getUsername())
                            .email(user.getEmail())
                            .fullName(user.getFullName())
                            .roles(user.getRoles())
                            .enabled(user.getEnabled())
                            .emailVerified(user.getEmailVerified())
                            .emailVerifiedAt(user.getEmailVerifiedAt())
                            .createdAt(user.getCreatedAt())
                            .lastLoginAt(user.getLastLoginAt())
                            .lastLoginIp(lastLoginIp)
                            .twoFactorEnabled(user.getTwoFactorEnabled())
                            .build());
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ========================================
    // 👤 UPDATE PROFILE
    // ========================================

    @PutMapping("/me/profile")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Update user profile",
            description = "Allows a user to update their full name. Requires email verification code."
    )
    public ResponseEntity<?> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // If verification code is not provided, send one
        if (request.getVerificationCode() == null || request.getVerificationCode().isEmpty()) {
            try {
                verificationService.generateAndSendCode(
                        user.getEmail(), 
                        VerificationCode.CodeType.ACCOUNT_CHANGE
                );
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "message", "Verification code sent to your email. Please enter the code to confirm profile update.",
                        "email", user.getEmail()
                ));
            } catch (RuntimeException e) {
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "rateLimited", true,
                        "message", e.getMessage()
                ));
            } catch (Exception e) {
                log.error("Failed to send verification code: {}", e.getMessage(), e);
                return ResponseEntity.status(500).body(Map.of(
                        "error", "Failed to send verification code",
                        "message", "Could not send verification code. Please try again later."
                ));
            }
        }

        // Verify the code
        boolean isValid = verificationService.verifyCode(
                user.getEmail(),
                request.getVerificationCode(),
                VerificationCode.CodeType.ACCOUNT_CHANGE
        );

        if (!isValid) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid verification code",
                    "message", "The verification code is incorrect or has expired. Please try again.",
                    "field", "verificationCode"
            ));
        }

        // Code is valid, proceed with profile update
        userService.updateFullName(user.getId(), request.getFullName(), user.getUsername());

        return ResponseEntity.ok(Map.of(
                "message", "Profile updated successfully",
                "fullName", request.getFullName()
        ));
    }

    // ========================================
    // 🔐 CHANGE PASSWORD
    // ========================================

    @PutMapping("/me/password")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Change password",
            description = "Allows a user to change their own password. Requires email verification code."
    )
    public ResponseEntity<?> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Verify current password
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid current password",
                    "field", "currentPassword"
            ));
        }

        // Check that new password is different
        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "New password must be different from current password",
                    "field", "newPassword"
            ));
        }

        // If verification code is not provided, send one
        if (request.getVerificationCode() == null || request.getVerificationCode().isEmpty()) {
            try {
                verificationService.generateAndSendCode(
                        user.getEmail(), 
                        VerificationCode.CodeType.ACCOUNT_CHANGE
                );
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "message", "Verification code sent to your email. Please enter the code to confirm password change.",
                        "email", user.getEmail()
                ));
            } catch (RuntimeException e) {
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "rateLimited", true,
                        "message", e.getMessage()
                ));
            } catch (Exception e) {
                log.error("Failed to send verification code: {}", e.getMessage(), e);
                return ResponseEntity.status(500).body(Map.of(
                        "error", "Failed to send verification code",
                        "message", "Could not send verification code. Please try again later."
                ));
            }
        }

        // Verify the code
        boolean isValid = verificationService.verifyCode(
                user.getEmail(),
                request.getVerificationCode(),
                VerificationCode.CodeType.ACCOUNT_CHANGE
        );

        if (!isValid) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid verification code",
                    "message", "The verification code is incorrect or has expired. Please try again.",
                    "field", "verificationCode"
            ));
        }

        // Code is valid, proceed with password change
        userService.updatePassword(user.getId(), request.getNewPassword(), user.getUsername(), httpRequest);

        return ResponseEntity.ok(Map.of(
                "message", "Password changed successfully"
        ));
    }

    // ========================================
    // 🔒 TOGGLE 2FA
    // ========================================

    @PutMapping("/me/2fa")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Toggle 2FA",
            description = "Allows a user to enable or disable their own 2FA. Requires email verification code."
    )
    public ResponseEntity<?> toggleMy2FA(
            @Valid @RequestBody Toggle2FARequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // If verification code is not provided, send one
        if (request.getVerificationCode() == null || request.getVerificationCode().isEmpty()) {
            try {
                verificationService.generateAndSendCode(
                        user.getEmail(), 
                        VerificationCode.CodeType.ACCOUNT_CHANGE
                );
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "message", "Verification code sent to your email. Please enter the code to confirm this change.",
                        "email", user.getEmail()
                ));
            } catch (RuntimeException e) {
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "rateLimited", true,
                        "message", e.getMessage()
                ));
            } catch (Exception e) {
                log.error("Failed to send verification code: {}", e.getMessage(), e);
                return ResponseEntity.status(500).body(Map.of(
                        "error", "Failed to send verification code",
                        "message", "Could not send verification code. Please try again later."
                ));
            }
        }

        // Verify the code
        boolean isValid = verificationService.verifyCode(
                user.getEmail(),
                request.getVerificationCode(),
                VerificationCode.CodeType.ACCOUNT_CHANGE
        );

        if (!isValid) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid verification code",
                    "message", "The verification code is incorrect or has expired. Please try again.",
                    "field", "verificationCode"
            ));
        }

        // Code is valid, proceed with 2FA toggle
        userService.toggleTwoFactor(user.getId(), request.getEnabled(), user.getUsername(), httpRequest);

        // Refresh user to get updated 2FA status
        user = userRepository.findById(user.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return ResponseEntity.ok(Map.of(
                "message", "2FA " + (request.getEnabled() ? "enabled" : "disabled") + " successfully",
                "twoFactorEnabled", user.getTwoFactorEnabled()
        ));
    }

    // ========================================
    // 📋 GET LOGIN HISTORY
    // ========================================

    @GetMapping("/me/login-history")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Get login history",
            description = "Returns the login history for the current user."
    )
    public ResponseEntity<?> getLoginHistory(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false, defaultValue = "50") int limit
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<AuditLog> loginLogs = auditLogRepository.findByTargetUserIdOrderByTimestampDesc(user.getId())
                .stream()
                .filter(log -> log.getActionType() == AuditLog.ActionType.LOGIN_SUCCESS ||
                              log.getActionType() == AuditLog.ActionType.LOGIN_FAILED)
                .limit(limit)
                .collect(java.util.stream.Collectors.toList());

        List<Map<String, Object>> history = loginLogs.stream()
                .map(log -> {
                    Map<String, Object> logMap = new HashMap<>();
                    logMap.put("timestamp", log.getTimestamp());
                    logMap.put("actionType", log.getActionType().name());
                    logMap.put("description", log.getDescription());
                    logMap.put("ipAddress", log.getIpAddress() != null ? log.getIpAddress() : "unknown");
                    return logMap;
                })
                .collect(java.util.stream.Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("loginHistory", history);
        response.put("total", history.size());
        
        return ResponseEntity.ok(response);
    }

    // ========================================
    // 🔄 REQUEST VERIFICATION FOR EXISTING ACCOUNT
    // ========================================

    @PostMapping("/request-verification")
    @Operation(
            summary = "Request email verification for existing account",
            description = """
                    Permet aux anciens comptes de demander un code de vérification.
                    
                    📌 **Utilisation:**
                    - Pour les anciens comptes créés avant l'implémentation de la vérification d'email
                    - Permet de vérifier l'email d'un compte existant
                    """
    )
    public ResponseEntity<?> requestVerificationForExistingAccount(
            @Valid @RequestBody RequestVerificationRequest request
    ) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "User not found",
                    "message", "No account found with this email address."
            ));
        }

        if (user.getEmailVerified()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Email already verified",
                    "message", "This email is already verified. You can log in normally."
            ));
        }

        try {
            boolean sent = userMigrationService.sendVerificationToExistingUser(request.getEmail());
            
            if (sent) {
                log.info("Verification code requested and sent to existing account: {} (username: {})", 
                        request.getEmail(), user.getUsername());
                
                return ResponseEntity.ok(Map.of(
                        "message", "Verification code sent to your email. Please check your inbox.",
                        "email", request.getEmail(),
                        "nextStep", "Use the code with /api/auth/verify-email endpoint"
                ));
            } else {
                return ResponseEntity.status(500).body(Map.of(
                        "error", "Failed to send verification code",
                        "message", "Could not send verification code. Please try again later."
                ));
            }
        } catch (Exception e) {
            log.error("Error sending verification code to existing account: {}", request.getEmail(), e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Internal server error",
                    "message", "An error occurred while sending the verification code."
            ));
        }
    }

    // ========================================
    // 📊 DTOs
    // ========================================

    @Data
    @Schema(description = "Registration request")
    public static class RegisterRequest {
        @NotBlank(message = "Username is required")
        @Schema(description = "Username", example = "johndoe")
        private String username;

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Schema(description = "Email address", example = "john@example.com")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters")
        @Schema(description = "Password", example = "password123")
        private String password;

        @Schema(description = "Full name", example = "John Doe")
        private String fullName;
    }

    @Data
    @Schema(description = "Login request")
    public static class LoginRequest {
        @NotBlank(message = "Username is required")
        @Schema(description = "Username", example = "johndoe")
        private String username;

        @NotBlank(message = "Password is required")
        @Schema(description = "Password", example = "password123")
        private String password;

        @Schema(description = "Verification code for 2FA", example = "123456")
        private String verificationCode;
    }

    @Data
    @lombok.Builder
    @Schema(description = "Login response")
    public static class LoginResponse {
        @Schema(description = "JWT token")
        private String token;

        @Schema(description = "Username")
        private String username;

        @Schema(description = "User authorities/roles")
        private java.util.Collection<? extends org.springframework.security.core.GrantedAuthority> authorities;
    }

    @Data
    @Schema(description = "Email verification request")
    public static class VerifyEmailRequest {
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Schema(description = "Email address", example = "john@example.com")
        private String email;

        @NotBlank(message = "Verification code is required")
        @Schema(description = "6-digit verification code", example = "123456")
        private String code;
    }

    @Data
    @Schema(description = "Resend verification request")
    public static class ResendVerificationRequest {
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Schema(description = "Email address", example = "john@example.com")
        private String email;
    }

    @Data
    @lombok.Builder
    @Schema(description = "User profile")
    public static class UserProfile {
        private String username;
        private String email;
        private String fullName;
        private List<User.Role> roles;
        private Boolean enabled;
        private Boolean emailVerified;
        private LocalDateTime emailVerifiedAt;
        private LocalDateTime createdAt;
        private LocalDateTime lastLoginAt;
        private String lastLoginIp;
        private Boolean twoFactorEnabled;
    }

    @Data
    @Schema(description = "Request verification for existing account")
    public static class RequestVerificationRequest {
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Schema(description = "Adresse email du compte existant", example = "salah@safeops.com")
        private String email;
    }

    @Data
    @Schema(description = "Update profile request")
    public static class UpdateProfileRequest {
        @NotBlank(message = "Full name is required")
        @Schema(description = "Nom complet", example = "John Doe")
        private String fullName;

        @Schema(description = "6-digit verification code", example = "123456")
        private String verificationCode;
    }

    @Data
    @Schema(description = "Change password request")
    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        @Schema(description = "Mot de passe actuel", example = "oldPassword123")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 6, message = "New password must be at least 6 characters")
        @Schema(description = "Nouveau mot de passe", example = "newPassword123")
        private String newPassword;

        @Schema(description = "6-digit verification code", example = "123456")
        private String verificationCode;
    }

    @Data
    @Schema(description = "Toggle 2FA request")
    public static class Toggle2FARequest {
        @NotNull(message = "Enabled field is required")
        @Schema(description = "Activer ou désactiver 2FA", example = "true")
        private Boolean enabled;

        @Schema(description = "6-digit verification code", example = "123456")
        private String verificationCode;
    }

    /**
     * Extract IP address from request
     */
    private String extractIpAddress(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        return ip != null ? ip : "unknown";
    }
}
