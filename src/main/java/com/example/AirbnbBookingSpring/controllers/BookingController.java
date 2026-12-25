package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.dtos.CreateBookingRequest;
import com.example.AirbnbBookingSpring.dtos.UpdateBookingRequest;
import com.example.AirbnbBookingSpring.models.Booking;
import com.example.AirbnbBookingSpring.service.IBookingService;
import jakarta.validation.Valid;
import com.example.AirbnbBookingSpring.repositories.writes.BookingWriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import com.example.AirbnbBookingSpring.configuration.DemoCatalog;
import com.example.AirbnbBookingSpring.repositories.writes.UserWriteRepository;
import java.time.temporal.ChronoUnit;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {
    private final IBookingService bookingService;
    private final BookingWriteRepository bookingRepository;
    private final UserWriteRepository userRepository;

    @Value("${app.demo.public-mode:false}")
    private boolean publicDemo;

    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBooking(@PathVariable Long id, @RequestHeader("X-Booking-Key") String key) {
        Booking booking = bookingRepository.findByIdAndIdempotencyKey(id, key)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(booking);
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(@Valid @RequestBody CreateBookingRequest request) {
        if (publicDemo) {
            var guest = userRepository.findByEmail(DemoCatalog.GUEST_EMAIL)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Demo guest unavailable"));
            if (!guest.getId().equals(request.getUserId()) || request.getCheckInDate() == null
                    || request.getCheckOutDate() == null
                    || ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate()) > 30) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid demo guest or stay exceeds 30 nights");
            }
        }
        return ResponseEntity.ok(bookingService.createBooking(request));
    }

    @PutMapping
    public ResponseEntity<Booking> updateBooking(@Valid @RequestBody UpdateBookingRequest request) {
        return ResponseEntity.ok(bookingService.updateBooking(request));
    }
}
