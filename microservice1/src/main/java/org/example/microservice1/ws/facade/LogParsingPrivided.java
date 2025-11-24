package org.example.microservice1.ws.facade;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.LogParsingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@CrossOrigin("*")
@RequestMapping("api/v1/logParsing")
public class LogParsingPrivided {

    @Autowired
    private LogParsingService logParsingService;

    @PostMapping("/parse")
    public ParsedLog parseLog(@RequestParam String rawLog,
                              @RequestParam String platform) {
        if (rawLog == null || rawLog.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "rawLog est requis");
        }
        LogPlatform lp;
        try {
            lp = LogPlatform.valueOf(platform.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "platform invalide. Valeurs acceptées : " + java.util.Arrays.toString(LogPlatform.values()));
        }
        return logParsingService.parseLog(rawLog, lp);
    }

    // Parser et sauvegarder le log avec utilisateur Keycloak
    @PostMapping("/parseAndSave")
    public int parseAndSave(@RequestParam String rawLog,
                            @RequestParam LogPlatform platform,
                            @RequestParam String keycloakId) {
        return logParsingService.parseAndSave(rawLog, platform, keycloakId);
    }

    // Parser + détecter secrets (workflow complet)
    @PostMapping("/fullParse")
    public ParsedLog parseLogWithSecrets(@RequestParam String rawLog,
                                         @RequestParam LogPlatform platform) {
        return logParsingService.parseLogWithSecrets(rawLog, platform);
    }
}
