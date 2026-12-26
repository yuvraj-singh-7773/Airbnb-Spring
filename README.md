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

## Havenly frontend

The responsive React and TypeScript frontend includes destination and date search, category filters, saved stays, booking creation, trip confirmation and cancellation, and a demo host studio.

For a connected local demo, start MySQL and Redis, create the database described above, then run the backend with the demo profile.

```bash
SPRING_PROFILES_ACTIVE=demo ./gradlew bootRun
```

In another terminal run the frontend.

```bash
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite proxies API requests to `http://localhost:8080`. Set `BACKEND_URL` when starting Vite if your backend runs elsewhere. The demo profile inserts three sample listings and a demo guest when they are missing, preserving existing records. It also enables the host editor. Without a reachable backend, the UI enters clearly labeled local preview mode and stores demo changes on the device.

The demo resolves the seeded guest ID from the database and stores booking keys on the device for trip management. The host editor is available only under the `demo` profile and has no authentication. Do not enable that profile on a public deployment. Production use requires authenticated guests and hosts, authorization and secure credential handling.

Build the frontend with `npm run build` from `frontend/`. The output is in `frontend/dist/`. `npm run preview` serves the built frontend and proxies API calls using the same `BACKEND_URL` setting.

## Hosting

The [Havenly interactive preview](https://yuvraj-singh-7773.github.io/Airbnb-Spring/) is a static GitHub Pages build. It uses browser-local demo data and does not connect to MySQL, Redis or Spring Boot.

For the full stack, use the included Docker Compose deployment on a VM. Copy `.env.example` to `.env`, set two strong, different database passwords and set `SITE_ADDRESS` to a domain that resolves to the VM. Then run

```bash
docker compose up -d --build
docker compose ps
```

Caddy terminates HTTPS. Only ports 80 and 443 need to be publicly reachable. MySQL and Redis stay on the private Compose network and use named volumes. The demo host editor is disabled in this deployment. The guest booking flow remains a demonstration and has no account authentication.

An OCI Always Free Ampere A1 VM is one possible zero-cost host if your tenancy has capacity and stays within the current free quotas. Check the [Always Free limits and idle reclamation policy](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) before provisioning. Free capacity and terms can change, and idle instances can be reclaimed. No free deployment guarantees 365 days of uptime. Back up MySQL to a separate location and monitor disk usage and availability.

GitHub Pages is rebuilt by the `Publish Havenly interactive preview` workflow on pushes to `main`. The full-stack Compose deployment requires a separately provisioned VM and DNS.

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

### Render free demo

`Dockerfile.render` runs the Spring API, bundled UI and a local Redis process on one free web service. Set `DB_PASSWORD` as a secret environment variable in Render to enable the dedicated Supabase PostgreSQL profile. The profile verifies the database certificate and stores bookings and outbox events in the `roamora` schema. Without this variable the service uses disposable in-memory H2 storage.

The `/health/ready` endpoint checks PostgreSQL, Redis and outbox delivery. The availability workflow checks it approximately every five minutes and fails if storage is not persistent. GitHub can delay scheduled jobs and disables schedules after 60 days of repository inactivity. Render Free shares 750 monthly instance hours across a workspace. Neither monitoring nor free hosting guarantees continuous uptime.

Redis is ephemeral on this deployment. The database outbox republishes unacknowledged events after Redis restarts. Supabase Free projects can pause after low activity, and free-tier backups should be exported separately. Keep database credentials in Render's environment settings.

### Havenly design and demo catalog

The interface offers Boutique and Explorer layouts, destination/date/guest search, a pet-friendly filter, and curated category browsing. The demo catalog contains fictional properties, prices and ratings. Photography is illustrative. See [photo credits](frontend/PHOTO_CREDITS.md). Existing database schema names and deployment URLs are retained to preserve bookings and availability monitoring.
