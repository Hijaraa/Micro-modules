package org.example.microservice1.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * RabbitMQ Configuration for microservice1
 * 
 * This configuration:
 * 1. Creates queues for receiving logs from logcollector and publishing parsed results
 * 2. Creates exchanges and binds queues to them
 * 3. Configures message converters for JSON serialization
 */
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
        template.setMandatory(true); // Return message if unroutable
        return template;
    }

    // ========== QUEUES ==========

    /**
     * Queue to receive logs from logcollector for parsing
     * This queue is bound to logs.exchange with routing key "logs.collected.#"
     */
    @Bean
    public Queue queueToParse() {
        return QueueBuilder.durable("logs.to.parse")
                .withArgument("x-message-ttl", 3600000) // 1 hour TTL
                .withArgument("x-max-length", 10000)      // Max 10k messages
                .build();
    }

    /**
     * Queue to publish parsed logs (for ReportGenerator or other consumers)
     */
    @Bean
    public Queue queueParsed() {
        return QueueBuilder.durable("logs.parsed")
                .withArgument("x-message-ttl", 3600000)
                .withArgument("x-max-length", 10000)
                .build();
    }

    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable("logs.dlq").build();
    }

    // ========== EXCHANGES ==========

    /**
     * Exchange for receiving logs from logcollector
     * This must match the exchange used by logcollector: "logs.exchange"
     */
    @Bean
    public TopicExchange logsExchange() {
        return ExchangeBuilder.topicExchange("logs.exchange")
                .durable(true)
                .build();
    }

    /**
     * Exchange for publishing parsed logs
     */
    @Bean
    public DirectExchange parsedExchange() {
        return ExchangeBuilder.directExchange("parsed.exchange")
                .durable(true)
                .build();
    }

    // ========== BINDINGS ==========

    /**
     * Bind logs.to.parse queue to logs.exchange
     * Routing key "logs.collected.#" matches messages sent by logcollector
     * with routing keys like "logs.collected.github", "logs.collected.gitlab", etc.
     */
    @Bean
    public Binding bindLogsToParse() {
        return BindingBuilder
                .bind(queueToParse())
                .to(logsExchange())
                .with("logs.collected.#");
    }

    /**
     * Bind logs.parsed queue to parsed.exchange
     */
    @Bean
    public Binding bindParsed() {
        return BindingBuilder.bind(queueParsed())
                .to(parsedExchange())
                .with("parsed.routing.key");
    }
}
