package com.example.AirbnbBookingSpring.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "outbox_event", indexes = @Index(name = "idx_outbox_due", columnList = "processed_at,failed_at,next_attempt_at"))
@Getter
@Setter
@NoArgsConstructor
public class OutboxEvent {
    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, columnDefinition = "text")
    private String payload;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant nextAttemptAt;

    private Instant lastPublishedAt;
    private Instant processedAt;
    private Instant failedAt;
    private int processingFailures;

    @Column(length = 500)
    private String lastError;

    public OutboxEvent(String id, String payload, Instant now) {
        this.id = id;
        this.payload = payload;
        this.createdAt = now;
        this.nextAttemptAt = now;
    }
}
