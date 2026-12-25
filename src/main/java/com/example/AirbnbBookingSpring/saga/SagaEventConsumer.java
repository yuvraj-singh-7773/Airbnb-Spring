package com.example.AirbnbBookingSpring.saga;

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
    private final SagaEventProcessor sagaEventProcessor;

    @Scheduled(fixedDelay = 500)
    public void consumeEvents() {
        String eventJson = redisTemplate.opsForList().leftPop(SagaEventPublisher.SAGA_QUEUE);
        if (eventJson == null) {
            return;
        }
        try {
            SagaEvent event = objectMapper.readValue(eventJson, SagaEvent.class);
            sagaEventProcessor.processEvent(event);
        } catch (Exception e) {
            log.error("Failed to process saga event", e);
            redisTemplate.opsForList().rightPush("saga:failed", eventJson);
        }
    }
}
