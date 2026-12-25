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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BookingServiceTest {
    private final BookingWriteRepository bookings = mock(BookingWriteRepository.class);
    private final AvailabilityWriteRepository availability = mock(AvailabilityWriteRepository.class);
    private final AirbnbWriteRepository listings = mock(AirbnbWriteRepository.class);
    private final ConcurrencyControlStrategy locks = mock(ConcurrencyControlStrategy.class);
    private final RedisWriteRepository cache = mock(RedisWriteRepository.class);
    private final SagaEventPublisher events = mock(SagaEventPublisher.class);
    private final BookingService service = new BookingService(bookings, availability, listings, locks, cache, events);

    @AfterEach
    void clearSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationUtils.triggerAfterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK);
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void reservesNightsAndReleasesLockAfterCommit() {
        LocalDate start = LocalDate.now().plusDays(10);
        CreateBookingRequest request = new CreateBookingRequest();
        request.setAirbnbId(1L);
        request.setUserId(2L);
        request.setCheckInDate(start);
        request.setCheckOutDate(start.plusDays(2));
        when(listings.findByIdWithLock(1L)).thenReturn(Optional.of(Airbnb.builder().id(1L).pricePerNight(100L).build()));
        var lock = mock(ConcurrencyControlStrategy.AvailabilityLock.class);
        when(locks.lockAndCheckAvailability(1L, start, start.plusDays(2), 2L)).thenReturn(lock);
        when(lock.availabilities()).thenReturn(List.of());
        when(bookings.save(any())).thenAnswer(call -> {
            Booking booking = call.getArgument(0);
            booking.setId(3L);
            return booking;
        });

        TransactionSynchronizationManager.initSynchronization();
        Booking booking = service.createBooking(request);
        assertEquals(200, booking.getTotalPrice());
        assertEquals(Booking.BookingStatus.PENDING, booking.getBookingStatus());
        verify(availability).saveAll(argThat(rows -> {
            var list = (List<Availability>) rows;
            return list.size() == 2 && list.get(0).getDate().equals(start)
                    && list.get(1).getDate().equals(start.plusDays(1))
                    && list.stream().allMatch(row -> Long.valueOf(3).equals(row.getBookingId()));
        }));
        verifyNoInteractions(cache);
        verify(events).publishEvent(eq("BOOKING_CREATED"), eq("CREATE_BOOKING"), anyMap());
        verify(lock, never()).close();
        TransactionSynchronizationUtils.triggerAfterCommit();
        TransactionSynchronizationUtils.triggerAfterCompletion(TransactionSynchronization.STATUS_COMMITTED);
        TransactionSynchronizationManager.clearSynchronization();
        verify(cache).writeBookingReadModel(booking);
        verify(lock).close();
    }

    @Test
    void rejectsEmptyAndPastDateRangesBeforeAccessingStorage() {
        CreateBookingRequest request = new CreateBookingRequest();
        request.setAirbnbId(1L);
        request.setUserId(2L);
        request.setCheckInDate(LocalDate.now().plusDays(1));
        request.setCheckOutDate(request.getCheckInDate());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.createBooking(request)).getStatusCode());
        request.setCheckInDate(LocalDate.now().minusDays(2));
        request.setCheckOutDate(LocalDate.now().minusDays(1));
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.createBooking(request)).getStatusCode());
        verifyNoInteractions(listings, bookings, availability, locks);
    }

    @Test
    void updateQueuesTransitionForMatchingBookingOnly() {
        Booking booking = Booking.builder().id(3L).airbnbId(1L).idempotencyKey("key")
                .bookingStatus(Booking.BookingStatus.PENDING).checkInDate(LocalDate.now())
                .checkOutDate(LocalDate.now().plusDays(1)).build();
        when(bookings.findByIdForUpdate(3L)).thenReturn(Optional.of(booking));
        UpdateBookingRequest request = new UpdateBookingRequest();
        request.setId(3L);
        request.setIdempotencyKey("wrong");
        request.setBookingStatus(Booking.BookingStatus.CONFIRMED);
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> service.updateBooking(request)).getStatusCode());
        verifyNoInteractions(events);
        request.setIdempotencyKey("key");
        assertSame(booking, service.updateBooking(request));
        verify(events).publishEvent(eq("BOOKING_CONFIRM_REQUESTED"), eq("CONFIRM_BOOKING"), anyMap());
        assertEquals(Booking.BookingStatus.PENDING, booking.getBookingStatus());
    }
}
