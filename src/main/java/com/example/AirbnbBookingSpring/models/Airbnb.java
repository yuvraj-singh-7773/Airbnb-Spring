package com.example.AirbnbBookingSpring.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Data
public class Airbnb {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String location;

    private String description;

    private String name;

    @Column(nullable = false)
    private Long pricePerNight;

    private String category;

    private String imageKey;

    private Integer maxGuests;

    private Double rating;

    private String badge;

    private Boolean petsAllowed;

}
