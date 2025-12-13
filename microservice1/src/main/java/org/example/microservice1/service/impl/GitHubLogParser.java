package org.example.microservice1.service.impl;

import org.example.microservice1.beans.LogPlatform;
import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.service.facade.SecretPatternProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.List;

@Service
public class GitHubLogParser {
    @Autowired
    private SecretPatternProvider secretPatternProvider;


    public ParsedLog parse(String rawLog) {
        if (rawLog == null) {
            throw new IllegalArgumentException("rawLog cannot be null");
        }

        try {
            List<String> secretPatterns = secretPatternProvider == null
                    ? List.of()
                    : secretPatternProvider.getPatterns();
            return StreamLogParser.parseFromString(rawLog, LogPlatform.GITHUB, secretPatterns);
        } catch (IOException e) {
            throw new RuntimeException("Parsing failed", e);
        }
    }

}
