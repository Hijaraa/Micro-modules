package com.safeops.logcollector.service;

import com.safeops.logcollector.respository.UserRepository;
import com.safeops.logcollector.model.User;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Security service for setup process
 * 
 * Provides:
 * - Rate limiting for setup attempts
 * - IP-based tracking
 * - Setup attempt logging
 * - Security validations
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SetupSecurityService {

    private final UserRepository userRepository;

    // Track setup attempts by IP (in-memory, cleared on restart)
    // In production, use Redis or database for persistence
    private final Map<String, SetupAttempt> setupAttempts = new ConcurrentHashMap<>();

    // Maximum setup attempts per IP
    private static final int MAX_ATTEMPTS_PER_IP = 5;
    
    // Time window for rate limiting (minutes)
    private static final int RATE_LIMIT_WINDOW_MINUTES = 60;
    
    // Minimum time between attempts (seconds)
    private static final int MIN_TIME_BETWEEN_ATTEMPTS_SECONDS = 10;

    /**
     * Check if setup is allowed for this request
     * 
     * Security checks:
     * 1. No admin must exist
     * 2. Rate limiting per IP
     * 3. Time-based throttling
     */
    public SetupCheckResult checkSetupAllowed(HttpServletRequest request) {
        // Check if admin already exists
        long adminCount = userRepository.findAll().stream()
                .filter(user -> user.getRoles() != null && user.getRoles().contains(User.Role.ADMIN))
                .count();

        if (adminCount > 0) {
            return SetupCheckResult.denied("Admin account already exists. Setup is no longer available.");
        }

        String clientIp = getClientIp(request);
        SetupAttempt attempt = setupAttempts.get(clientIp);

        // Check rate limiting
        if (attempt != null) {
            long minutesSinceFirstAttempt = ChronoUnit.MINUTES.between(
                    attempt.getFirstAttempt(), 
                    LocalDateTime.now()
            );

            // Reset if outside time window
            if (minutesSinceFirstAttempt > RATE_LIMIT_WINDOW_MINUTES) {
                setupAttempts.remove(clientIp);
                attempt = null;
            } else {
                // Check if max attempts reached
                if (attempt.getAttemptCount() >= MAX_ATTEMPTS_PER_IP) {
                    long remainingMinutes = RATE_LIMIT_WINDOW_MINUTES - minutesSinceFirstAttempt;
                    return SetupCheckResult.rateLimited(
                            String.format("Too many setup attempts. Please try again in %d minutes.", remainingMinutes)
                    );
                }

                // Check minimum time between attempts
                if (attempt.getLastAttempt() != null) {
                    long secondsSinceLastAttempt = ChronoUnit.SECONDS.between(
                            attempt.getLastAttempt(),
                            LocalDateTime.now()
                    );
                    if (secondsSinceLastAttempt < MIN_TIME_BETWEEN_ATTEMPTS_SECONDS) {
                        long remainingSeconds = MIN_TIME_BETWEEN_ATTEMPTS_SECONDS - secondsSinceLastAttempt;
                        return SetupCheckResult.rateLimited(
                                String.format("Please wait %d seconds before trying again.", remainingSeconds)
                        );
                    }
                }
            }
        }

        return SetupCheckResult.allowed();
    }

    /**
     * Record a setup attempt
     */
    public void recordSetupAttempt(HttpServletRequest request, boolean success) {
        String clientIp = getClientIp(request);
        
        SetupAttempt attempt = setupAttempts.computeIfAbsent(
                clientIp,
                k -> new SetupAttempt(LocalDateTime.now())
        );

        attempt.incrementAttempt();
        attempt.setLastAttempt(LocalDateTime.now());
        attempt.setSuccess(success);

        if (success) {
            // Clear successful setup attempts
            setupAttempts.remove(clientIp);
            log.info("Setup completed successfully from IP: {}", clientIp);
        } else {
            log.warn("Setup attempt failed from IP: {} (attempt {}/{})", 
                    clientIp, attempt.getAttemptCount(), MAX_ATTEMPTS_PER_IP);
        }
    }

    /**
     * Validate password strength
     */
    public PasswordValidationResult validatePassword(String password) {
        if (password == null || password.length() < 8) {
            return PasswordValidationResult.invalid("Password must be at least 8 characters");
        }

        boolean hasUpper = password.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = password.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        boolean hasSpecial = password.chars().anyMatch(ch -> "!@#$%^&*()_+-=[]{}|;:,.<>?".indexOf(ch) >= 0);

        int strength = 0;
        if (hasUpper) strength++;
        if (hasLower) strength++;
        if (hasDigit) strength++;
        if (hasSpecial) strength++;
        if (password.length() >= 12) strength++;

        if (strength < 3) {
            return PasswordValidationResult.weak("Password is too weak. Use uppercase, lowercase, numbers, and special characters.");
        }

        return PasswordValidationResult.valid(strength);
    }

    /**
     * Extract client IP address from request
     * Priority: X-Client-IP > X-Forwarded-For > X-Real-IP > Remote Address
     * Normalizes IPv6 localhost to IPv4 for better readability
     */
    private String getClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        String ip = null;

        // Priority 1: X-Client-IP (highest priority - sent by client/frontend with public IP)
        String clientIp = request.getHeader("X-Client-IP");
        if (clientIp != null && !clientIp.isEmpty() && !"unknown".equalsIgnoreCase(clientIp)) {
            ip = clientIp.trim();
        }

        // Priority 2: X-Forwarded-For (most common in proxied environments)
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isEmpty() && !"unknown".equalsIgnoreCase(forwardedFor)) {
                // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
                // Take the first one (original client IP)
                if (forwardedFor.contains(",")) {
                    ip = forwardedFor.split(",")[0].trim();
                } else {
                    ip = forwardedFor.trim();
                }
            }
        }

        // Priority 3: X-Real-IP
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isEmpty() && !"unknown".equalsIgnoreCase(realIp)) {
                ip = realIp.trim();
            }
        }

        // Priority 4: Fall back to remote address
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }

        // Normalize IPv6 localhost to IPv4 for better readability
        if (ip != null) {
            ip = normalizeLocalhost(ip);
        }

        return ip != null && !ip.isEmpty() ? ip : "unknown";
    }

    /**
     * Normalize localhost addresses for better readability
     * Converts IPv6 localhost (0:0:0:0:0:0:0:1 or ::1) to IPv4 (127.0.0.1)
     */
    private String normalizeLocalhost(String ip) {
        if (ip == null) {
            return ip;
        }
        
        // Normalize IPv6 localhost variants to IPv4
        if (ip.equals("0:0:0:0:0:0:0:1") || ip.equals("::1") || ip.equals("[::1]")) {
            return "127.0.0.1";
        }
        
        // Remove brackets from IPv6 addresses if present
        if (ip.startsWith("[") && ip.endsWith("]")) {
            return ip.substring(1, ip.length() - 1);
        }
        
        return ip;
    }

    /**
     * Setup attempt tracking
     */
    private static class SetupAttempt {
        private LocalDateTime firstAttempt;
        private LocalDateTime lastAttempt;
        private int attemptCount;
        private boolean success;

        public SetupAttempt(LocalDateTime firstAttempt) {
            this.firstAttempt = firstAttempt;
            this.lastAttempt = firstAttempt;
            this.attemptCount = 0;
            this.success = false;
        }

        public void incrementAttempt() {
            this.attemptCount++;
        }

        // Getters and setters
        public LocalDateTime getFirstAttempt() { return firstAttempt; }
        public LocalDateTime getLastAttempt() { return lastAttempt; }
        public void setLastAttempt(LocalDateTime lastAttempt) { this.lastAttempt = lastAttempt; }
        public int getAttemptCount() { return attemptCount; }
        public boolean isSuccess() { return success; }
        public void setSuccess(boolean success) { this.success = success; }
    }

    /**
     * Setup check result
     */
    public static class SetupCheckResult {
        private final boolean allowed;
        private final String reason;
        private final boolean rateLimited;

        private SetupCheckResult(boolean allowed, String reason, boolean rateLimited) {
            this.allowed = allowed;
            this.reason = reason;
            this.rateLimited = rateLimited;
        }

        public static SetupCheckResult allowed() {
            return new SetupCheckResult(true, null, false);
        }

        public static SetupCheckResult denied(String reason) {
            return new SetupCheckResult(false, reason, false);
        }

        public static SetupCheckResult rateLimited(String reason) {
            return new SetupCheckResult(false, reason, true);
        }

        public boolean isAllowed() { return allowed; }
        public String getReason() { return reason; }
        public boolean isRateLimited() { return rateLimited; }
    }

    /**
     * Password validation result
     */
    public static class PasswordValidationResult {
        private final boolean valid;
        private final String message;
        private final int strength;

        private PasswordValidationResult(boolean valid, String message, int strength) {
            this.valid = valid;
            this.message = message;
            this.strength = strength;
        }

        public static PasswordValidationResult valid(int strength) {
            return new PasswordValidationResult(true, null, strength);
        }

        public static PasswordValidationResult invalid(String message) {
            return new PasswordValidationResult(false, message, 0);
        }

        public static PasswordValidationResult weak(String message) {
            return new PasswordValidationResult(false, message, 2);
        }

        public boolean isValid() { return valid; }
        public String getMessage() { return message; }
        public int getStrength() { return strength; }
    }
}


