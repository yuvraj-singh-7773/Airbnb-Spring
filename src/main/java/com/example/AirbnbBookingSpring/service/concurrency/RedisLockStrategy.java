package com.example.AirbnbBookingSpring.service.concurrency;

import com.example.AirbnbBookingSpring.models.Availability;
import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RedisLockStrategy implements ConcurrencyControlStrategy {
    private static final String LOCK_KEY_PREFIX = "lock:availability:";
    private static final Duration LOCK_TIMEOUT = Duration.ofMinutes(2);
    private static final DefaultRedisScript<Long> RELEASE_SCRIPT = new DefaultRedisScript<>(
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", Long.class);

    private final RedisTemplate<String, String> redisTemplate;
    private final AvailabilityWriteRepository availabilityWriteRepository;

    @Override
    public AvailabilityLock lockAndCheckAvailability(Long airbnbId, LocalDate checkInDate, LocalDate checkOutDate, Long userId) {
        // A listing-wide key also serializes requests with partially overlapping date ranges.
        String key = LOCK_KEY_PREFIX + airbnbId;
        String token = UUID.randomUUID().toString();
        if (!Boolean.TRUE.equals(redisTemplate.opsForValue().setIfAbsent(key, token, LOCK_TIMEOUT))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Airbnb is being booked. Please retry.");
        }
        try {
            if (availabilityWriteRepository.countByAirbnbIdAndDateBetweenAndBookingIdIsNotNull(
                    airbnbId, checkInDate, checkOutDate.minusDays(1)) > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Airbnb is unavailable for the requested dates");
            }
            List<Availability> dates = availabilityWriteRepository.findByAirbnbIdAndDateBetween(
                    airbnbId, checkInDate, checkOutDate.minusDays(1));
            return new AvailabilityLock() {
                @Override
                public List<Availability> availabilities() {
                    return dates;
                }

                @Override
                public void close() {
                    releaseLock(key, token);
                }
            };
        } catch (RuntimeException e) {
            releaseLock(key, token);
            throw e;
        }
    }

    private void releaseLock(String key, String token) {
        redisTemplate.execute(RELEASE_SCRIPT, List.of(key), token);
    }
}
