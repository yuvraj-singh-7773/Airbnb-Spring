package com.example.AirbnbBookingSpring.outbox;

import com.example.AirbnbBookingSpring.saga.SagaEventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
@Slf4j
public class OutboxRelay {
    private final OutboxEventRepository outbox;
    private final RedisTemplate<String, String> redisTemplate;

    @Scheduled(fixedDelay = 1000)
    @Transactional
    public void publishDueEvents() {
        Instant now = Instant.now();
        for (OutboxEvent event : outbox.findDueForUpdate(now, PageRequest.of(0, 100))) {
            try {
                redisTemplate.opsForList().rightPush(SagaEventPublisher.SAGA_QUEUE, event.getPayload());
                event.setLastPublishedAt(now);
                // Republish until the consumer records completion, including after a lost pop.
                event.setNextAttemptAt(now.plusSeconds(30));
            } catch (RuntimeException e) {
                log.warn("Could not publish outbox event {}", event.getId(), e);
                event.setNextAttemptAt(now.plusSeconds(5));
            }
        }
    }
}
