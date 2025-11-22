package ma.projet.reportgeneratorservice.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.entity.Report;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.File;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    /**
     * Send report email with PDF attachment
     */
    @Async
    public void sendReportEmail(List<String> recipients, Report report, String pdfPath) {
        log.info("Sending report email to {} recipients", recipients.size());

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(recipients.toArray(new String[0]));
            helper.setSubject("DevOps Security Report - " + report.getProjectName());

            String emailBody = buildEmailBody(report);
            helper.setText(emailBody, true);

            // Attach PDF
            if (pdfPath != null) {
                File pdfFile = new File(pdfPath);
                if (pdfFile.exists()) {
                    FileSystemResource file = new FileSystemResource(pdfFile);
                    helper.addAttachment("security-report.pdf", file);
                }
            }

            mailSender.send(message);
            log.info("Report email sent successfully");

        } catch (MessagingException e) {
            log.error("Failed to send report email", e);
        }
    }

    /**
     * Build HTML email body
     */
    private String buildEmailBody(Report report) {
        return String.format("""
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; }
                    .header { background: #3498db; color: white; padding: 20px; text-align: center; }
                    .content { padding: 20px; }
                    .metric { display: inline-block; margin: 10px; padding: 15px; background: #f8f9fa; border-radius: 8px; }
                    .metric-value { font-size: 24pt; font-weight: bold; color: #2c3e50; }
                    .metric-label { font-size: 10pt; color: #7f8c8d; }
                    .footer { background: #ecf0f1; padding: 15px; text-align: center; font-size: 10pt; color: #7f8c8d; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>DevOps Security Report</h1>
                    <p>%s</p>
                </div>
                <div class="content">
                    <h2>Summary</h2>
                    <p>The security scan for <strong>%s</strong> has been completed.</p>
                    
                    <div class="metric">
                        <div class="metric-value">%s</div>
                        <div class="metric-label">Security Score</div>
                    </div>
                    
                    <div class="metric">
                        <div class="metric-value">%d</div>
                        <div class="metric-label">Total Vulnerabilities</div>
                    </div>
                    
                    <div class="metric">
                        <div class="metric-value">%d</div>
                        <div class="metric-label">Critical Issues</div>
                    </div>
                    
                    <div class="metric">
                        <div class="metric-value">%d</div>
                        <div class="metric-label">Fixes Available</div>
                    </div>
                    
                    <p>Please find the detailed report attached as a PDF.</p>
                    
                    <h3>Immediate Actions Required:</h3>
                    <ul>
                        <li>Review all CRITICAL severity vulnerabilities</li>
                        <li>Apply automated fixes where available</li>
                        <li>Investigate detected anomalies</li>
                    </ul>
                </div>
                <div class="footer">
                    <p>This is an automated email from DevOps Security Scanner</p>
                    <p>© 2024 Security Team</p>
                </div>
            </body>
            </html>
            """,
                report.getScanDate(),
                report.getProjectName(),
                report.getSecurityScore(),
                report.getTotalVulnerabilities(),
                report.getCriticalCount(),
                report.getFixesAvailable()
        );
    }
}