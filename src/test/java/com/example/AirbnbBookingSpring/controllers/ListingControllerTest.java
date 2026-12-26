package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.models.Airbnb;
import com.example.AirbnbBookingSpring.repositories.writes.AirbnbWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ListingControllerTest {
    private final AirbnbWriteRepository listings = mock(AirbnbWriteRepository.class);
    private final AvailabilityWriteRepository availability = mock(AvailabilityWriteRepository.class);
    private final ListingController controller = new ListingController(listings, availability);

    @Test
    void filtersPetFriendlyStaysAndReturnsEditorialDetails() {
        Airbnb friendly = Airbnb.builder().id(1L).name("Terrace").location("Santorini, Greece")
                .pricePerNight(420L).maxGuests(4).petsAllowed(true).rating(4.96).badge("Guest Favorite").build();
        Airbnb other = Airbnb.builder().id(2L).name("Cabin").location("Greece")
                .pricePerNight(120L).maxGuests(2).petsAllowed(false).build();
        when(listings.findAll(Sort.by("id"))).thenReturn(List.of(friendly, other));
        var results = controller.search("Greece", null, null, 2, true);
        assertEquals(1, results.size());
        assertEquals("Terrace", results.get(0).name());
        assertEquals(4.96, results.get(0).rating());
        assertEquals("Guest Favorite", results.get(0).badge());
    }

    @Test
    void rejectsIncompleteOrPastDates() {
        assertThrows(ResponseStatusException.class, () -> controller.search(null, LocalDate.now(), null, null, null));
        assertThrows(ResponseStatusException.class, () -> controller.search(null, LocalDate.now().minusDays(1),
                LocalDate.now().plusDays(1), null, null));
        assertThrows(ResponseStatusException.class, () -> controller.search(null, null, null, 0, null));
    }
}
