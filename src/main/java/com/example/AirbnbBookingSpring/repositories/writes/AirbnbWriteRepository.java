package com.example.AirbnbBookingSpring.repositories.writes;

import com.example.AirbnbBookingSpring.models.Airbnb;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AirbnbWriteRepository extends JpaRepository<Airbnb,Long> {
    Optional<Airbnb> findByNameAndLocation(String name, String location);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Airbnb a where a.id = :id")
    Optional<Airbnb> findByIdWithLock(@Param("id") Long id);
}
