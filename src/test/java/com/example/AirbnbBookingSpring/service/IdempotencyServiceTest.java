package com.example.AirbnbBookingSpring.service;

import com.example.AirbnbBookingSpring.models.Booking;
import com.example.AirbnbBookingSpring.repositories.reads.RedisReadRepository;
import com.example.AirbnbBookingSpring.repositories.writes.BookingWriteRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IdempotencyServiceTest {
    @Test
    void checksDatabaseWhenCacheMisses() {
        var cache = mock(RedisReadRepository.class);
        var bookings = mock(BookingWriteRepository.class);
        var service = new IdempotencyService(cache, bookings);
        when(bookings.findByIdempotencyKey("used")).thenReturn(Optional.of(Booking.builder().id(1L).build()));
        assertTrue(service.isIdempotencyKeyUsed("used"));
        assertFalse(service.isIdempotencyKeyUsed("unused"));
        verify(bookings).findByIdempotencyKey("used");
    }
}
