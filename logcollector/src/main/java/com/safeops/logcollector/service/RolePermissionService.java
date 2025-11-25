package com.safeops.logcollector.service;

import com.safeops.logcollector.model.User;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

/**
 * Service pour gérer les permissions basées sur les rôles
 */
@Slf4j
@Service
public class RolePermissionService {

    /**
     * Vérifie si un utilisateur a un rôle spécifique
     */
    public boolean hasRole(User user, User.Role role) {
        return user.getRoles() != null && user.getRoles().contains(role);
    }

    /**
     * Vérifie si un utilisateur a au moins un des rôles spécifiés
     */
    public boolean hasAnyRole(User user, User.Role... roles) {
        if (user.getRoles() == null || user.getRoles().isEmpty()) {
            return false;
        }
        for (User.Role role : roles) {
            if (user.getRoles().contains(role)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Vérifie si un utilisateur a tous les rôles spécifiés
     */
    public boolean hasAllRoles(User user, User.Role... roles) {
        if (user.getRoles() == null || user.getRoles().isEmpty()) {
            return false;
        }
        for (User.Role role : roles) {
            if (!user.getRoles().contains(role)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Vérifie si un utilisateur est ADMIN
     */
    public boolean isAdmin(User user) {
        return hasRole(user, User.Role.ADMIN);
    }

    /**
     * Vérifie si un utilisateur est DEVELOPER
     */
    public boolean isDeveloper(User user) {
        return hasRole(user, User.Role.DEVELOPER);
    }

    /**
     * Vérifie si un utilisateur est VIEWER (lecture seule)
     */
    public boolean isViewer(User user) {
        return hasRole(user, User.Role.VIEWER);
    }

    /**
     * Vérifie si un utilisateur peut modifier des données
     * VIEWER ne peut pas modifier
     */
    public boolean canModify(User user) {
        return !isViewer(user);
    }

    /**
     * Vérifie si un utilisateur peut gérer d'autres utilisateurs
     * Seul ADMIN peut gérer les utilisateurs
     */
    public boolean canManageUsers(User user) {
        return isAdmin(user);
    }

    /**
     * Vérifie si un utilisateur peut accéder aux fonctionnalités développeur
     * ADMIN et DEVELOPER peuvent accéder
     */
    public boolean canAccessDeveloperFeatures(User user) {
        return hasAnyRole(user, User.Role.ADMIN, User.Role.DEVELOPER);
    }

    /**
     * Vérifie si un utilisateur peut modifier un autre utilisateur
     * ADMIN peut modifier n'importe qui
     * USER peut modifier seulement lui-même
     */
    public boolean canModifyUser(User currentUser, User targetUser) {
        if (isAdmin(currentUser)) {
            return true; // Admin peut modifier n'importe qui
        }
        // Un utilisateur peut modifier seulement son propre compte
        return currentUser.getId().equals(targetUser.getId());
    }

    /**
     * Vérifie si on peut supprimer le dernier ADMIN
     * Empêche de verrouiller le système
     */
    public boolean canRemoveAdminRole(User user, List<User> allUsers) {
        // Si l'utilisateur n'est pas ADMIN, on peut toujours retirer le rôle
        if (!hasRole(user, User.Role.ADMIN)) {
            return true;
        }

        // Compter combien d'ADMIN existent
        long adminCount = allUsers.stream()
                .filter(u -> hasRole(u, User.Role.ADMIN))
                .count();

        // Si c'est le dernier ADMIN, on ne peut pas retirer le rôle
        return adminCount > 1;
    }

    /**
     * Obtient le niveau de permission d'un rôle
     * Plus le nombre est élevé, plus les permissions sont élevées
     */
    public int getRoleLevel(User.Role role) {
        return switch (role) {
            case VIEWER -> 1;
            case USER -> 2;
            case DEVELOPER -> 3;
            case ADMIN -> 4;
        };
    }
}

