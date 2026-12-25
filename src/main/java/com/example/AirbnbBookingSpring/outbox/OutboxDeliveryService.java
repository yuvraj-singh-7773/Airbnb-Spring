package com.example.AirbnbBookingSpring.outbox;

import com.example.AirbnbBookingSpring.saga.SagaEvent;
import com.example.AirbnbBookingSpring.saga.SagaEventProcessor;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class OutboxDeliveryService {
    private final OutboxEventRepository outbox;
    private final SagaEventProcessor processor;
    private final ObjectMapper objectMapper;

    @Transactional
    public void process(String id) {
        OutboxEvent row = outbox.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Unknown outbox event"));
        if (row.getProcessedAt() != null || row.getFailedAt() != null) {
            return;
        }
        SagaEvent event = objectMapper.readValue(row.getPayload(), SagaEvent.class);
        processor.processEvent(event);
        row.setProcessedAt(Instant.now());
        row.setLastError(null);
    }

    @Transactional
    public void recordFailure(String id, Exception failure) {
        outbox.findByIdForUpdate(id).ifPresent(row -> {
            if (row.getProcessedAt() != null || row.getFailedAt() != null) {
                return;
            }
            row.setProcessingFailures(row.getProcessingFailures() + 1);
            String message = failure.getClass().getSimpleName();
            row.setLastError(message.substring(0, Math.min(message.length(), 500)));
            if (row.getProcessingFailures() >= 5) {
                row.setFailedAt(Instant.now());
            } else {
                row.setNextAttemptAt(Instant.now().plusSeconds(5L * row.getProcessingFailures()));
            }
        });
    }
}
