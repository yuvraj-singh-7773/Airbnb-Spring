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

Saga messages use the `saga:events` Redis list. Failed messages are moved to `saga:failed` for investigation. Publishing after database commit avoids exposing uncommitted changes, but the queue is not a durable transactional outbox. Redis outages or process crashes can require manual reconciliation of pending bookings and failed messages.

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
saga/              Event publisher, consumer and processor
```
