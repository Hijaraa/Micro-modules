package org.example.microservice1.service.facade;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;

import java.util.List;

public interface SecretDetectionService {
    List<SecretDetection> findByParsedLog_Id(Long parsedLogId);

    List<SecretDetection> findBySecretType(String secretType);

    List<SecretDetection> findBySeverity(Severity severity);

    List<SecretDetection> findByIsResolvedFalse();

    List<SecretDetection> findByIsFalsePositiveTrue();
}
