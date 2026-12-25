# Airbnb Booking Backend

Spring Boot booking service with MySQL persistence, Redis locks and read models, and a Redis-backed saga consumer.

## Requirements

- JDK 17 or newer
- MySQL and Redis
- The included Gradle wrapper

## Run locally

Create a MySQL database named `airbnb_booking` and start Redis. The application creates or updates tables using Hibernate by default.

```sql
CREATE DATABASE IF NOT EXISTS airbnb_booking;
```

Set environment variables as needed before starting the application.

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/airbnb_booking` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | Empty |
| `REDIS_HOST` | `localhost` |
| `REDIS_PORT` | `6379` |
| `PORT` | `8080` |
| `DDL_AUTO` | `update` |

Keep credentials in your environment or a local secret manager. For an existing database, back up and migrate the old availability table before starting. The current model uses a numeric `airbnb_id`, a `date` column and a nullable `booking_id`, with a unique constraint on the listing and date. Hibernate schema updates cannot safely convert old data or remove obsolete columns.

```bash
./gradlew clean build
./gradlew bootRun
```

## Booking API

The API requires existing listing records in the `airbnb` table. There are no listing or user management endpoints in this project.

Create a booking with `POST /api/v1/bookings`. Supply future or current dates and a checkout date after check-in.

```json
{
  "airbnbId": 1,
  "userId": 1,
  "checkInDate": "2027-06-10",
  "checkOutDate": "2027-06-13"
}
```

The response contains the booking ID, generated `idempotencyKey`, price and `PENDING` status. Checkout is exclusive. The service reserves each night immediately and calculates the total from the nightly price.

Use `PUT /api/v1/bookings` with the ID and key from the response to request confirmation or cancellation.

```json
{
  "id": 1,
  "idempotencyKey": "key-from-create-response",
  "bookingStatus": "CONFIRMED"
}
```

Use `CANCELLED` to cancel a pending booking. Updates are processed asynchronously by the saga consumer, so the immediate response can still be `PENDING`. The consumer updates the database and Redis read model. Cancellation releases only the nights belonging to that booking. Invalid dates return 400, unknown bookings or listings return 404, and unavailable dates or updates to completed bookings return 409.

## Concurrency and events

A listing-wide Redis lease uses a unique token and expires after two minutes. Release checks the token atomically. A MySQL row lock also serializes reservation writes for the same listing. The lease is released after the transaction completes.

Saga events are written to the MySQL `outbox_event` table in the same transaction as the associated change. A scheduled relay sends due events to the Redis `saga:events` list. Events remain eligible for redelivery until processing and acknowledgement commit together. The consumer locks the outbox row and skips events already processed.

Redis publication is retried after five seconds on failure. Unacknowledged events are republished after 30 seconds. Processing failures are retried with increasing delays and marked failed after five attempts. Inspect `failed_at`, `processing_failures` and `last_error` in the outbox to investigate. After correcting the cause, clear those fields and set `next_attempt_at` to the current time to retry a failed row. Retain or archive processed rows according to your operational needs.

The relay uses Redis as its transport. Delivery is at least once and handlers must remain idempotent. Drain or reconcile messages from the older Redis-only implementation before upgrading, since they have no matching outbox rows.

## Verification

`./gradlew clean build` runs the unit tests. For runtime verification, start MySQL and Redis, seed a listing with a nightly price, then exercise both API endpoints with future dates. Check overlapping stays, adjacent stays, cancellation, and concurrent requests for the same listing.

## Project layout

```text
controllers/       Booking HTTP endpoints
dtos/              Request models
models/            JPA entities and Redis read models
repositories/      MySQL and Redis access
service/           Booking and idempotency services
service/concurrency/  Redis locking
service/handler/   Saga handlers
outbox/            Durable event storage, relay and delivery tracking
saga/              Event publisher, consumer and processor
```
