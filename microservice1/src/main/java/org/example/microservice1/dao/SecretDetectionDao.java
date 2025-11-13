package org.example.microservice1.dao;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SecretDetectionDao extends JpaRepository<SecretDetection, Long> {
    List<SecretDetection> findByParsedLog_Id(Long parsedLogId);

    List<SecretDetection> findBySecretType(String secretType);

    List<SecretDetection> findBySeverity(Severity severity);

    List<SecretDetection> findByIsResolvedFalse();

    List<SecretDetection> findByIsFalsePositiveTrue();
}
