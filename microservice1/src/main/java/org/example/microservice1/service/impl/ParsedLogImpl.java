package org.example.microservice1.service.impl;

import jakarta.persistence.EntityNotFoundException;
import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.dao.SecretDetectionDao;
import org.example.microservice1.service.facade.ParsedLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.ReflectionUtils;

import java.lang.reflect.Field;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class ParsedLogImpl implements ParsedLogService {
    @Autowired private ParsedLogDao dao;
    @Autowired private SecretDetectionDao secretDetectionDao;

    @Override
    public ParsedLog findByLogId(String logId) {
        return dao.findByLogId(logId);
    }

    @Override
    public long deleteByLogId(String logId) {
        return dao.deleteByLogId(logId);
    }

    @Override
    public List<ParsedLog> findAll() {
        return dao.findAll();
    }

    @Override
    public Optional<ParsedLog> findById(Long id) {
        return dao.findById(id);
    }

    @Override
    public int save(ParsedLog parsedLog) {
       /* if (findById(parsedLog.getId()) != null) {
            return -1;
        }*/
        if (parsedLog.getId() != null) {
            if (findById(parsedLog.getId()).isPresent()) {
                return -1; // ou lever une exception si tu préfères
            }
        }
        else {
            if(parsedLog.getSecretDetections()!=null && !parsedLog.getSecretDetections().isEmpty()){
                List<SecretDetection> secretDetections = new ArrayList<>();
                for (SecretDetection secretDetection : parsedLog.getSecretDetections()) {
                    SecretDetection sq= secretDetectionDao.findById(secretDetection.getId())
                            .orElseThrow(()-> new EntityNotFoundException("Secret Detection not found for id: " + secretDetection.getId()));
                    secretDetections.add(sq);
                }
                parsedLog.setSecretDetections(secretDetections);
                parsedLog.setSecretDetections(secretDetections);
            }
        }
        dao.save(parsedLog);
        return 1;
    }
    @Transactional
    @Override
    public ParsedLog update(String logId, ParsedLog parsedLog) {
        ParsedLog existing = dao.findByLogId(logId);
        if (existing == null) {
            throw new EntityNotFoundException("ParsedLog not found for logId: " + logId);
        }

        // ✅ Copier tous les champs non-null avec Reflection
        Field[] fields = ParsedLog.class.getDeclaredFields();
        for (Field field : fields) {
            field.setAccessible(true);

            // Ne pas modifier : id, logId, keycloakId, createdAt, secretDetections
            String fieldName = field.getName();
            if (fieldName.equals("id") || fieldName.equals("logId") ||
                    fieldName.equals("keycloakId") || fieldName.equals("createdAt") ||
                    fieldName.equals("secretDetections")) {
                continue;
            }

            Object newValue = ReflectionUtils.getField(field, parsedLog);
            if (newValue != null) {
                ReflectionUtils.setField(field, existing, newValue);
            }
        }

        // Gérer les SecretDetections séparément
        if (parsedLog.getSecretDetections() != null && !parsedLog.getSecretDetections().isEmpty()) {
            List<SecretDetection> secretDetections = new ArrayList<>();
            for (SecretDetection secretDetection : parsedLog.getSecretDetections()) {
                SecretDetection sd = secretDetectionDao.findById(secretDetection.getId())
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Secret Detection not found for id: " + secretDetection.getId()
                        ));
                secretDetections.add(sd);
            }
            existing.setSecretDetections(secretDetections);
        }

        return dao.save(existing);
    }

    @Override
    public List<ParsedLog> findByKeycloakId(String keycloakId) {
        return dao.findByKeycloakId(keycloakId);
    }

    @Override
    public List<ParsedLog> findByStatus(ParseStatus status) {
        return dao.findByStatus(status);
    }

    @Override
    public List<ParsedLog> findByCreatedAtBetween(Instant start, Instant end) {
        return dao.findByCreatedAtBetween(start, end);
    }

    @Override
    public List<ParsedLog> findByKeycloakIdAndStatusAndPlatform(String keycloakId, ParseStatus status, LogPlatform platform) {
        return dao.findByKeycloakIdAndStatusAndPlatform(keycloakId, status, platform);
    }
}
