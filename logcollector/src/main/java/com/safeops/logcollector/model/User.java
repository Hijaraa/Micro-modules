package com.safeops.logcollector.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

/**
 * User entity for authentication and authorization
 *
 * EXPLICATION:
 * - Stocké dans MongoDB collection "users"
 * - Implémente UserDetails pour intégration avec Spring Security
 * - Password TOUJOURS crypté avec BCrypt
 * - Roles définissent les permissions
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class User implements UserDetails {

    @Id
    private String id;  // MongoDB auto-generated ID

    @Indexed(unique = true)
    private String username;  // Identifiant de connexion (unique)

    @Indexed(unique = true)
    private String email;  // Email (unique, pour récupération de mot de passe)

    private String password;  // Mot de passe CRYPTÉ avec BCrypt

    private String fullName;  // Nom complet de l'utilisateur

    @Builder.Default
    private List<Role> roles = List.of(Role.USER);  // Rôles par défaut

    @Builder.Default
    private Boolean enabled = true;  // Compte actif?

    @Builder.Default
    private Boolean accountNonExpired = true;  // Compte non expiré?

    @Builder.Default
    private Boolean accountNonLocked = true;  // Compte non verrouillé?

    @Builder.Default
    private Boolean credentialsNonExpired = true;  // Credentials non expirés?

    @Builder.Default
    private Boolean emailVerified = false;  // Email vérifié?

    @Builder.Default
    private Boolean twoFactorEnabled = true;  // 2FA activé par défaut

    // 2FA toggle rate limiting (user self-service)
    // - twoFactorToggleCount: number of enable/disable operations performed by the user in the current window
    // - twoFactorToggleWindowStart: start timestamp of the current rate-limit window
    private Integer twoFactorToggleCount;
    private LocalDateTime twoFactorToggleWindowStart;

    // Username change rate limiting (user self-service)
    // - usernameChangeCount: number of username changes performed by the user in the current window
    // - usernameChangeWindowStart: start timestamp of the current rate-limit window (60 days)
    private Integer usernameChangeCount;
    private LocalDateTime usernameChangeWindowStart;

    // 2FA reset rate limiting (user self-service)
    // - twoFactorResetCount: number of 2FA reset attempts by the user
    // - twoFactorResetWindowStart: start timestamp of the current rate-limit window
    // After 3 attempts, user must request admin approval
    private Integer twoFactorResetCount;
    private LocalDateTime twoFactorResetWindowStart;

    private LocalDateTime createdAt;  // Date de création du compte
    private LocalDateTime updatedAt;  // Dernière modification
    private LocalDateTime lastLoginAt;  // Dernière connexion
    private LocalDateTime emailVerifiedAt;  // Date de vérification de l'email

    /**
     * Convertit les Roles en GrantedAuthority pour Spring Security
     *
     * EXPLICATION:
     * - Spring Security utilise GrantedAuthority pour les permissions
     * - On préfixe avec "ROLE_" par convention
     * - Exemple: Role.USER devient "ROLE_USER"
     */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return roles.stream()
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.name()))
                .collect(Collectors.toList());
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return accountNonExpired;
    }

    @Override
    public boolean isAccountNonLocked() {
        return accountNonLocked;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return credentialsNonExpired;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Enum définissant les rôles disponibles
     *
     * EXPLICATION:
     * - USER: Utilisateur standard (lecture logs, collection)
     * - ADMIN: Administrateur (gestion users, toutes permissions)
     * - DEVELOPER: Développeur (lecture + collection + webhooks)
     * - VIEWER: Observateur (lecture seule)
     */
    public enum Role {
        USER,       // Permissions standard
        ADMIN,      // Toutes les permissions
        DEVELOPER,  // Permissions de développeur
        VIEWER      // Lecture seule
    }
}
