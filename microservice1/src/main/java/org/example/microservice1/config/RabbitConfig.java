package org.example.microservice1.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
@Configuration
public class RabbitConfig {

    @Bean
    public Jackson2JsonMessageConverter jackson2JsonMessageConverter() {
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
    public Queue queueToParse() {
        return QueueBuilder.durable("logs.to.parse").ttl(3600000).maxLength(10000).build();
    }

    @Bean
    public Queue queueParsed() {
        return QueueBuilder.durable("logs.parsed").ttl(3600000).maxLength(10000).build();
    }

    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable("logs.dlq").build();
    }

    @Bean
    public DirectExchange parsedExchange() {
        return new DirectExchange("parsed.exchange");
    }

    @Bean
    public Binding bindParsed() {
        return BindingBuilder.bind(queueParsed())
                .to(parsedExchange())
                .with("parsed.routing.key");
    }
}
