package com.example.AirbnbBookingSpring.service.concurrency;

import com.example.AirbnbBookingSpring.models.Availability;

import java.time.LocalDate;
import java.util.List;

public interface ConcurrencyControlStrategy {
    AvailabilityLock lockAndCheckAvailability(Long airbnbId, LocalDate checkInDate, LocalDate checkOutDate, Long userId);

    interface AvailabilityLock extends AutoCloseable {
        List<Availability> availabilities();
        @Override
        void close();
    }
}
