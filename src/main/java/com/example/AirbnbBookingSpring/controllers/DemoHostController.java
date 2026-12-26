package com.example.AirbnbBookingSpring.controllers;

import com.example.AirbnbBookingSpring.models.Airbnb;
import com.example.AirbnbBookingSpring.repositories.writes.AirbnbWriteRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Local demonstration tools. Never enable the demo profile on a public deployment. */
@Profile("demo")
@ConditionalOnProperty(name = "app.demo.host-enabled", havingValue = "true", matchIfMissing = true)
@RestController
@RequestMapping("/api/v1/host/listings")
@RequiredArgsConstructor
public class DemoHostController {
    private final AirbnbWriteRepository listings;

    public record ListingRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 150) String location,
            @NotBlank @Size(max = 1000) String description,
            @NotNull @Min(1) @Max(1000000) Long pricePerNight,
            @NotNull @Min(1) @Max(100) Integer maxGuests,
            @NotBlank @Pattern(regexp = "Coastal|Design Icons|Historic Riads|Villas|Cabins|Cave Homes|Countryside|Islands|Desert") String category,
            @NotBlank @Pattern(regexp = "coast|cabin|desert|santorini|pool-villa|garden|resort|interior|coastal-house|hotel|villa-view|lodge|alpine") String imageKey) {}

    @GetMapping
    public List<ListingController.Listing> all() {
        return listings.findAll(org.springframework.data.domain.Sort.by("id")).stream()
                .map(ListingController.Listing::from).toList();
    }

    @PostMapping
    @Transactional
    public ListingController.Listing create(@Valid @RequestBody ListingRequest request) {
        return ListingController.Listing.from(listings.save(apply(new Airbnb(), request)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ListingController.Listing update(@PathVariable Long id, @Valid @RequestBody ListingRequest request) {
        Airbnb listing = listings.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        return ListingController.Listing.from(listings.save(apply(listing, request)));
    }

    private Airbnb apply(Airbnb listing, ListingRequest request) {
        listing.setName(request.name().trim());
        listing.setLocation(request.location().trim());
        listing.setDescription(request.description().trim());
        listing.setPricePerNight(request.pricePerNight());
        listing.setMaxGuests(request.maxGuests());
        listing.setCategory(request.category());
        listing.setImageKey(request.imageKey());
        return listing;
    }
}
