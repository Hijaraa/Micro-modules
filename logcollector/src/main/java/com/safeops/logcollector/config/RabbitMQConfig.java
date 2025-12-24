package com.safeops.logcollector.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.annotation.EnableRabbit;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * RabbitMQ Configuration for message queuing
 */
@Configuration
@EnableRabbit
public class RabbitMQConfig {

    @Value("${app.rabbitmq.queues.logs-to-parse:logs.to.parse}")
    private String logsToParse;

    @Value("${app.rabbitmq.queues.logs-parsed:logs.parsed}")
    private String logsParsed;

    @Value("${app.rabbitmq.queues.webhooks-received:webhooks.received}")
    private String webhooksReceived;

    @Value("${app.rabbitmq.exchanges.logs:logs.exchange}")
    private String logsExchange;

    @Value("${app.rabbitmq.exchanges.webhooks:webhooks.exchange}")
    private String webhooksExchange;

    // ========== QUEUES ==========

    @Bean
    public Queue logsToParseQueue() {
        return QueueBuilder.durable(logsToParse)
                .withArgument("x-message-ttl", 3600000) // 1 hour TTL
                .withArgument("x-max-length", 10000)    // Max 10k messages
                .build();
    }

    @Bean
    public Queue logsParsedQueue() {
        return QueueBuilder.durable(logsParsed)
                .withArgument("x-message-ttl", 3600000)
                // Align with existing queue definition to avoid PRECONDITION_FAILED
                .withArgument("x-max-length", 10000)
                .build();
    }

    @Bean
    public Queue webhooksReceivedQueue() {
        return QueueBuilder.durable(webhooksReceived)
                .withArgument("x-message-ttl", 7200000) // 2 hours TTL
                .withArgument("x-max-length", 5000)
                .build();
    }

    // Dead Letter Queue for failed messages
    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable("logs.dlq")
                .build();
    }

    // ========== EXCHANGES ==========

    @Bean
    public TopicExchange logsExchange() {
        return ExchangeBuilder.topicExchange(logsExchange)
                .durable(true)
                .build();
    }

    @Bean
    public TopicExchange webhooksExchange() {
        return ExchangeBuilder.topicExchange(webhooksExchange)
                .durable(true)
                .build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return ExchangeBuilder.directExchange("logs.dlx")
                .durable(true)
                .build();
    }

    // ========== BINDINGS ==========

    @Bean
    public Binding logsToParseBinding() {
        return BindingBuilder
                .bind(logsToParseQueue())
                .to(logsExchange())
                .with("logs.collected.#");
    }

    @Bean
    public Binding logsParsedBinding() {
        return BindingBuilder
                .bind(logsParsedQueue())
                .to(logsExchange())
                .with("logs.parsed.#");
    }

    @Bean
    public Binding webhooksReceivedBinding() {
        return BindingBuilder
                .bind(webhooksReceivedQueue())
                .to(webhooksExchange())
                .with("webhook.#");
    }

    @Bean
    public Binding deadLetterBinding() {
        return BindingBuilder
                .bind(deadLetterQueue())
                .to(deadLetterExchange())
                .with("failed");
    }

    // ========== MESSAGE CONVERTER ==========

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter());
        template.setMandatory(true); // Return message if unroutable
        template.setChannelTransacted(false);

        // Confirm callbacks for message acknowledgment
        template.setConfirmCallback((correlationData, ack, cause) -> {
            if (!ack) {
                System.err.println("Message not acknowledged: " + cause);
            }
        });

        return template;
    }
}