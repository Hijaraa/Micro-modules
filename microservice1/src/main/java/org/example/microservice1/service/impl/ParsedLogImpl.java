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

import java.util.*;
import java.lang.reflect.Field;
import java.time.Instant;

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

    /*@Override
    public int save(ParsedLog parsedLog) {

        if (parsedLog.getId() != null) {
            if (findById(parsedLog.getId()).isPresent()) {
                return -1;
            }
        }
        else {

            if (parsedLog.getSecretDetections() != null && !parsedLog.getSecretDetections().isEmpty()) {
                List<SecretDetection> secretDetections = new ArrayList<>();
                for (SecretDetection secretDetection : parsedLog.getSecretDetections()) {
                    if (secretDetection.getId() != null) {
                        SecretDetection sq = secretDetectionDao.findById(secretDetection.getId())
                                .orElseThrow(() -> new EntityNotFoundException(
                                        "Secret Detection not found for id: " + secretDetection.getId()));
                        sq.setParsedLog(parsedLog);
                        secretDetections.add(sq);
                    } else {
                        secretDetection.setParsedLog(parsedLog);
                        secretDetections.add(secretDetection);
                    }
                }
                parsedLog.setSecretDetections(secretDetections);
            }

        }
        dao.save(parsedLog);
        return 1;
    }*/

    @Override
    @Transactional
    public int save(ParsedLog parsedLog) {
        // Vérifier si l'entité existe déjà
        if (parsedLog.getId() != null && findById(parsedLog.getId()).isPresent()) {
            return -1; // Entité existe déjà, utiliser update() à la place
        }

        //   S'assurer que la relation bidirectionnelle est bien définie
        if (parsedLog.getSecretDetections() != null && !parsedLog.getSecretDetections().isEmpty()) {
            for (SecretDetection secret : parsedLog.getSecretDetections()) {
                secret.setParsedLog(parsedLog);
            }
        }

        //  Hibernate s'occupe du reste grâce à cascade=ALL
        dao.save(parsedLog);
        return 1;
    }
    @Override
    public Optional<ParsedLog> findById(Long id) {
        return dao.findById(id);
    }

    @Transactional
    @Override
    public ParsedLog update(String logId, ParsedLog parsedLog) {
        ParsedLog existing = dao.findByLogId(logId);
        if (existing == null) {
            throw new EntityNotFoundException("ParsedLog not found for logId: " + logId);
        }

        Field[] fields = ParsedLog.class.getDeclaredFields();
        for (Field field : fields) {
            field.setAccessible(true);
            String fieldName = field.getName();
            if ("id".equals(fieldName) || "logId".equals(fieldName) ||
                    "keycloakId".equals(fieldName) || "createdAt".equals(fieldName) ||
                    "secretDetections".equals(fieldName)) {
                continue;
            }

            Object newValue = ReflectionUtils.getField(field, parsedLog);
            if (newValue != null) {
                ReflectionUtils.setField(field, existing, newValue);
            }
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
