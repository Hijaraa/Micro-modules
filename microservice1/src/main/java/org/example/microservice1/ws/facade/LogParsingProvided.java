package org.example.microservice1.ws.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.LogParsingService;
import org.example.microservice1.service.facade.ParsedLogService;
import org.example.microservice1.ws.dto.LogParsingRequestDto;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.example.microservice1.ws.converter.ParsedLogConverter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;

import java.time.Instant;
import java.util.UUID;

/**
 * REST Controller pour le parsing de logs CI/CD
 *
 * L'authentification JWT est gérée par l'API Gateway
 * Le keycloakId est extrait du header X-Username
 */
@RestController
@CrossOrigin("*")
@RequestMapping("api/v1/logParsing")
public class LogParsingProvided {

    @Autowired
    private LogParsingService logParsingService;

    @Autowired
    private ParsedLogService parsedLogService;

    @Autowired
    private ParsedLogConverter converter;

    /**
     * Parse un log brut sans le sauvegarder
     * Endpoint PUBLIC (pas d'authentification requise)
     */
    @PostMapping("/parse")
    public ResponseEntity<ParsedLogDto> parseLog(
            @Valid @RequestBody LogParsingRequestDto request) {

        validateRawLog(request.getRawLog());
        LogPlatform platform = validateAndParsePlatform(request.getPlatform());

        ParsedLog parsedLog = logParsingService.parseLog(request.getRawLog(), platform);
        return ResponseEntity.ok(converter.toDto(parsedLog));
    }

    /**
     * Parse et sauvegarde un log
     * Endpoint PROTÉGÉ - keycloakId extrait du header X-Username (Gateway)
     */
    @PostMapping("/parseAndSave")
    public ResponseEntity<ParsedLogDto> parseAndSave(
            @Valid @RequestBody LogParsingRequestDto request,
            @RequestHeader(value = "X-Username", required = true) String keycloakId) {

        // Valider que keycloakId existe (sécurité)
        if (keycloakId == null || keycloakId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Authentification requise - keycloakId manquant");
        }

        validateRawLog(request.getRawLog());
        LogPlatform platform = validateAndParsePlatform(request.getPlatform());

        ParsedLog result = logParsingService.parseAndSave(
                request.getRawLog(),
                platform,
                keycloakId,
                request.getPipelineId(),
                request.getProjectName(),
                request.getBranch(),
                request.getCommitSha()
        );

        if (result == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Erreur lors de la sauvegarde du log");
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(converter.toDto(result));
    }

    /**
     * Parse un log avec détection de secrets et sauvegarde
     * Endpoint PROTÉGÉ - keycloakId extrait du header X-Username (Gateway)
     */
    @PostMapping("/parseWithSecrets")
    @Transactional
    public ResponseEntity<ParsedLogDto> parseLogWithSecrets(
            @Valid @RequestBody LogParsingRequestDto request,
            @RequestHeader(value = "X-Username", required = true) String keycloakId) {

        // Valider que keycloakId existe
        if (keycloakId == null || keycloakId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Authentification requise - keycloakId manquant");
        }

        validateRawLog(request.getRawLog());
        LogPlatform platform = validateAndParsePlatform(request.getPlatform());

        // Parser avec détection de secrets
        ParsedLog parsedLog = logParsingService.parseLogWithSecrets(
                request.getRawLog(),
                platform,
                request.getPipelineId(),
                request.getProjectName(),
                request.getBranch(),
                request.getCommitSha()
        );

        // Enrichir avec métadonnées
        parsedLog.setKeycloakId(keycloakId);
        parsedLog.setLogId(platform.name().toLowerCase() + "-" +
                UUID.randomUUID().toString().substring(0, 8));
        parsedLog.setStatus(ParseStatus.COMPLETED);
        parsedLog.setCompletedAt(Instant.now());

        // Sauvegarder
        parsedLogService.save(parsedLog);

        return ResponseEntity.status(HttpStatus.CREATED).body(converter.toDto(parsedLog));
    }

    // ========================================
    //     MÉTHODES PRIVÉES DE VALIDATION
    // ========================================

    /**
     * Valide le contenu du log brut
     */
    private void validateRawLog(String rawLog) {
        if (rawLog == null || rawLog.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "rawLog est requis");
        }

        if (rawLog.length() > 10_000_000) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Le log ne peut pas dépasser 10MB");
        }
    }

    /**
     * Valide et parse la plateforme
     */
    private LogPlatform validateAndParsePlatform(String platformStr) {
        try {
            return LogPlatform.valueOf(platformStr.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Platform invalide. Valeurs acceptées : GITHUB, GITLAB, JENKINS");
        }
    }
}
