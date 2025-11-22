package com.safeops.api_gateway;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class ApiGatewayApplication {

	public static void main(String[] args) {
		SpringApplication.run(ApiGatewayApplication.class, args);
	}


    @Bean
    public CommandLineRunner commandLineRunner() {
        return args -> {
            System.out.println("############ APPLICATION STARTED ############");
        };
    }
}
