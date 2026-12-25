package com.example.AirbnbBookingSpring.saga;

import com.example.AirbnbBookingSpring.service.AfterCommit;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class SagaEventPublisher {
    public static final String SAGA_QUEUE = "saga:events";
    private final RedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;

    public void publishEvent(String eventType, String step, Map<String, Object> payload) {
        SagaEvent event = SagaEvent.builder()
                .sagaId(UUID.randomUUID().toString())
                .eventType(eventType)
                .step(step)
                .payload(payload)
                .timestamp(LocalDateTime.now())
                .status(SagaEvent.SagaStatus.PENDING.name())
                .build();
        String eventJson = objectMapper.writeValueAsString(event);
        AfterCommit.run(() -> redisTemplate.opsForList().rightPush(SAGA_QUEUE, eventJson));
    }
}
