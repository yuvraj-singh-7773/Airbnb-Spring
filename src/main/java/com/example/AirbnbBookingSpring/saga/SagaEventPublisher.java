package com.example.AirbnbBookingSpring.saga;

import com.example.AirbnbBookingSpring.outbox.OutboxEvent;
import com.example.AirbnbBookingSpring.outbox.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class SagaEventPublisher {
    public static final String SAGA_QUEUE = "saga:events";
    private final OutboxEventRepository outbox;
    private final ObjectMapper objectMapper;

    // The event must be saved in the same transaction as the business change.
    @Transactional(propagation = Propagation.MANDATORY)
    public void publishEvent(String eventType, String step, Map<String, Object> payload) {
        String id = UUID.randomUUID().toString();
        SagaEvent event = SagaEvent.builder()
                .sagaId(id)
                .eventType(eventType)
                .step(step)
                .payload(payload)
                .timestamp(LocalDateTime.now())
                .status(SagaEvent.SagaStatus.PENDING.name())
                .build();
        outbox.save(new OutboxEvent(id, objectMapper.writeValueAsString(event), Instant.now()));
    }
}
