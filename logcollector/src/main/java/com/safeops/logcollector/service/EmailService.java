package com.safeops.logcollector.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.regex.Pattern;

/**
 * Service pour l'envoi d'emails
 *
 * EXPLICATION:
 * - Envoie des codes de vérification par email
 * - Utilise JavaMailSender (Spring Mail)
 * - Configuration dans application.yaml
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    // Pattern pour valider les emails
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$"
    );

    @Value("${app.mail.from:noreply@safeops.com}")
    private String configuredFromEmail;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.name:SafeOps LogMiner}")
    private String appName;

    /**
     * Obtient l'adresse email "from" valide
     * Priorité: app.mail.from > spring.mail.username > default
     */
    private String getFromEmail() {
        // Essayer app.mail.from d'abord
        if (StringUtils.hasText(configuredFromEmail) && isValidEmail(configuredFromEmail)) {
            return configuredFromEmail;
        }
        
        // Sinon essayer spring.mail.username
        if (StringUtils.hasText(mailUsername) && isValidEmail(mailUsername)) {
            return mailUsername;
        }
        
        // Sinon utiliser la valeur par défaut
        String defaultEmail = "noreply@safeops.com";
        log.warn("No valid 'from' email configured. Using default: {}", defaultEmail);
        log.warn("Please configure 'app.mail.from' or 'spring.mail.username' in application.yaml");
        return defaultEmail;
    }

    /**
     * Valide qu'une adresse email est valide
     */
    private boolean isValidEmail(String email) {
        return StringUtils.hasText(email) && EMAIL_PATTERN.matcher(email).matches();
    }

    /**
     * Envoie un code de vérification par email
     *
     * @param to      Email du destinataire
     * @param code    Code à 6 chiffres
     * @param type    Type de code (REGISTRATION, LOGIN, PASSWORD_RESET, ACCOUNT_CHANGE)
     */
    public void sendVerificationCode(String to, String code, com.safeops.logcollector.model.VerificationCode.CodeType type) {
        String fromEmail = getFromEmail();
        
        // Valider l'email du destinataire
        if (!isValidEmail(to)) {
            log.error("✗ Invalid recipient email address: {}", to);
            throw new IllegalArgumentException("Invalid recipient email address: " + to);
        }
        
        try {
            log.debug("Attempting to send verification code to: {} (type: {}) from: {}", to, type, fromEmail);
            
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(fromEmail);
            helper.setTo(to);
            
            String subject = getSubjectForType(type);
            String htmlBody = getHtmlBodyForType(type, code);
            
            helper.setSubject(subject);
            helper.setText(htmlBody, true); // true = HTML content

            mailSender.send(message);
            log.info("✓ Verification code sent successfully to: {} (type: {})", to, type);

        } catch (MessagingException e) {
            log.error("✗ Mail messaging error. Invalid email format. From: {}, To: {}", fromEmail, to, e);
            log.warn("EMAIL CONFIGURATION ERROR - Verification code for {} ({}): {}", to, type, code);
            log.warn("Please configure a valid 'app.mail.from' email address in application.yaml");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (org.springframework.mail.MailAuthenticationException e) {
            log.error("✗ Mail authentication failed. Check mail.username and mail.password in application.yaml", e);
            log.warn("EMAIL AUTHENTICATION ERROR - Verification code for {} ({}): {}", to, type, code);
            log.warn("Please configure mail.username and mail.password in application.yaml");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (org.springframework.mail.MailSendException e) {
            log.error("✗ Failed to send email to: {}. Check mail.host and mail.port in application.yaml", to, e);
            log.warn("EMAIL SEND ERROR - Verification code for {} ({}): {}", to, type, code);
            log.warn("Please check mail.host, mail.port, and network connectivity");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("✗ Unexpected error sending email to: {}", to, e);
            log.warn("EMAIL ERROR - Verification code for {} ({}): {}", to, type, code);
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        }
    }

    /**
     * Génère le sujet de l'email selon le type
     */
    private String getSubjectForType(com.safeops.logcollector.model.VerificationCode.CodeType type) {
        return switch (type) {
            case REGISTRATION -> appName + " - Verify Your Email";
            case LOGIN -> appName + " - Your Login Verification Code";
            case PASSWORD_RESET -> appName + " - Password Reset Code";
            case ACCOUNT_CHANGE -> appName + " - Account Change Verification Code";
        };
    }

    /**
     * Génère le corps HTML de l'email selon le type
     */
    private String getHtmlBodyForType(com.safeops.logcollector.model.VerificationCode.CodeType type, String code) {
        String title = switch (type) {
            case REGISTRATION -> "Verify Your Email Address";
            case LOGIN -> "Your Login Verification Code";
            case PASSWORD_RESET -> "Password Reset Code";
            case ACCOUNT_CHANGE -> "Account Change Verification Code";
        };
        
        String message = switch (type) {
            case REGISTRATION -> "Welcome to " + appName + "! Please verify your email address by entering the following code:";
            case LOGIN -> "You're signing in to " + appName + ". Use this verification code to complete your login:";
            case PASSWORD_RESET -> "You requested a password reset for " + appName + ". Use this code to reset your password:";
            case ACCOUNT_CHANGE -> "You're making changes to your " + appName + " account. Use this verification code to confirm the changes:";
        };
        
        String footer = switch (type) {
            case REGISTRATION -> "If you didn't create an account, please ignore this email.";
            case LOGIN -> "If you didn't request this code, please secure your account immediately.";
            case PASSWORD_RESET -> "If you didn't request this, please ignore this email.";
            case ACCOUNT_CHANGE -> "If you didn't request this code, please secure your account immediately.";
        };

        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>%s</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
                <table role="presentation" style="width: 100%%; border-collapse: collapse; background-color: #f5f5f5; padding: 20px;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 100%%; max-width: 600px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                                <!-- Header -->
                                <tr>
                                    <td style="background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); padding: 40px 30px; text-align: center;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">
                                            %s
                                        </h1>
                                    </td>
                                </tr>
                                
                                <!-- Content -->
                                <tr>
                                    <td style="padding: 40px 30px;">
                                        <p style="margin: 0 0 20px 0; color: #333333; font-size: 16px; line-height: 1.6;">
                                            %s
                                        </p>
                                        
                                        <!-- Code Box -->
                                        <div style="background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;">
                                            <p style="margin: 0 0 15px 0; color: #ffffff; font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">
                                                Verification Code
                                            </p>
                                            <p style="margin: 0; color: #ffffff; font-size: 42px; font-weight: 700; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                                %s
                                            </p>
                                        </div>
                                        
                                        <!-- Info Box -->
                                        <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 15px 20px; margin: 30px 0; border-radius: 4px;">
                                            <p style="margin: 0; color: #666666; font-size: 14px; line-height: 1.6;">
                                                <strong style="color: #333333;">⏱️ This code will expire in 10 minutes.</strong><br>
                                                For security reasons, please do not share this code with anyone.
                                            </p>
                                        </div>
                                        
                                        <p style="margin: 30px 0 0 0; color: #999999; font-size: 14px; line-height: 1.6; text-align: center;">
                                            %s
                                        </p>
                                    </td>
                                </tr>
                                
                                <!-- Footer -->
                                <tr>
                                    <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #e9ecef;">
                                        <p style="margin: 0; color: #999999; font-size: 12px; line-height: 1.6;">
                                            This is an automated message from <strong>%s</strong><br>
                                            Please do not reply to this email.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
            """.formatted(title, title, message, code, footer, appName);
    }

    /**
     * Send a custom HTML email
     *
     * @param to      Email du destinataire
     * @param subject Subject of the email
     * @param htmlBody HTML body of the email
     */
    public void sendHtmlEmail(String to, String subject, String htmlBody) {
        String fromEmail = getFromEmail();
        
        // Valider l'email du destinataire
        if (!isValidEmail(to)) {
            log.error("✗ Invalid recipient email address: {}", to);
            throw new IllegalArgumentException("Invalid recipient email address: " + to);
        }
        
        try {
            log.debug("Attempting to send HTML email to: {} from: {}", to, fromEmail);
            
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true); // true = HTML content

            mailSender.send(message);
            log.info("✓ HTML email sent successfully to: {} (subject: {})", to, subject);

        } catch (MessagingException e) {
            log.error("✗ Mail messaging error. Invalid email format. From: {}, To: {}", fromEmail, to, e);
            log.warn("EMAIL CONFIGURATION ERROR - Failed to send email to: {} (subject: {})", to, subject);
            log.warn("Please configure a valid 'app.mail.from' email address in application.yaml");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (org.springframework.mail.MailAuthenticationException e) {
            log.error("✗ Mail authentication failed. Check mail.username and mail.password in application.yaml", e);
            log.warn("EMAIL AUTHENTICATION ERROR - Failed to send email to: {} (subject: {})", to, subject);
            log.warn("Please configure mail.username and mail.password in application.yaml");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (org.springframework.mail.MailSendException e) {
            log.error("✗ Failed to send email to: {}. Check mail.host and mail.port in application.yaml", to, e);
            log.warn("EMAIL SEND ERROR - Failed to send email to: {} (subject: {})", to, subject);
            log.warn("Please check mail.host, mail.port, and network connectivity");
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("✗ Unexpected error sending email to: {}", to, e);
            log.warn("EMAIL ERROR - Failed to send email to: {} (subject: {})", to, subject);
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        }
    }
}

