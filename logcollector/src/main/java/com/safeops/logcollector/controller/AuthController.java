package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.AuditLog;
import com.safeops.logcollector.model.RoleRequest;
import com.safeops.logcollector.model.TwoFactorResetRequest;
import com.safeops.logcollector.model.User;
import com.safeops.logcollector.model.VerificationCode;
import com.safeops.logcollector.respository.AuditLogRepository;
import com.safeops.logcollector.respository.RoleRequestRepository;
import com.safeops.logcollector.respository.TwoFactorResetRequestRepository;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.service.EmailService;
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
    private final RoleRequestRepository roleRequestRepository;
    private final TwoFactorResetRequestRepository twoFactorResetRequestRepository;
    private final PasswordEncoder passwordEncoder;
    private final VerificationService verificationService;
    private final UserMigrationService userMigrationService;
    private final UserService userService;
    private final AuditService auditService;
    private final EmailService emailService;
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
            description = "Creates a new user account with selected role (DEVELOPER, USER, or VIEWER). Email verification is required. 2FA is enabled by default."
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

            // Validate and parse role
            User.Role selectedRole = User.Role.USER; // Default to USER
            if (request.getRole() != null && !request.getRole().isEmpty()) {
                try {
                    selectedRole = User.Role.valueOf(request.getRole().toUpperCase());
                    // Only allow DEVELOPER, USER, or VIEWER (not ADMIN)
                    if (selectedRole == User.Role.ADMIN) {
                        return ResponseEntity.badRequest().body(Map.of(
                                "error", "Invalid role",
                                "message", "ADMIN role cannot be assigned during registration. Contact an administrator."
                        ));
                    }
                } catch (IllegalArgumentException e) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Invalid role",
                            "message", "Role must be one of: DEVELOPER, USER, VIEWER"
                    ));
                }
            }

            // Create user with selected role
            User user = User.builder()
                    .username(request.getUsername())
                    .email(request.getEmail())
                    .password(passwordEncoder.encode(request.getPassword()))
                    .fullName(request.getFullName())
                    .roles(List.of(selectedRole))
                    .enabled(true)
                    .emailVerified(false) // Must verify email
                    .twoFactorEnabled(true) // Default 2FA enabled - user can disable after accessing their space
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

                    final int MAX_2FA_CHANGES_PER_WINDOW = 3;
                    final int WINDOW_DAYS = 10;
                    
                    final int MAX_USERNAME_CHANGES_PER_WINDOW = 3;
                    final int USERNAME_WINDOW_DAYS = 60;
                    
                    // Check if user can reset 2FA directly
                    boolean canReset2FADirectly = true; // Default to true
                    try {
                        canReset2FADirectly = userService.canResetTwoFactorDirectly(user.getId());
                    } catch (Exception e) {
                        log.warn("Error checking canReset2FADirectly for user: {}, defaulting to true", user.getUsername(), e);
                        canReset2FADirectly = true; // Default to allowing reset if check fails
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
                            .twoFactorToggleCount(user.getTwoFactorToggleCount())
                            .twoFactorToggleWindowStart(user.getTwoFactorToggleWindowStart())
                            .twoFactorMaxChanges(MAX_2FA_CHANGES_PER_WINDOW)
                            .twoFactorWindowDays(WINDOW_DAYS)
                            .usernameChangeCount(user.getUsernameChangeCount())
                            .usernameChangeWindowStart(user.getUsernameChangeWindowStart())
                            .usernameMaxChanges(MAX_USERNAME_CHANGES_PER_WINDOW)
                            .usernameWindowDays(USERNAME_WINDOW_DAYS)
                            .canReset2FADirectly(canReset2FADirectly)
                            .twoFactorResetCount(user.getTwoFactorResetCount())
                            .twoFactorResetWindowStart(user.getTwoFactorResetWindowStart())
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
    // 👤 CHANGE USERNAME
    // ========================================

    @PutMapping("/me/username")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Change username",
            description = "Allows a user to change their username. Maximum 3 changes per 60 days. Requires email verification code."
    )
    public ResponseEntity<?> changeUsername(
            @Valid @RequestBody ChangeUsernameRequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check rate limiting (3 attempts per 60 days)
        final int MAX_USERNAME_CHANGES_PER_WINDOW = 3;
        final int WINDOW_DAYS = 60;

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = user.getUsernameChangeWindowStart();
        int currentCount = user.getUsernameChangeCount() != null ? user.getUsernameChangeCount() : 0;

        // Check if we're in a new window (60 days have passed)
        if (windowStart == null || windowStart.plusDays(WINDOW_DAYS).isBefore(now)) {
            // New window - reset count
            user.setUsernameChangeCount(0);
            user.setUsernameChangeWindowStart(now);
            windowStart = now;
            currentCount = 0;
        }

        // Check if rate limit is exceeded
        if (currentCount >= MAX_USERNAME_CHANGES_PER_WINDOW) {
            LocalDateTime nextAllowedAt = windowStart.plusDays(WINDOW_DAYS);
            long daysRemaining = java.time.temporal.ChronoUnit.DAYS.between(now, nextAllowedAt);
            
            return ResponseEntity.status(429).body(Map.of(
                    "error", "Username change rate limit exceeded",
                    "message", String.format(
                            "You have reached the maximum of %d username changes per %d days. " +
                            "You can change your username again in %d day(s).",
                            MAX_USERNAME_CHANGES_PER_WINDOW, WINDOW_DAYS, daysRemaining
                    ),
                    "rateLimited", true,
                    "maxChanges", MAX_USERNAME_CHANGES_PER_WINDOW,
                    "windowDays", WINDOW_DAYS,
                    "currentCount", currentCount,
                    "nextAllowedAt", nextAllowedAt.toString(),
                    "daysRemaining", daysRemaining
            ));
        }

        // Validate new username
        if (request.getNewUsername() == null || request.getNewUsername().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "New username is required",
                    "field", "newUsername"
            ));
        }

        String newUsername = request.getNewUsername().trim();

        // Check username length
        if (newUsername.length() < 3 || newUsername.length() > 30) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Username must be between 3 and 30 characters",
                    "field", "newUsername"
            ));
        }

        // Check if new username is the same as current
        if (newUsername.equalsIgnoreCase(user.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "New username must be different from current username",
                    "field", "newUsername"
            ));
        }

        // Check if username already exists
        if (userRepository.existsByUsername(newUsername)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Username already exists",
                    "field", "newUsername"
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
                        "message", "Verification code sent to your email. Please enter the code to confirm username change.",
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

        // Code is valid, proceed with username change
        try {
            userService.updateUsername(user.getId(), newUsername, user.getUsername(), httpRequest);
            
            // Return success with updated username
            return ResponseEntity.ok(Map.of(
                    "message", "Username changed successfully. Please log in again with your new username.",
                    "newUsername", newUsername,
                    "requiresReauth", true
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", e.getMessage(),
                    "field", "newUsername"
            ));
        }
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
            description = """
                    Allows a user to enable or disable their own 2FA.
                    
                    **Security Rules:**
                    - **Disabling 2FA**: No verification code required (allows immediate sign-in without code)
                    - **Enabling 2FA**: Requires email verification code for security
                    """
    )
    public ResponseEntity<?> toggleMy2FA(
            @Valid @RequestBody Toggle2FARequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // SECURITY: Allow disabling 2FA without verification code (so user can sign in directly)
        // But require verification code when ENABLING 2FA (for security)
        if (request.getEnabled() == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Enabled field is required",
                    "message", "Please specify whether to enable or disable 2FA"
            ));
        }

        // ========================================
        // 🔐 RATE LIMIT: LIMIT NUMBER OF 2FA CHANGES
        // ========================================
        // Business rule:
        // - A user can change 2FA state (enable/disable) at most 3 times within a 10-day window.
        // - After reaching the limit, they must wait until the window expires to change again.
        final int MAX_2FA_CHANGES_PER_WINDOW = 3;
        final int WINDOW_DAYS = 10;

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = user.getTwoFactorToggleWindowStart();
        Integer toggleCount = user.getTwoFactorToggleCount();

        // Initialize or reset window if expired
        if (windowStart == null || windowStart.isBefore(now.minusDays(WINDOW_DAYS))) {
            windowStart = now;
            toggleCount = 0;
            user.setTwoFactorToggleWindowStart(windowStart);
            user.setTwoFactorToggleCount(toggleCount);
        }

        // If user already reached the limit within the current window, block further changes
        if (toggleCount != null && toggleCount >= MAX_2FA_CHANGES_PER_WINDOW) {
            LocalDateTime nextAllowedAt = windowStart.plusDays(WINDOW_DAYS);
            return ResponseEntity.status(429).body(Map.of(
                    "error", "Too many 2FA changes",
                    "message", String.format(
                            "You have reached the maximum number of 2FA changes. You can change 2FA again after %s.",
                            nextAllowedAt
                    ),
                    "nextAllowedAt", nextAllowedAt,
                    "maxChanges", MAX_2FA_CHANGES_PER_WINDOW,
                    "windowDays", WINDOW_DAYS
            ));
        }

        // We'll increment the counter only when the state actually changes, after a successful toggle.

        // If DISABLING 2FA: No verification code required
        if (!request.getEnabled()) {
            log.info("User {} disabling 2FA without verification code (allowed for immediate sign-in)", user.getUsername());
            userService.toggleTwoFactor(user.getId(), false, user.getUsername(), httpRequest);
            
            // Refresh user to get updated 2FA status
            user = userRepository.findById(user.getId())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Increment toggle count in current window
            user.setTwoFactorToggleCount((toggleCount != null ? toggleCount : 0) + 1);
            user.setTwoFactorToggleWindowStart(windowStart);
            userRepository.save(user);

            return ResponseEntity.ok(Map.of(
                    "message", "2FA disabled successfully. You can now sign in without a verification code.",
                    "twoFactorEnabled", false
            ));
        }

        // If ENABLING 2FA: Require verification code for security
        // If verification code is not provided, send one
        if (request.getVerificationCode() == null || request.getVerificationCode().isEmpty()) {
            try {
                verificationService.generateAndSendCode(
                        user.getEmail(), 
                        VerificationCode.CodeType.ACCOUNT_CHANGE
                );
                return ResponseEntity.ok(Map.of(
                        "requiresVerification", true,
                        "message", "Verification code sent to your email. Please enter the code to enable 2FA.",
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

        // Code is valid, proceed with enabling 2FA
        userService.toggleTwoFactor(user.getId(), true, user.getUsername(), httpRequest);

        // Refresh user to get updated 2FA status
        user = userRepository.findById(user.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Increment toggle count in current window
        user.setTwoFactorToggleCount((toggleCount != null ? toggleCount : 0) + 1);
        user.setTwoFactorToggleWindowStart(windowStart);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "2FA enabled successfully",
                "twoFactorEnabled", true
        ));
    }

    // ========================================
    // 📋 ROLE REQUEST (USER ENDPOINT)
    // ========================================

    @PostMapping("/role-request")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Request a role change",
            description = "Allows a user to request a role change. The request will be reviewed by administrators."
    )
    public ResponseEntity<?> requestRoleChange(
            @Valid @RequestBody RequestRoleChangeRequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Validate requested role
        User.Role requestedRole;
        try {
            requestedRole = User.Role.valueOf(request.getRequestedRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid role",
                    "message", "Role must be one of: USER, DEVELOPER, VIEWER, ADMIN"
            ));
        }

        // Check if user already has this role
        if (user.getRoles() != null && user.getRoles().contains(requestedRole)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Already has role",
                    "message", "You already have the " + requestedRole.name() + " role."
            ));
        }

        // Check if there's already a pending request for this role
        User.Role currentRole = user.getRoles() != null && !user.getRoles().isEmpty() 
                ? user.getRoles().get(0) 
                : User.Role.USER;

        roleRequestRepository.findByUserIdAndRequestedRoleAndStatus(
                user.getId(), 
                requestedRole, 
                RoleRequest.Status.PENDING
        ).ifPresent(existingRequest -> {
            throw new RuntimeException("You already have a pending request for " + requestedRole.name() + " role.");
        });

        // Create role request
        RoleRequest roleRequest = RoleRequest.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .currentRole(currentRole)
                .requestedRole(requestedRole)
                .status(RoleRequest.Status.PENDING)
                .reason(request.getReason())
                .managerEmail(request.getManagerEmail())
                .requestedAt(LocalDateTime.now())
                .build();

        roleRequestRepository.save(roleRequest);

        // Log audit
        auditService.logAction(
                user.getUsername(),
                AuditLog.ActionType.ROLE_UPDATED,
                String.format("Role change requested: %s -> %s", currentRole, requestedRole),
                user.getId(),
                user.getUsername(),
                Map.of(
                        "currentRole", currentRole.name(),
                        "requestedRole", requestedRole.name(),
                        "reason", request.getReason()
                ),
                httpRequest
        );

        log.info("Role request created: {} -> {} for user {}", 
                currentRole, requestedRole, user.getUsername());

        return ResponseEntity.ok(Map.of(
                "message", "Role change request submitted successfully",
                "requestId", roleRequest.getId(),
                "currentRole", currentRole.name(),
                "requestedRole", requestedRole.name(),
                "status", "PENDING",
                "note", "Your request will be reviewed by administrators."
        ));
    }

    @GetMapping("/role-requests/my")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Get my role requests",
            description = "Returns all role change requests made by the current user."
    )
    public ResponseEntity<?> getMyRoleRequests(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<RoleRequest> requests = roleRequestRepository.findByUserIdOrderByRequestedAtDesc(user.getId());

        List<Map<String, Object>> summaries = requests.stream()
                .map(request -> {
                    Map<String, Object> summary = new HashMap<>();
                    summary.put("id", request.getId());
                    summary.put("currentRole", request.getCurrentRole());
                    summary.put("requestedRole", request.getRequestedRole());
                    summary.put("status", request.getStatus());
                    summary.put("reason", request.getReason());
                    summary.put("adminNotes", request.getAdminNotes());
                    summary.put("requestedAt", request.getRequestedAt());
                    summary.put("reviewedAt", request.getReviewedAt());
                    return summary;
                })
                .collect(java.util.stream.Collectors.toList());

        return ResponseEntity.ok(Map.of(
                "requests", summaries,
                "total", summaries.size()
        ));
    }

    // ========================================
    // 🔐 2FA RESET REQUEST
    // ========================================

    @PostMapping("/2fa-reset-request")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Request 2FA reset",
            description = "Allows a user to request a 2FA reset. After 3 direct reset attempts, users must request admin approval."
    )
    public ResponseEntity<?> request2FAReset(
            @Valid @RequestBody Request2FAResetRequest request,
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if there's already a pending request
        TwoFactorResetRequest existingRequest = twoFactorResetRequestRepository
                .findByUserIdAndStatus(user.getId(), TwoFactorResetRequest.Status.PENDING)
                .orElse(null);

        if (existingRequest != null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Request already pending",
                    "message", "You already have a pending 2FA reset request. Please wait for admin approval.",
                    "requestId", existingRequest.getId()
            ));
        }

        // Extract IP address and user agent
        String ipAddress = extractIpAddress(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        if (userAgent == null || userAgent.isEmpty()) {
            userAgent = "Unknown";
        }

        // Create new request
        TwoFactorResetRequest resetRequest = TwoFactorResetRequest.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .status(TwoFactorResetRequest.Status.PENDING)
                .reason(request.getReason())
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .requestedAt(LocalDateTime.now())
                .build();

        resetRequest = twoFactorResetRequestRepository.save(resetRequest);

        // Find first admin and send email notification
        User firstAdmin = userService.findFirstAdmin();
        if (firstAdmin != null) {
            try {
                send2FAResetRequestEmail(firstAdmin, user, resetRequest, ipAddress, userAgent);
            } catch (Exception e) {
                log.error("Failed to send 2FA reset request email to admin: {}", firstAdmin.getEmail(), e);
                // Continue even if email fails
            }
        } else {
            log.warn("No first admin found to send 2FA reset request notification for user: {}", user.getUsername());
        }

        // Log audit
        auditService.logAction(
                user.getUsername(),
                AuditLog.ActionType.TWO_FACTOR_RESET_REQUESTED,
                String.format("2FA reset requested by user: %s", user.getUsername()),
                user.getId(),
                user.getUsername(),
                Map.of("requestId", resetRequest.getId(), "reason", request.getReason()),
                httpRequest
        );

        return ResponseEntity.ok(Map.of(
                "message", "2FA reset request submitted successfully. The first admin will review your request.",
                "requestId", resetRequest.getId(),
                "status", "PENDING"
        ));
    }

    /**
     * Send email to first admin about 2FA reset request
     */
    private void send2FAResetRequestEmail(User admin, User requestingUser, TwoFactorResetRequest request, String ipAddress, String userAgent) {
        String subject = "2FA Reset Request - Action Required";
        String htmlBody = build2FAResetRequestEmailBody(admin, requestingUser, request, ipAddress, userAgent);
        emailService.sendHtmlEmail(admin.getEmail(), subject, htmlBody);
        log.info("2FA reset request email sent to first admin: {} for user: {}", admin.getEmail(), requestingUser.getUsername());
    }

    /**
     * Build HTML email body for 2FA reset request notification
     */
    private String build2FAResetRequestEmailBody(User admin, User requestingUser, TwoFactorResetRequest request, String ipAddress, String userAgent) {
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
                    .button { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                    .info-box { background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>2FA Reset Request</h1>
                    </div>
                    <div class="content">
                        <p>Hello %s,</p>
                        <p>A user has requested a 2FA reset. Please review this request in the admin panel.</p>
                        <div class="info-box">
                            <strong>User Details:</strong><br>
                            Username: %s<br>
                            Email: %s<br>
                            Request ID: %s<br>
                            Requested At: %s<br>
                            IP Address: %s<br>
                            User Agent: %s
                        </div>
                        <div class="info-box">
                            <strong>Reason:</strong><br>
                            %s
                        </div>
                        <p>Please review this request in the admin panel and approve or deny it.</p>
                        <p>Thank you,<br>SafeOps LogMiner System</p>
                    </div>
                </div>
            </body>
            </html>
            """,
            admin.getFullName() != null ? admin.getFullName() : admin.getUsername(),
            requestingUser.getUsername(),
            requestingUser.getEmail(),
            request.getId(),
            request.getRequestedAt(),
            ipAddress != null ? ipAddress : "Unknown",
            userAgent != null ? userAgent : "Unknown",
            request.getReason() != null ? request.getReason() : "No reason provided"
        );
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

        @Schema(description = "Role (DEVELOPER, USER, or VIEWER). Defaults to USER if not provided.", example = "DEVELOPER")
        private String role;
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
        // 2FA toggle rate limiting info (for UI hints)
        private Integer twoFactorToggleCount;
        private LocalDateTime twoFactorToggleWindowStart;
        private Integer twoFactorMaxChanges;
        private Integer twoFactorWindowDays;
        // Username change rate limiting info (for UI hints)
        private Integer usernameChangeCount;
        private LocalDateTime usernameChangeWindowStart;
        private Integer usernameMaxChanges;
        private Integer usernameWindowDays;
        // 2FA Reset Request rate limiting info (for UI hints)
        private Boolean canReset2FADirectly;
        private Integer twoFactorResetCount;
        private LocalDateTime twoFactorResetWindowStart;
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
    @Schema(description = "Change username request")
    public static class ChangeUsernameRequest {
        @NotBlank(message = "New username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        @Schema(description = "New username", example = "newusername")
        private String newUsername;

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

    @Data
    @Schema(description = "Request role change")
    public static class RequestRoleChangeRequest {
        @NotBlank(message = "Requested role is required")
        @Schema(description = "Requested role", example = "DEVELOPER")
        private String requestedRole;

        @NotBlank(message = "Reason is required")
        @Schema(description = "Reason for role change request", example = "Need webhook access for CI/CD setup")
        private String reason;

        @Schema(description = "Manager email (optional, for notification)", example = "manager@company.com")
        private String managerEmail;
    }

    @Data
    @Schema(description = "Request 2FA reset")
    public static class Request2FAResetRequest {
        @NotBlank(message = "Reason is required")
        @Size(min = 10, max = 500, message = "Reason must be between 10 and 500 characters")
        @Schema(description = "Reason for requesting 2FA reset", example = "I lost access to my authenticator app and need to reset 2FA")
        private String reason;
    }

    /**
     * Extract IP address from request
     * Handles X-Forwarded-For, X-Real-IP, and direct remote address
     * Normalizes IPv6 localhost to IPv4 for better readability
     */
    private String extractIpAddress(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = null;

        // Priority 1: X-Client-IP (highest priority - sent by client/frontend with public IP)
        // This is used when the client detects its own public IP and sends it
        String clientIp = request.getHeader("X-Client-IP");
        if (clientIp != null && !clientIp.isEmpty() && !"unknown".equalsIgnoreCase(clientIp)) {
            ip = clientIp.trim();
            log.debug("Extracted IP from X-Client-IP header: {}", ip);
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
                log.debug("Extracted IP from X-Forwarded-For header: {}", ip);
            }
        }

        // Priority 3: X-Real-IP
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isEmpty() && !"unknown".equalsIgnoreCase(realIp)) {
                ip = realIp.trim();
                log.debug("Extracted IP from X-Real-IP header: {}", ip);
            }
        }

        // Priority 4: Fall back to remote address
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
            log.debug("Extracted IP from remote address: {}", ip);
        }

        // Normalize IPv6 localhost to IPv4 for better readability
        if (ip != null) {
            ip = normalizeLocalhost(ip);
        }

        log.info("Final extracted IP address: {}", ip);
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
}
