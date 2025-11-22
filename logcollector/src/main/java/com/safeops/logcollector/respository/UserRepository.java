package com.safeops.logcollector.respository;

import com.safeops.logcollector.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository pour gérer les utilisateurs
 *
 * EXPLICATION:
 * - Étend MongoRepository pour CRUD automatique
 * - Méthodes personnalisées pour recherche par username/email
 */
@Repository
public interface UserRepository extends MongoRepository<User, String> {

    /**
     * Trouve un user par username
     * Utilisé lors du login
     */
    Optional<User> findByUsername(String username);

    /**
     * Trouve un user par email
     * Utilisé pour récupération de mot de passe
     */
    Optional<User> findByEmail(String email);

    /**
     * Vérifie si un username existe déjà
     * Utilisé lors de l'inscription
     */
    boolean existsByUsername(String username);

    /**
     * Vérifie si un email existe déjà
     * Utilisé lors de l'inscription
     */
    boolean existsByEmail(String email);
}