package com.example.AirbnbBookingSpring.service;

import com.example.AirbnbBookingSpring.dtos.CreateBookingRequest;
import com.example.AirbnbBookingSpring.dtos.UpdateBookingRequest;
import com.example.AirbnbBookingSpring.models.Airbnb;
import com.example.AirbnbBookingSpring.models.Availability;
import com.example.AirbnbBookingSpring.models.Booking;
import com.example.AirbnbBookingSpring.repositories.reads.RedisWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.AirbnbWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.BookingWriteRepository;
import com.example.AirbnbBookingSpring.saga.SagaEventPublisher;
import com.example.AirbnbBookingSpring.service.concurrency.ConcurrencyControlStrategy;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService implements IBookingService {
    private final BookingWriteRepository bookingWriteRepository;
    private final AvailabilityWriteRepository availabilityWriteRepository;
    private final AirbnbWriteRepository airbnbWriteRepository;
    private final ConcurrencyControlStrategy concurrencyControlStrategy;
    private final RedisWriteRepository redisWriteRepository;
    private final SagaEventPublisher sagaEventPublisher;

    @Override
    @Transactional
    public Booking createBooking(CreateBookingRequest request) {
        if (request.getCheckInDate() == null || request.getCheckOutDate() == null
                || request.getAirbnbId() == null || request.getUserId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "All booking fields are required");
        }
        if (!request.getCheckInDate().isBefore(request.getCheckOutDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check-in must be before check-out");
        }
        if (request.getCheckInDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check-in must be today or in the future");
        }

        // The database row lock protects the reservation even if the Redis lease expires.
        Airbnb airbnb = airbnbWriteRepository.findByIdWithLock(request.getAirbnbId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Airbnb not found"));
        var lock = concurrencyControlStrategy.lockAndCheckAvailability(
                airbnb.getId(), request.getCheckInDate(), request.getCheckOutDate(), request.getUserId());
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                lock.close();
            }
        });

        long nights = ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        Booking booking = bookingWriteRepository.save(Booking.builder()
                .airbnbId(airbnb.getId())
                .userId(request.getUserId())
                .totalPrice(airbnb.getPricePerNight() * (double) nights)
                .idempotencyKey(UUID.randomUUID().toString())
                .bookingStatus(Booking.BookingStatus.PENDING)
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .build());

        Map<LocalDate, Availability> existing = lock.availabilities().stream()
                .collect(Collectors.toMap(Availability::getDate, Function.identity()));
        var reserved = new ArrayList<Availability>();
        for (LocalDate date = request.getCheckInDate(); date.isBefore(request.getCheckOutDate()); date = date.plusDays(1)) {
            Availability availability = existing.get(date);
            if (availability == null) {
                availability = Availability.builder().airbnbId(airbnb.getId()).date(date).build();
            }
            availability.setBookingId(booking.getId());
            reserved.add(availability);
        }
        availabilityWriteRepository.saveAll(reserved);
        sagaEventPublisher.publishEvent("BOOKING_CREATED", "CREATE_BOOKING",
                Map.of("bookingId", booking.getId(), "airbnbId", airbnb.getId()));
        AfterCommit.run(() -> redisWriteRepository.writeBookingReadModel(booking));
        return booking;
    }

    @Override
    @Transactional
    public Booking updateBooking(UpdateBookingRequest request) {
        if (request.getId() == null || request.getIdempotencyKey() == null || request.getBookingStatus() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "All update fields are required");
        }
        Booking booking = bookingWriteRepository.findByIdForUpdate(request.getId())
                .filter(b -> request.getIdempotencyKey().equals(b.getIdempotencyKey()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (booking.getBookingStatus() != Booking.BookingStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking is not pending");
        }
        String eventType;
        String step;
        if (request.getBookingStatus() == Booking.BookingStatus.CONFIRMED) {
            eventType = "BOOKING_CONFIRM_REQUESTED";
            step = "CONFIRM_BOOKING";
        } else if (request.getBookingStatus() == Booking.BookingStatus.CANCELLED) {
            eventType = "BOOKING_CANCEL_REQUESTED";
            step = "CANCEL_BOOKING";
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be confirmed or cancelled");
        }
        var payload = Map.<String, Object>of("bookingId", booking.getId(), "airbnbId", booking.getAirbnbId(),
                "checkInDate", booking.getCheckInDate().toString(), "checkOutDate", booking.getCheckOutDate().toString());
        // The consumer applies the requested transition after this transaction commits.
        sagaEventPublisher.publishEvent(eventType, step, payload);
        return booking;
    }
}
