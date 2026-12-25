package com.example.AirbnbBookingSpring.outbox;

import com.example.AirbnbBookingSpring.saga.SagaEvent;
import com.example.AirbnbBookingSpring.saga.SagaEventProcessor;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class OutboxDeliveryServiceTest {
    private final OutboxEventRepository outbox = mock(OutboxEventRepository.class);
    private final SagaEventProcessor processor = mock(SagaEventProcessor.class);
    private final ObjectMapper mapper = mock(ObjectMapper.class);
    private final OutboxDeliveryService delivery = new OutboxDeliveryService(outbox, processor, mapper);
    private final OutboxEvent row = new OutboxEvent("event-id", "payload", Instant.now());

    @Test
    void processesStoredPayloadAndMarksCompletion() {
        SagaEvent event = new SagaEvent();
        when(outbox.findByIdForUpdate("event-id")).thenReturn(Optional.of(row));
        when(mapper.readValue("payload", SagaEvent.class)).thenReturn(event);
        delivery.process("event-id");
        verify(processor).processEvent(event);
        assertNotNull(row.getProcessedAt());
    }

    @Test
    void ignoresDuplicateDelivery() {
        row.setProcessedAt(Instant.now());
        when(outbox.findByIdForUpdate("event-id")).thenReturn(Optional.of(row));
        delivery.process("event-id");
        verifyNoInteractions(processor, mapper);
    }

    @Test
    void leavesFailedProcessingUnacknowledged() {
        SagaEvent event = new SagaEvent();
        when(outbox.findByIdForUpdate("event-id")).thenReturn(Optional.of(row));
        when(mapper.readValue("payload", SagaEvent.class)).thenReturn(event);
        doThrow(new IllegalStateException()).when(processor).processEvent(event);
        assertThrows(IllegalStateException.class, () -> delivery.process("event-id"));
        assertNull(row.getProcessedAt());
    }

    @Test
    void stopsRetryingAfterRepeatedFailures() {
        when(outbox.findByIdForUpdate("event-id")).thenReturn(Optional.of(row));
        for (int i = 0; i < 5; i++) {
            delivery.recordFailure("event-id", new IllegalStateException());
        }
        assertEquals(5, row.getProcessingFailures());
        assertNotNull(row.getFailedAt());
    }
}
