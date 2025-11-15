package org.example.microservice1.dao;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SecretDetectionDao extends JpaRepository<SecretDetection, Long> {
    List<SecretDetection> findByParsedLog_Id(Long parsedLogId);
    int deleteById(long id);
    Optional<SecretDetection> findById(Long id);

    /*SecretDetection save(SecretDetection secretDetection);
    SecretDetection update(Long id,SecretDetection secretDetection);
    */
    List<SecretDetection> findBySecretType(String secretType);

    List<SecretDetection> findBySeverity(Severity severity);

    List<SecretDetection> findByIsResolvedFalse();

    List<SecretDetection> findByIsFalsePositiveTrue();
}
