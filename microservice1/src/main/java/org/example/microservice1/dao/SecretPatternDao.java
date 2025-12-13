package org.example.microservice1.dao;

import org.example.microservice1.beans.SecretPattern;
import org.example.microservice1.beans.Severity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SecretPatternDao extends JpaRepository<SecretPattern, Long> {
    Optional<SecretPattern> findByName(String name);
    List<SecretPattern> findByEnabledTrue();
    List<SecretPattern> findBySeverity(Severity severity);
}