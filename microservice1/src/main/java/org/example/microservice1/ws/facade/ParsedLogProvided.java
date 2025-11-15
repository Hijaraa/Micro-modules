package org.example.microservice1.ws.facade;


import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParseStatus;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.ParsedLogService;
import org.example.microservice1.ws.converter.ParsedLogConverter;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@CrossOrigin("*")
@RequestMapping("api/v1/parsedLog")
public class ParsedLogProvided {
    @Autowired private ParsedLogService service;
    @Autowired private ParsedLogConverter converter;

    @PostMapping("")
    public int save(@RequestBody ParsedLogDto dto,
                    @AuthenticationPrincipal Jwt jwt){
        // ✅ EXTRAIRE L'ID KEYCLOAK DU JWT
        String keycloakId = jwt.getSubject();

        ParsedLog bean = converter.toBean(dto);

        // ✅ FORCER LE KEYCLOAK_ID
        bean.setKeycloakId(keycloakId);
        return service.save(bean);
    }
    @GetMapping("")
    public List<ParsedLogDto> findAll(){
        List<ParsedLog> beans = service.findAll();
        return converter.toDtos(beans);
    }
    @DeleteMapping("logId/{logId}")
    @Transactional
    public long deleteByLogId(@PathVariable String logId){
        return service.deleteByLogId(logId);
    }
    @PutMapping("logId/{logId}")
    public ParsedLogDto update(@PathVariable String logId,@RequestBody ParsedLogDto dto){
        ParsedLog bean = converter.toBean(dto);
        ParsedLog bean1 = service.update(logId, bean);
        return converter.toDto(bean1);
    }
    @GetMapping("logId/{logId}")
    public ParsedLogDto findByLogId(@PathVariable String logId){
        ParsedLog bean = service.findByLogId(logId);
        return converter.toDto(bean);
    }
    @PreAuthorize("isAuthenticated()")
    @GetMapping("keycloakId/{keycloakId}")
    public List<ParsedLogDto> findByKeycloakId(@PathVariable String keycloakId){
        List<ParsedLog> beans = service.findByKeycloakId(keycloakId);
        return converter.toDtos(beans);
    }
    @GetMapping("status/{status}")
    public List<ParsedLogDto> findByStatus(@PathVariable ParseStatus status){
        List<ParsedLog> beans = service.findByStatus(status);
        return converter.toDtos(beans);
    }
    @GetMapping("start/{start}/end/{end}")
    public List<ParsedLogDto> findByCreatedAtBetween(@PathVariable Instant start,@PathVariable  Instant end){
        List<ParsedLog> beans = service.findByCreatedAtBetween(start, end);
        return converter.toDtos(beans);
    }

    @GetMapping("keycloakId/{keycloakId}/status/{status}/platform/{platform}")
    public List<ParsedLogDto> findByKeycloakIdAndStatusAndPlatform(@PathVariable String keycloakId,@PathVariable ParseStatus status,@PathVariable LogPlatform platform){
        List<ParsedLog> beans = service.findByKeycloakIdAndStatusAndPlatform(keycloakId, status, platform);
        return converter.toDtos(beans);
    }
}
