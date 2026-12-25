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

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {
    private final IBookingService bookingService;
    private final BookingWriteRepository bookingRepository;

    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBooking(@PathVariable Long id, @RequestHeader("X-Booking-Key") String key) {
        Booking booking = bookingRepository.findByIdAndIdempotencyKey(id, key)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(booking);
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(@Valid @RequestBody CreateBookingRequest request) {
        return ResponseEntity.ok(bookingService.createBooking(request));
    }

    @PutMapping
    public ResponseEntity<Booking> updateBooking(@Valid @RequestBody UpdateBookingRequest request) {
        return ResponseEntity.ok(bookingService.updateBooking(request));
    }
}
