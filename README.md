# Airbnb Booking Backend

A Spring Boot booking backend in progress, exploring availability checks, Redis locking, and a saga-oriented booking workflow with MySQL persistence.

## Current scope

- JPA models for properties, users, bookings, and availability
- A booking service for validating dates and calculating the total price
- Redis lock strategy for checking availability
- Redis read-model repository and saga event components

The repository currently contains service-layer work without REST controllers. The booking update method is unimplemented, and the create-booking service currently looks up the property with `findById(null)`. Some service and event source files are incomplete. These areas need completion before an end-to-end booking can run.

## Design

```mermaid
flowchart LR
    Service[Booking service] --> Lock[Redis lock strategy]
    Service --> JPA[JPA repositories]
    JPA --> MySQL[(MySQL)]
    Service --> Read[Redis read models]
    Events[Saga event components] --> Redis[(Redis)]
    Lock --> Redis
    Read --> Redis
```

The lock strategy checks booked availability and uses a Redis key with a timeout. The event publisher uses the `saga:events` Redis list. The diagram shows the intended component relationships.

## Getting started

### Requirements

- JDK 17
- MySQL with a database named `airbnb_booking`
- Redis on port `6379`
- The included Gradle wrapper

### Local configuration

1. Start MySQL and Redis, then create the database.

```sql
CREATE DATABASE IF NOT EXISTS airbnb_booking;
```

2. Configure the datasource in local Spring configuration or through `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`. The intended JDBC URL is `jdbc:mysql://localhost:3306/airbnb_booking`. The checked-in URL uses an uppercase `JDBC` prefix, so override it with the URL above if the driver rejects it.
3. Set `SPRING_DATA_REDIS_HOST` and `SPRING_DATA_REDIS_PORT` if Redis is not on localhost. Keep credentials out of commits.

### Build and run

```bash
./gradlew compileJava
./gradlew bootRun
```

The configured HTTP port is `3000`. The current source has incomplete classes, so compilation or startup may require implementation work first. No public booking HTTP endpoint is defined yet.

## Booking request model

`CreateBookingRequest` contains the following fields.

| Field | Type | Description |
| --- | --- | --- |
| `airbnbId` | Long | Property identifier |
| `userId` | Long | Guest identifier |
| `checkInDate` | LocalDate | Check-in date |
| `checkOutDate` | LocalDate | Check-out date |

The service calculates nights between the dates and multiplies by the property's nightly price.

## Project layout

```text
src/main/java/com/example/AirbnbBookingSpring/
  models/           JPA models and read models
  repositories/     MySQL and Redis repositories
  service/          Booking and idempotency services
  service/concurrency/  Availability locking
  saga/             Event publishing and processing
  service/handler/  Booking and availability handlers
```

## Verification

Run `./gradlew test` after configuring the required services and completing the unfinished source. Review the service implementation before relying on booking concurrency or idempotency guarantees.
