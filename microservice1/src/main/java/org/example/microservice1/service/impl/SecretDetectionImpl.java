package org.example.microservice1.service.impl;

import jakarta.persistence.EntityNotFoundException;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.SecretPattern;
import org.example.microservice1.beans.Severity;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.dao.SecretDetectionDao;
import org.example.microservice1.dao.SecretPatternDao;
import org.example.microservice1.service.facade.SecretDetectionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.ReflectionUtils;

import java.lang.reflect.Field;
import java.util.List;

@Service
public class SecretDetectionImpl implements SecretDetectionService {
    @Autowired private SecretDetectionDao dao;
    @Autowired private ParsedLogDao parsedLogDao;
    @Autowired private SecretPatternDao secretPatternDao;
    @Override
    public List<SecretDetection> findByParsedLog_Id(Long parsedLogId) {
        return dao.findByParsedLog_Id(parsedLogId);
    }



    @Override
    public List<SecretDetection> findAll() {
        return dao.findAll();
    }


    @Override
    @Transactional
    public int deleteById(Long id) {
        if (!dao.existsById(id)) {
            return 0;
        }
        dao.deleteById(id);
        return 1;
    }

   @Override
   @Transactional
   public int save(SecretDetection secretDetection) {
       if (secretDetection.getId() != null && dao.existsById(secretDetection.getId())) {
           return -1;
       }

       if (secretDetection.getParsedLog() != null && secretDetection.getParsedLog().getId() != null) {
           ParsedLog parsedLog = parsedLogDao.findById(secretDetection.getParsedLog().getId())
                   .orElseThrow(() -> new EntityNotFoundException(
                           "ParsedLog n'existe pas avec l'id " + secretDetection.getParsedLog().getId()
                   ));
           secretDetection.setParsedLog(parsedLog); // owning side set
       }
       if (secretDetection.getSecretPattern() != null && secretDetection.getSecretPattern().getId() != null) {
           SecretPattern secretPattern = secretPatternDao.findById(secretDetection.getSecretPattern().getId())
                   .orElseThrow(() -> new EntityNotFoundException(
                           "SecretPattern n'existe pas avec l'id " + secretDetection.getSecretPattern().getId()
                   ));
           secretDetection.setSecretPattern(secretPattern);
       }


       dao.save(secretDetection);
       return 1;
   }

    @Transactional
    @Override
    public SecretDetection update(Long id, SecretDetection secretDetection) {
        SecretDetection existing = dao.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("SecretDetection n'existe pas avec l'id " + id));

        Field[] fields = SecretDetection.class.getDeclaredFields();
        for (Field field : fields) {
            field.setAccessible(true);
            String fieldName = field.getName();
            if ("id".equals(fieldName)) continue;
            if ("parsedLog".equals(fieldName)) continue;
            if ("secretPattern".equals(fieldName)) continue;
            Object newValue = ReflectionUtils.getField(field, secretDetection);
            if (newValue != null) {
                ReflectionUtils.setField(field, existing, newValue);
            }
        }

        if (secretDetection.getParsedLog() != null && secretDetection.getParsedLog().getId() != null) {
            ParsedLog parsedLog = parsedLogDao.findById(secretDetection.getParsedLog().getId())
                    .orElseThrow(() -> new EntityNotFoundException(
                            "ParsedLog n'existe pas avec l'id " + secretDetection.getParsedLog().getId()
                    ));
            existing.setParsedLog(parsedLog);
        }
        if (secretDetection.getSecretPattern() != null && secretDetection.getSecretPattern().getId() != null) {
            SecretPattern secretPattern = secretPatternDao.findById(secretDetection.getSecretPattern().getId())
                    .orElseThrow(() -> new EntityNotFoundException(
                            "SecretPattern n'existe pas avec l'id " + secretDetection.getSecretPattern().getId()
                    ));
            existing.setSecretPattern(secretPattern);
        }
        return dao.save(existing);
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

    @Override
    public List<SecretDetection> findBySecretPattern_Name(String name) {
        return dao.findBySecretPattern_Name(name);
    }


}
