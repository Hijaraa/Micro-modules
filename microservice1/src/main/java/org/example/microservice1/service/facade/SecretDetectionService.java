package org.example.microservice1.service.facade;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface SecretDetectionService {
    List<SecretDetection> findByParsedLog_Id(Long parsedLogId);
    Optional<SecretDetection> findById(Long id);
    List<SecretDetection> findAll();
    int save(SecretDetection secretDetection);
    int deleteById(Long id);

    @Transactional
    SecretDetection update(Long id, SecretDetection secretDetection);

    List<SecretDetection> findBySecretType(String secretType);

    List<SecretDetection> findBySeverity(Severity severity);

    List<SecretDetection> findByIsResolvedFalse();

    List<SecretDetection> findByIsFalsePositiveTrue();
}
