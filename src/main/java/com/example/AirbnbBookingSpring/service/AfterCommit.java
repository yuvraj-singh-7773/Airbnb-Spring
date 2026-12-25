package com.example.AirbnbBookingSpring.service;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.slf4j.LoggerFactory;

public final class AfterCommit {
    private AfterCommit() {}

    public static void run(Runnable action) {
        Runnable bestEffort = () -> {
            try {
                action.run();
            } catch (RuntimeException failure) {
                LoggerFactory.getLogger(AfterCommit.class).warn("Post-commit cache update failed", failure);
            }
        };
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            bestEffort.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                bestEffort.run();
            }
        });
    }
}
