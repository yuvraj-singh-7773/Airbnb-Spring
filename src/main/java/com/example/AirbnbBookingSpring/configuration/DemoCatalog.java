package com.example.AirbnbBookingSpring.configuration;

import com.example.AirbnbBookingSpring.models.Airbnb;
import com.example.AirbnbBookingSpring.models.User;
import com.example.AirbnbBookingSpring.repositories.writes.AirbnbWriteRepository;
import com.example.AirbnbBookingSpring.repositories.writes.UserWriteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@Profile("demo")
@RequiredArgsConstructor
public class DemoCatalog implements ApplicationRunner {
    // Keep the original seed key so existing demo bookings retain their guest.
    public static final String GUEST_EMAIL = "guest@stayfield.example";

    private final AirbnbWriteRepository listings;
    private final UserWriteRepository users;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<Airbnb> samples = List.of(
                Airbnb.builder().name("Villa Bellavista").location("Amalfi Coast, Italy")
                        .description("A sun-drenched coastal villa with a private infinity pool and sweeping Mediterranean views.")
                        .pricePerNight(285L).category("Coastal").imageKey("coast").maxGuests(6).build(),
                Airbnb.builder().name("Hemlock A-Frame").location("Mount Hood, Oregon")
                        .description("A secluded cedar cabin tucked into the pines, with a glowing fireplace and forest views.")
                        .pricePerNight(195L).category("Cabins").imageKey("cabin").maxGuests(4).build(),
                Airbnb.builder().name("Desert Sol House").location("Joshua Tree, California")
                        .description("A peaceful desert hideaway with sculptural architecture and a private plunge pool.")
                        .pricePerNight(245L).category("Desert").imageKey("desert").maxGuests(4).build()
        );
        for (Airbnb sample : samples) {
            if (listings.findByNameAndLocation(sample.getName(), sample.getLocation()).isEmpty()) {
                listings.save(sample);
            }
        }
        if (users.findByEmail(GUEST_EMAIL).isEmpty()) {
            users.save(User.builder().name("Roamora Demo Guest").email(GUEST_EMAIL).build());
        }
    }
}
