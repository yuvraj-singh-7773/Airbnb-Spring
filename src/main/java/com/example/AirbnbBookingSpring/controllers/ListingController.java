package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.models.Airbnb;
import com.example.AirbnbBookingSpring.repositories.writes.AirbnbWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.AvailabilityWriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/listings")
@RequiredArgsConstructor
public class ListingController {
    private final AirbnbWriteRepository listings;
    private final AvailabilityWriteRepository availability;

    public record Listing(Long id, String name, String location, String description, Long pricePerNight,
                          String category, String imageKey, Integer maxGuests, Double rating, String badge, Boolean petsAllowed) {
        static Listing from(Airbnb listing) {
            return new Listing(listing.getId(), listing.getName(), listing.getLocation(), listing.getDescription(),
                    listing.getPricePerNight(), listing.getCategory(), listing.getImageKey(), listing.getMaxGuests(),
                    listing.getRating(), listing.getBadge(), listing.getPetsAllowed());
        }
    }

    @GetMapping
    public List<Listing> search(@RequestParam(required = false) String location,
                                @RequestParam(required = false) LocalDate checkIn,
                                @RequestParam(required = false) LocalDate checkOut,
                                @RequestParam(required = false) Integer guests,
                                @RequestParam(required = false) Boolean pets) {
        if ((checkIn == null) != (checkOut == null)
                || (checkIn != null && (checkIn.isBefore(LocalDate.now()) || !checkIn.isBefore(checkOut)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a valid future date range");
        }
        if (guests != null && guests < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Guests must be at least one");
        }
        String query = location == null ? "" : location.trim().toLowerCase(Locale.ROOT);
        return listings.findAll(Sort.by("id")).stream()
                .filter(l -> query.isEmpty() || (l.getLocation() != null && l.getLocation().toLowerCase(Locale.ROOT).contains(query)))
                .filter(l -> guests == null || l.getMaxGuests() == null || l.getMaxGuests() >= guests)
                .filter(l -> !Boolean.TRUE.equals(pets) || Boolean.TRUE.equals(l.getPetsAllowed()))
                .filter(l -> checkIn == null || availability.countByAirbnbIdAndDateBetweenAndBookingIdIsNotNull(
                        l.getId(), checkIn, checkOut.minusDays(1)) == 0)
                .map(Listing::from)
                .toList();
    }
}
