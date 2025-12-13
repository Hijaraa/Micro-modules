package org.example.microservice1.service.impl;

import jakarta.annotation.PostConstruct;
import org.example.microservice1.service.facade.SecretPatternProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class SecretPatternProviderJdbc implements SecretPatternProvider {

    private final JdbcTemplate jdbc;
    private volatile List<String> cachedPatterns = List.of();

    public SecretPatternProviderJdbc(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostConstruct
    public void init() {
        refreshCache();
    }

    @Override
    public List<String> getPatterns() {
        return cachedPatterns;
    }

    public void refreshCache() {
        try {
            List<String> rows = jdbc.queryForList(
                    "select regex from secret_patterns where enabled = true", String.class);
            List<String> ok = new ArrayList<>();
            for (String r : rows) {
                try {
                    Pattern.compile(r); // validation
                    ok.add(r);
                } catch (Exception ex) {
                }
            }
            cachedPatterns = List.copyOf(ok);
        } catch (Exception e) {
            // log.warn("Could not refresh secret patterns", e);
        }
    }
}
