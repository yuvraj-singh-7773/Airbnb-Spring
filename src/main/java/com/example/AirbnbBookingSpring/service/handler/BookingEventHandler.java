package com.example.AirbnbBookingSpring.service.handler;

import com.example.AirbnbBookingSpring.models.Booking;
import com.example.AirbnbBookingSpring.repositories.reads.RedisWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.BookingWriteRepository;
import com.example.AirbnbBookingSpring.saga.SagaEvent;
import com.example.AirbnbBookingSpring.saga.SagaEventPublisher;
import com.example.AirbnbBookingSpring.service.AfterCommit;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookingEventHandler {
    private final BookingWriteRepository bookingWriteRepository;
    private final SagaEventPublisher sagaEventPublisher;
    private final RedisWriteRepository redisWriteRepository;

    @Transactional
    public void handleBookingConfirmRequested(SagaEvent event) {
        complete(event, Booking.BookingStatus.CONFIRMED, "BOOKING_CONFIRMED", "CONFIRM_BOOKING");
    }

    @Transactional
    public void handleBookingCancelRequested(SagaEvent event) {
        complete(event, Booking.BookingStatus.CANCELLED, "BOOKING_CANCELLED", "CANCEL_BOOKING");
    }

    private void complete(SagaEvent event, Booking.BookingStatus expected, String eventType, String step) {
        Long bookingId = Long.valueOf(event.getPayload().get("bookingId").toString());
        Booking booking = bookingWriteRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalStateException("Booking not found"));
        // Duplicate or superseded requests must not change a completed booking.
        if (booking.getBookingStatus() != Booking.BookingStatus.PENDING) {
            return;
        }
        booking.setBookingStatus(expected);
        bookingWriteRepository.save(booking);
        AfterCommit.run(() -> redisWriteRepository.writeBookingReadModel(booking));
        sagaEventPublisher.publishEvent(eventType, step, event.getPayload());
    }
}
