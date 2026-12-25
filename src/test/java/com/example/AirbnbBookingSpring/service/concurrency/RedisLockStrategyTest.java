package com.example.AirbnbBookingSpring.service.concurrency;

import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class RedisLockStrategyTest {
    @SuppressWarnings("unchecked")
    private final RedisTemplate<String, String> redis = mock(RedisTemplate.class);
    @SuppressWarnings("unchecked")
    private final ValueOperations<String, String> values = mock(ValueOperations.class);
    private final AvailabilityWriteRepository availability = mock(AvailabilityWriteRepository.class);
    private final RedisLockStrategy strategy = new RedisLockStrategy(redis, availability);
    private final LocalDate start = LocalDate.now().plusDays(10);

    RedisLockStrategyTest() {
        when(redis.opsForValue()).thenReturn(values);
    }

    @Test
    void rejectsAnExistingLockWithoutReadingAvailability() {
        when(values.setIfAbsent(eq("lock:availability:1"), anyString(), any(Duration.class))).thenReturn(false);
        assertThrows(ResponseStatusException.class,
                () -> strategy.lockAndCheckAvailability(1L, start, start.plusDays(2), 2L));
        verifyNoInteractions(availability);
    }

    @Test
    void releasesOwnedLockWhenAvailabilityCheckFails() {
        when(values.setIfAbsent(eq("lock:availability:1"), anyString(), any(Duration.class))).thenReturn(true);
        when(availability.countByAirbnbIdAndDateBetweenAndBookingIdIsNotNull(1L, start, start.plusDays(1)))
                .thenReturn(1L);
        assertThrows(ResponseStatusException.class,
                () -> strategy.lockAndCheckAvailability(1L, start, start.plusDays(2), 2L));
        verify(redis).execute(any(), eq(List.of("lock:availability:1")), anyString());
    }

    @Test
    void releasesUsingTokenComparison() {
        when(values.setIfAbsent(eq("lock:availability:1"), anyString(), any(Duration.class))).thenReturn(true);
        when(availability.findByAirbnbIdAndDateBetween(1L, start, start.plusDays(1))).thenReturn(List.of());
        var lock = strategy.lockAndCheckAvailability(1L, start, start.plusDays(2), 2L);
        var token = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(values).setIfAbsent(eq("lock:availability:1"), token.capture(), any(Duration.class));
        lock.close();
        verify(redis).execute(any(), eq(List.of("lock:availability:1")), eq(token.getValue()));
    }
}
