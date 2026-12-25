package com.example.AirbnbBookingSpring.saga;

import com.example.AirbnbBookingSpring.service.handler.AvailabilityEventHandler;
import com.example.AirbnbBookingSpring.service.handler.BookingEventHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SagaEventProcessor {
    private final BookingEventHandler bookingEventHandler;
    private final AvailabilityEventHandler availabilityEventHandler;

    public void processEvent(SagaEvent event) {
        switch (event.getEventType()) {
            case "BOOKING_CREATED", "BOOKING_COMPENSATED" -> { }
            case "BOOKING_CONFIRM_REQUESTED" -> bookingEventHandler.handleBookingConfirmRequested(event);
            case "BOOKING_CONFIRMED" -> availabilityEventHandler.handleBookingConfirmed(event);
            case "BOOKING_CANCEL_REQUESTED" -> bookingEventHandler.handleBookingCancelRequested(event);
            case "BOOKING_CANCELLED" -> availabilityEventHandler.handleBookingCancelled(event);
            default -> throw new IllegalArgumentException("Unknown saga event: " + event.getEventType());
        }
    }
}
