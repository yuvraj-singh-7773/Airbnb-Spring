package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.configuration.DemoCatalog;
import com.example.AirbnbBookingSpring.repositories.writes.UserWriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@Profile("demo")
@RestController
@RequestMapping("/api/v1/demo")
@RequiredArgsConstructor
public class DemoGuestController {
    private final UserWriteRepository users;

    public record Guest(Long id) {}

    @GetMapping("/guest")
    public Guest guest() {
        return users.findByEmail(DemoCatalog.GUEST_EMAIL)
                .map(user -> new Guest(user.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Demo guest is not ready"));
    }
}
