package ma.projet.reportgeneratorservice.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

    @Value("${services.log-parser.url}")
    private String logParserUrl;

    @Value("${services.vuln-detector.url}")
    private String vulnDetectorUrl;

    @Value("${services.fix-suggester.url}")
    private String fixSuggesterUrl;

    @Value("${services.anomaly-detector.url}")
    private String anomalyDetectorUrl;

    @Bean
    public WebClient logParserWebClient() {
        return WebClient.builder()
                .baseUrl(logParserUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Bean
    public WebClient vulnDetectorWebClient() {
        return WebClient.builder()
                .baseUrl(vulnDetectorUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Bean
    public WebClient fixSuggesterWebClient() {
        return WebClient.builder()
                .baseUrl(fixSuggesterUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Bean
    public WebClient anomalyDetectorWebClient() {
        return WebClient.builder()
                .baseUrl(anomalyDetectorUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }
}