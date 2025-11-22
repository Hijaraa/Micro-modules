package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.security.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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

@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "API d'authentification et gestion des utilisateurs")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // ========================================
    // 📝 REGISTER
    // ========================================

    @PostMapping("/register")
    @Operation(
            summary = "Créer un nouveau compte utilisateur",
            description = """
                    Crée un nouveau compte avec le rôle USER par défaut.
                    
                    ⚠️ Le username et l'email doivent être uniques.
                    """
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "Compte créé avec succès",
                    content = @Content(
                            mediaType = "application/json",
                            schema = @Schema(implementation = RegisterResponse.class)
                    )
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Username ou email déjà utilisé",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(value = "{\"error\": \"Username already exists\"}")
                    )
            )
    })
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        // Vérifier si l'utilisateur existe
        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already exists"));
        }

        // Créer l'utilisateur
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(List.of(User.Role.USER))
                .enabled(true)
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        userRepository.save(user);

        log.info("User registered: {}", user.getUsername());

        return ResponseEntity.ok(RegisterResponse.builder()
                .message("User registered successfully")
                .username(user.getUsername())
                .email(user.getEmail())
                .roles(user.getRoles())
                .build());
    }

    // ========================================
    // 🔐 LOGIN
    // ========================================

    @PostMapping("/login")
    @Operation(
            summary = "Se connecter et obtenir un token JWT",
            description = """
                    Authentifie un utilisateur et retourne un token JWT valide 24h.
                    
                    📌 **Utilisation du token:**
                    1. Copier le token de la réponse
                    2. Cliquer sur 🔓 Authorize en haut
                    3. Coller le token (sans "Bearer")
                    """
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "Connexion réussie",
                    content = @Content(
                            mediaType = "application/json",
                            schema = @Schema(implementation = LoginResponse.class),
                            examples = @ExampleObject(value = """
                                    {
                                      "token": "eyJhbGciOiJIUzUxMiJ9...",
                                      "username": "test",
                                      "authorities": [{"authority": "ROLE_USER"}]
                                    }
                                    """)
                    )
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Identifiants incorrects",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(value = "{\"error\": \"Invalid credentials\"}")
                    )
            )
    })
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request
    ) {
        try {
            // Authentifier l'utilisateur
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getUsername(),
                            request.getPassword()
                    )
            );

            // Charger les détails de l'utilisateur
            UserDetails userDetails = userDetailsService.loadUserByUsername(request.getUsername());

            // Générer le token JWT
            String token = jwtUtil.generateToken(userDetails);

            // Mettre à jour la date de dernière connexion
            userRepository.findByUsername(request.getUsername()).ifPresent(user -> {
                user.setLastLoginAt(LocalDateTime.now());
                userRepository.save(user);
            });

            log.info("User logged in: {}", request.getUsername());

            return ResponseEntity.ok(LoginResponse.builder()
                    .token(token)
                    .username(userDetails.getUsername())
                    .authorities(userDetails.getAuthorities())
                    .build());

        } catch (Exception e) {
            log.error("Login failed for user: {}", request.getUsername());
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }
    }

    // ========================================
    // 👤 GET CURRENT USER
    // ========================================

    @GetMapping("/me")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Récupère les informations de l'utilisateur connecté",
            description = "Retourne les informations du profil de l'utilisateur actuellement authentifié."
    )
    @ApiResponses(value = {
            @ApiResponse(
                    responseCode = "200",
                    description = "Profil utilisateur récupéré",
                    content = @Content(
                            mediaType = "application/json",
                            schema = @Schema(implementation = UserProfile.class)
                    )
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Token invalide ou expiré",
                    content = @Content
            )
    })
    public ResponseEntity<?> getCurrentUser(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return userRepository.findByUsername(userDetails.getUsername())
                .map(user -> ResponseEntity.ok(UserProfile.builder()
                        .username(user.getUsername())
                        .email(user.getEmail())
                        .fullName(user.getFullName())
                        .roles(user.getRoles())
                        .enabled(user.getEnabled())
                        .createdAt(user.getCreatedAt())
                        .lastLoginAt(user.getLastLoginAt())
                        .build()))
                .orElse(ResponseEntity.notFound().build());
    }

    // ========================================
    // 🔄 REFRESH TOKEN
    // ========================================

    @PostMapping("/refresh")
    @SecurityRequirement(name = "Bearer Authentication")
    @Operation(
            summary = "Renouveler le token JWT",
            description = "Génère un nouveau token JWT pour prolonger la session."
    )
    public ResponseEntity<?> refreshToken(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String newToken = jwtUtil.generateToken(userDetails);
        log.info("Token refreshed for user: {}", userDetails.getUsername());

        return ResponseEntity.ok(Map.of(
                "token", newToken,
                "username", userDetails.getUsername()
        ));
    }

    // ========================================
    // 📊 DTOs
    // ========================================

    @Data
    @Schema(description = "Requête d'inscription")
    public static class RegisterRequest {
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
        @Schema(description = "Nom d'utilisateur unique", example = "salah")
        private String username;

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Schema(description = "Adresse email unique", example = "salah@safeops.com")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters")
        @Schema(description = "Mot de passe (min 6 caractères)", example = "password123")
        private String password;

        @Schema(description = "Nom complet", example = "Salaheddine MCHICH")
        private String fullName;
    }

    @Data
    @Schema(description = "Requête de connexion")
    public static class LoginRequest {
        @NotBlank(message = "Username is required")
        @Schema(description = "Nom d'utilisateur", example = "salah")
        private String username;

        @NotBlank(message = "Password is required")
        @Schema(description = "Mot de passe", example = "password123")
        private String password;
    }

    @Data
    @lombok.Builder
    @Schema(description = "Réponse d'inscription")
    public static class RegisterResponse {
        @Schema(description = "Message de confirmation")
        private String message;

        @Schema(description = "Nom d'utilisateur créé")
        private String username;

        @Schema(description = "Email")
        private String email;

        @Schema(description = "Rôles attribués")
        private List<User.Role> roles;
    }

    @Data
    @lombok.Builder
    @Schema(description = "Réponse de connexion avec token JWT")
    public static class LoginResponse {
        @Schema(description = "Token JWT (valide 24h)", example = "eyJhbGciOiJIUzUxMiJ9...")
        private String token;

        @Schema(description = "Nom d'utilisateur", example = "salah")
        private String username;

        @Schema(description = "Autorisations (rôles)")
        private Object authorities;
    }

    @Data
    @lombok.Builder
    @Schema(description = "Profil utilisateur")
    public static class UserProfile {
        private String username;
        private String email;
        private String fullName;
        private List<User.Role> roles;
        private Boolean enabled;
        private LocalDateTime createdAt;
        private LocalDateTime lastLoginAt;
    }
}