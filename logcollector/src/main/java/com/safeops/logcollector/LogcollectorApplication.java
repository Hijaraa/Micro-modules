package com.safeops.logcollector;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.web.reactive.WebFluxAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main Application Class
 * 
 * IMPORTANT: We exclude WebFluxAutoConfiguration to use Spring MVC (servlet-based) for REST controllers
 * while keeping WebFlux for WebClient (async HTTP client) usage.
 */
@SpringBootApplication(exclude = {WebFluxAutoConfiguration.class})
@EnableScheduling
public class LogcollectorApplication {

	public static void main(String[] args) {
		SpringApplication.run(LogcollectorApplication.class, args);
	}


    @Bean
    public CommandLineRunner commandLineRunner() {
        return args -> {
            System.out.println("############ APPLICATION STARTED ############");
        };
    }
}
