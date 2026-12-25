package com.example.AirbnbBookingSpring.service.handler;

import com.example.AirbnbBookingSpring.models.Booking;
import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.BookingWriteRepository;
import com.example.AirbnbBookingSpring.saga.SagaEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AvailabilityEventHandler {
    private final AvailabilityWriteRepository availabilityWriteRepository;
    private final BookingWriteRepository bookingWriteRepository;

    @Transactional
    public void handleBookingConfirmed(SagaEvent event) {
        Long bookingId = Long.valueOf(event.getPayload().get("bookingId").toString());
        Booking booking = bookingWriteRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalStateException("Booking not found"));
        if (booking.getBookingStatus() != Booking.BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Booking is not confirmed");
        }
        // Nights are reserved when the pending booking is created.
    }

    @Transactional
    public void handleBookingCancelled(SagaEvent event) {
        Long bookingId = Long.valueOf(event.getPayload().get("bookingId").toString());
        Booking booking = bookingWriteRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalStateException("Booking not found"));
        if (booking.getBookingStatus() != Booking.BookingStatus.CANCELLED) {
            throw new IllegalStateException("Booking is not cancelled");
        }
        availabilityWriteRepository.clearBooking(bookingId);
    }
}
