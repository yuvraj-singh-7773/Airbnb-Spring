package com.example.AirbnbBookingSpring.saga;

import com.example.AirbnbBookingSpring.outbox.OutboxDeliveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
@Slf4j
public class SagaEventConsumer {
    private final RedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;
    private final OutboxDeliveryService delivery;

    @Scheduled(fixedDelay = 500)
    public void consumeEvents() {
        String eventJson = redisTemplate.opsForList().leftPop(SagaEventPublisher.SAGA_QUEUE);
        if (eventJson == null) {
            return;
        }
        SagaEvent event;
        try {
            event = objectMapper.readValue(eventJson, SagaEvent.class);
            if (event.getSagaId() == null) {
                throw new IllegalArgumentException("Missing saga ID");
            }
        } catch (RuntimeException e) {
            log.error("Invalid saga message", e);
            redisTemplate.opsForList().rightPush("saga:failed", eventJson);
            return;
        }
        try {
            delivery.process(event.getSagaId());
        } catch (RuntimeException e) {
            log.error("Failed to process outbox event {}", event.getSagaId(), e);
            delivery.recordFailure(event.getSagaId(), e);
        }
    }
}
