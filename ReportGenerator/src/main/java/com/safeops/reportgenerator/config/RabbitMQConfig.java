package com.safeops.reportgenerator.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {
    
    @Value("${rabbitmq.queue.parsed}")
    private String queueName;
    
    @Value("${rabbitmq.exchange.parsed}")
    private String exchangeName;
    
    @Value("${rabbitmq.routing-key.parsed}")
    private String routingKey;
    
    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
    
    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory,
                                         Jackson2JsonMessageConverter converter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(converter);
        return template;
    }
    
    @Bean
    public Queue parsedLogQueue() {
        return QueueBuilder.durable(queueName)
            .ttl(86400000) // 24 hours
            .maxLength(10000)
            .build();
    }
    
    @Bean
    public DirectExchange parsedExchange() {
        return new DirectExchange(exchangeName);
    }
    
    @Bean
    public Binding bindParsed() {
        return BindingBuilder.bind(parsedLogQueue())
            .to(parsedExchange())
            .with(routingKey);
    }
}


