package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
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

    /**
     * Check if system needs setup (no admin exists)
     */
    @GetMapping("/check")
    @Operation(
            summary = "Check if system needs initial setup",
            description = "Returns true if no admin user exists, indicating setup is needed."
    )
    public ResponseEntity<Map<String, Object>> checkSetup() {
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
            @Valid @RequestBody CreateInitialAdminRequest request
    ) {
        // Check if any admin already exists
        long adminCount = userRepository.findAll().stream()
                .filter(user -> user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN))
                .count();

        if (adminCount > 0) {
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
        User admin = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(List.of(User.Role.ADMIN))
                .enabled(true)
                .emailVerified(false) // Admin must verify email
                .twoFactorEnabled(true)
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        userRepository.save(admin);

        log.info("Initial admin account created: {}", admin.getUsername());

        return ResponseEntity.ok(Map.of(
                "message", "Initial admin account created successfully",
                "username", admin.getUsername(),
                "email", admin.getEmail(),
                "nextStep", "Please verify your email and then log in."
        ));
    }

    @Data
    public static class CreateInitialAdminRequest {
        @NotBlank(message = "Username is required")
        private String username;

        @NotBlank(message = "Email is required")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        private String fullName;
    }
}

