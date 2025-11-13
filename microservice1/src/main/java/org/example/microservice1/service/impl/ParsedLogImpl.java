package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.dao.SecretDetectionDao;
import org.example.microservice1.service.facade.ParsedLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ParsedLogImpl implements ParsedLogService {
    @Autowired private ParsedLogDao dao;
    @Autowired private SecretDetectionDao secretDetectionDao;

    @Override
    public ParsedLog findByLogId(String logId) {
        return dao.findByLogId(logId);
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
