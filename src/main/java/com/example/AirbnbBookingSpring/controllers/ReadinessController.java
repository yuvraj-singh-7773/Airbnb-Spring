package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.outbox.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

/** Read-only readiness checks. Never expose credentials or booking data. */
@RestController
@RequiredArgsConstructor
public class ReadinessController {
    private final JdbcTemplate database;
    private final RedisTemplate<String, String> redisTemplate;
    private final OutboxEventRepository outbox;

    @Value("${spring.datasource.url}")
    private String databaseUrl;

    @GetMapping("/health/ready")
    public ResponseEntity<Map<String, Object>> ready() {
        boolean dbOk = false;
        boolean redisOk = false;
        boolean outboxOk = false;
        try {
            dbOk = Integer.valueOf(1).equals(database.queryForObject("select 1", Integer.class));
            outboxOk = outbox.countByFailedAtIsNotNull() == 0
                    && outbox.countByProcessedAtIsNullAndFailedAtIsNullAndCreatedAtBefore(
                            Instant.now().minusSeconds(180)) == 0;
        } catch (RuntimeException ignored) {
            // The response deliberately omits infrastructure error details.
        }
        try {
            redisOk = "PONG".equalsIgnoreCase(redisTemplate.execute(
                    (org.springframework.data.redis.core.RedisCallback<String>) connection -> connection.ping()));
        } catch (RuntimeException ignored) {
            // Redis may be restarting.
        }
        boolean ready = dbOk && redisOk && outboxOk;
        boolean persistent = databaseUrl.startsWith("jdbc:postgresql:") || databaseUrl.startsWith("jdbc:mysql:");
        return ResponseEntity.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("status", ready ? "UP" : "DOWN", "database", dbOk,
                        "redis", redisOk, "outbox", outboxOk, "persistent", persistent));
    }
}
