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
        // Fictional properties for the public demo. Photography is illustrative.
        List<Airbnb> curated = List.of(
                sample("Oia Cliffside Terrace", "Santorini, Greece", "A whitewashed terrace with an uninterrupted Aegean outlook and a private outdoor lounge.", 420, "Coastal", "santorini", 4, 4.96, "Guest Favorite", false),
                sample("Azure Courtyard Villa", "Paphos, Cyprus", "A light-filled pool villa with shaded outdoor dining and generous open-plan living.", 238, "Coastal", "pool-villa", 6, 4.91, "Architectural", true),
                sample("Casa do Farol", "Algarve, Portugal", "A contemporary coastal hideaway with a sun terrace and warm timber interiors.", 186, "Coastal", "coastal-house", 4, 4.89, "Guest Favorite", true),
                sample("Aegean Garden House", "Paros, Greece", "A secluded garden residence with a pool, restful bedrooms and a breezy courtyard.", 212, "Coastal", "garden", 4, 4.93, "Guest Favorite", false),
                sample("Atlas Courtyard Riad", "Marrakesh, Morocco", "An intimate courtyard retreat with sculptural arches and a peaceful shaded lounge.", 128, "Historic Riads", "interior", 4, 4.88, "Guest Favorite", false),
                sample("Form House", "Kyoto, Japan", "A minimal design residence with natural textures, quiet rooms and considered details.", 195, "Design Icons", "villa-view", 2, 4.95, "Architectural", false),
                sample("Pinewater Lodge", "Tyrol, Austria", "A timber lodge beside still water, with a fireplace and mountain views.", 164, "Cabins", "alpine", 4, 4.94, "Guest Favorite", true),
                sample("Olive Stone Hideaway", "Matera, Italy", "A softly lit stone-inspired retreat for slow mornings and peaceful evenings.", 112, "Cave Homes", "interior", 2, 4.87, "Guest Favorite", false),
                sample("Field & Oak House", "Cotswolds, England", "A private country house surrounded by greenery, with generous shared spaces.", 175, "Countryside", "lodge", 6, 4.90, "Guest Favorite", true),
                sample("Island Palm Residence", "Langkawi, Malaysia", "A tropical retreat with a pool and open-air spaces for unhurried afternoons.", 149, "Islands", "resort", 4, 4.92, "Architectural", false),
                sample("Terra Modern Villa", "Comporta, Portugal", "A sculptural contemporary villa with a private pool and expansive living areas.", 229, "Villas", "pool-villa", 6, 4.91, "Architectural", true)
        );
        for (Airbnb sample : curated) {
            if (listings.findByNameAndLocation(sample.getName(), sample.getLocation()).isEmpty()) {
                listings.save(sample);
            }
        }
        if (users.findByEmail(GUEST_EMAIL).isEmpty()) {
            users.save(User.builder().name("Havenly Demo Guest").email(GUEST_EMAIL).build());
        }
    }
    private static Airbnb sample(String name, String location, String description, long price, String category,
                                 String imageKey, int guests, double rating, String badge, boolean petsAllowed) {
        return Airbnb.builder().name(name).location(location).description(description).pricePerNight(price)
                .category(category).imageKey(imageKey).maxGuests(guests).rating(rating)
                .badge(badge).petsAllowed(petsAllowed).build();
    }
}
