package org.example.microservice1.ws.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.ParsedLogService;
import org.example.microservice1.ws.converter.ParsedLogConverter;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

/**
 * REST Controller pour la gestion des ParsedLog
 *
 * L'authentification JWT est gérée par l'API Gateway
 * Le keycloakId est extrait du header X-Username
 */
@RestController
@CrossOrigin("*")
@RequestMapping("api/v1/parsedLog")
public class ParsedLogProvided {

    @Autowired
    private ParsedLogService service;

    @Autowired
    private ParsedLogConverter converter;

    /**
     * Créer un ParsedLog (extrait keycloakId du header)
     */
    @PostMapping("")
    public int save( @RequestBody ParsedLogDto dto,@RequestHeader(value = "X-Username", required = true) String keycloakId) {

        validateKeycloakId(keycloakId);
        ParsedLog bean = converter.toBean(dto);
        bean.setKeycloakId(keycloakId);
        return service.save(bean);
    }

    /**
     * Récupérer tous les ParsedLog
     */
    @GetMapping("")
    public List<ParsedLogDto> findAll() {
        List<ParsedLog> beans = service.findAll();
        return converter.toDtos(beans);
    }

    /**
     * Supprimer un ParsedLog par logId
     */
    @DeleteMapping("logId/{logId}")
    @Transactional
    public long deleteByLogId(@PathVariable String logId) {
        return service.deleteByLogId(logId);
    }

    /**
     * Mettre à jour un ParsedLog
     */
    @PutMapping("logId/{logId}")
    public ParsedLogDto update(@PathVariable String logId, @RequestBody ParsedLogDto dto) {
        ParsedLog bean = converter.toBean(dto);
        ParsedLog bean1 = service.update(logId, bean);
        return converter.toDto(bean1);
    }

    /**
     * Récupérer un ParsedLog par logId
     */
    @GetMapping("logId/{logId}")
    public ParsedLogDto findByLogId(@PathVariable String logId) {
        ParsedLog bean = service.findByLogId(logId);
        return converter.toDto(bean);
    }

    /**
     * Récupérer les logs d'un utilisateur spécifique
     * SÉCURITÉ : Vérifie que l'utilisateur demande bien ses propres logs
     */
    @GetMapping("keycloakId/{keycloakId}")
    public List<ParsedLogDto> findByKeycloakId( @PathVariable String keycloakId, @RequestHeader(value = "X-Username", required = true) String authenticatedKeycloakId) {

        // Validation : un utilisateur ne peut accéder qu'à ses propres logs
        if (!keycloakId.equals(authenticatedKeycloakId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Vous ne pouvez accéder qu'à vos propres logs");
        }

        List<ParsedLog> beans = service.findByKeycloakId(keycloakId);
        return converter.toDtos(beans);
    }

    /**
     * Récupérer les logs par statut
     */
    @GetMapping("status/{status}")
    public List<ParsedLogDto> findByStatus(@PathVariable ParseStatus status) {
        List<ParsedLog> beans = service.findByStatus(status);
        return converter.toDtos(beans);
    }

    /**
     * Récupérer les logs créés entre deux dates
     */
    @GetMapping("start/{start}/end/{end}")
    public List<ParsedLogDto> findByCreatedAtBetween(@PathVariable Instant start,@PathVariable Instant end) {
        List<ParsedLog> beans = service.findByCreatedAtBetween(start, end);
        return converter.toDtos(beans);
    }

    /**
     * Récupérer les logs par keycloakId, status et platform
     * SÉCURITÉ : Vérifie que l'utilisateur demande bien ses propres logs
     */
    @GetMapping("keycloakId/{keycloakId}/status/{status}/platform/{platform}")
    public List<ParsedLogDto> findByKeycloakIdAndStatusAndPlatform(@PathVariable String keycloakId, @PathVariable ParseStatus status,@PathVariable LogPlatform platform,@RequestHeader(value = "X-Username", required = true) String authenticatedKeycloakId) {
        // Validation : correspondance keycloakId
        if (!keycloakId.equals(authenticatedKeycloakId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Accès refusé : vous ne pouvez accéder qu'à vos propres logs");
        }

        List<ParsedLog> beans = service.findByKeycloakIdAndStatusAndPlatform(
                keycloakId, status, platform);
        return converter.toDtos(beans);
    }

    /**
     * Valide que le keycloakId existe et n'est pas vide
     */
    private void validateKeycloakId(String keycloakId) {
        if (keycloakId == null || keycloakId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Authentification requise - keycloakId manquant");
        }
    }
}
