package com.example.AirbnbBookingSpring.outbox;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {
    long countByFailedAtIsNotNull();

    long countByProcessedAtIsNullAndFailedAtIsNullAndCreatedAtBefore(Instant cutoff);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from OutboxEvent e where e.id = :id")
    Optional<OutboxEvent> findByIdForUpdate(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select e from OutboxEvent e
            where e.processedAt is null and e.failedAt is null and e.nextAttemptAt <= :now
            order by e.nextAttemptAt, e.id
            """)
    List<OutboxEvent> findDueForUpdate(@Param("now") Instant now, Pageable pageable);
}
