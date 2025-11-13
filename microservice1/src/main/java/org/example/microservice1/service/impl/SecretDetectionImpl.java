package org.example.microservice1.service.impl;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.dao.SecretDetectionDao;
import org.example.microservice1.service.facade.SecretDetectionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SecretDetectionImpl implements SecretDetectionService {
    @Autowired private SecretDetectionDao dao;
    @Autowired private ParsedLogDao parsedLogDao;
    @Override
    public List<SecretDetection> findByParsedLog_Id(Long parsedLogId) {
        return dao.findByParsedLog_Id(parsedLogId);
    }

    @Override
    public List<SecretDetection> findBySecretType(String secretType) {
        return dao.findBySecretType(secretType);
    }

    @Override
    public List<SecretDetection> findBySeverity(Severity severity) {
        return dao.findBySeverity(severity);
    }

    @Override
    public List<SecretDetection> findByIsResolvedFalse() {
        return dao.findByIsResolvedFalse();
    }

    @Override
    public List<SecretDetection> findByIsFalsePositiveTrue() {
        return dao.findByIsFalsePositiveTrue();
    }
}
