package com.safeops.logcollector.controller;

import com.safeops.logcollector.model.User;
import com.safeops.logcollector.respository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Simple landing endpoint used by the UI to know whether initial setup is required.
 * Returns a lightweight JSON payload instead of HTML so any frontend (or the gateway)
 * can decide to show the setup screen for the very first run.
 */
@RestController
@RequiredArgsConstructor
public class LandingController {

    private final UserRepository userRepository;

    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> landing() {
        return ResponseEntity.ok(buildStatus());
    }

    /**
     * Alias endpoint used by the frontend to decide whether to show the first-admin setup page.
     * Returns the same payload as "/" so the UI can simply call /setup.
     */
    @GetMapping({"/setup", "/setup/status"})
    public ResponseEntity<Map<String, Object>> setupStatus() {
        return ResponseEntity.ok(buildStatus());
    }

    private Map<String, Object> buildStatus() {
        long adminCount = userRepository.findAll().stream()
                .filter(user -> user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN))
                .count();

        boolean needsSetup = adminCount == 0;

        return Map.of(
                "service", "logcollector",
                "needsSetup", needsSetup,
                "adminCount", adminCount,
                "setupEndpoint", "/api/setup/check",
                "createAdminEndpoint", "/api/setup/create-admin",
                "authEndpoint", "/api/auth/login",
                "registerEndpoint", "/api/auth/register",
                "gatewaySetupHint", "Call /setup or /api/setup/check; if needsSetup=true then POST /api/setup/create-admin"
        );
    }
}

