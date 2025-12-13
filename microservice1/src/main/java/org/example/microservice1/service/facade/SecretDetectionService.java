package org.example.microservice1.service.facade;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface SecretDetectionService {
    List<SecretDetection> findByParsedLog_Id(Long parsedLogId);
    List<SecretDetection> findAll();
    int save(SecretDetection secretDetection);
    int deleteById(Long id);

    @Transactional
    SecretDetection update(Long id, SecretDetection secretDetection);

    List<SecretDetection> findBySecretType(String secretType);

    List<SecretDetection> findBySeverity(Severity severity);

    List<SecretDetection> findByIsResolvedFalse();

    List<SecretDetection> findByIsFalsePositiveTrue();
    List<SecretDetection> findBySecretPattern_Name(String name);

}
