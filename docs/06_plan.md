# Execution & Verification Plan (PLAN.md)

**Target Build Time:** 5–6 Focused Hours\
**Stack:** React + Vite + TypeScript (Frontend) | NestJS + TypeORM + PostgreSQL (Backend) | Docker Compose

---

## 🤖 AI Coding Agent Execution Protocol

1. **Work Milestone by Milestone:** Execute only the currently requested Milestone in order. Do not skip ahead.
2. **Track Progress with Checkboxes:** Immediately after completing and verifying a task, update its checkbox in this file from `- [ ]` to `- [x]`.
3. **Preserve `git-log.md`:** Ensure all original, unmodified prompts and commands are preserved for the required `git-log.md` submission file.
4. **Verify Before Checking Off:** Do not mark a milestone complete until its verification step passes cleanly.

---

## Milestone 1: Boilerplate Cleanup & Single-Command Docker Foundation

- [x] Remove Cloudinary SDK, configuration, environment variables, and any unused file-upload modules from the boilerplate.
- [x] Remove any authentication boilerplate (login, signup, JWT, auth guards, RBAC) from both NestJS and React.
- [x] Create `backend/Dockerfile` with automatic migration and seed execution on container startup.
- [x] Create `frontend/Dockerfile` with Nginx reverse proxy routing `/api/*` to `http://backend:3000` (with `proxy_buffering off;` for SSE).
- [x] Create root `docker-compose.yml` orchestrating `postgres` (with `pg_isready` healthcheck), `backend` (depends on healthy `postgres`), and `frontend`.
- [x] **Verification:** Run `docker compose down -v && docker compose up --build` and confirm all 3 containers boot cleanly with zero manual setup.

---

## Milestone 2: PostgreSQL Schema, TypeORM Migrations & Seed Data

- [x] Align backend folder layout to the centralized `src/db/` (`data-source.ts`, `enums/`, `entities/`, `migrations/`, `seed.ts`, `seed.service.ts`) and `src/modules/` (`health/`, etc.) structure defined in `04_trd.md` and `05_db_schema.md`.
- [x] Define PostgreSQL enums (`temp_zone_enum`, `truck_status_enum`, `shipment_status_enum`, `incident_status_enum`, `rescue_plan_status_enum`, `idempotency_status_enum`) under `src/db/enums/`.
- [x] Create centralized TypeORM entities under `src/db/entities/*.entity.ts` matching `DB_SCHEMA.md`: `hub.entity.ts`, `truck.entity.ts`, `shipment.entity.ts`, `shipment-allocation.entity.ts`, `idempotency-key.entity.ts`, `cooling-incident.entity.ts`, `rescue-plan.entity.ts`, and `audit-log.entity.ts`.
- [x] Enforce database-level constraints: `CHECK (available_pallets >= 0 AND available_pallets <= total_capacity)` on `trucks`, `UNIQUE` primary key on `idempotency_keys.key`, and partial unique index for one `OPEN` incident per truck.
- [x] Configure TypeORM in `src/db/data-source.ts` with `synchronize: false` and generate the initial migration file in `src/db/migrations/<timestamp>-*.ts`.
- [x] Build idempotent `SeedService` (`src/db/seed.service.ts` + `src/db/seed.ts`) seeding 4 regional hubs, 8 refrigerated trucks across $-20^\circ\text{C}$ frozen and $2\text{--}8^\circ\text{C}$ chilled zones, and 3 active shipments.
- [x] Expose `POST /api/admin/reset` via `src/modules/simulator/` (`DTOs/`, `simulator.controller.ts`, `simulator.service.ts`, `simulator.module.ts`) to cleanly reset and re-seed the database for repeatable testing.
- [x] **Verification:** Restart Docker from a clean volume (`docker compose down -v && docker compose up --build`) and verify migrations and seed data populate automatically.

---

## Milestone 3: Concurrency-Safe Bookings, Idempotency & Audit Trail

- [x] Implement append-only `src/modules/audit/` (`DTOs/`, `audit.controller.ts`, `audit.service.ts`, `audit.repository.ts`, `audit.module.ts`) with an independent query runner so rolled-back conflict/failure attempts are permanently recorded in `audit_logs`.
- [x] Implement `src/modules/bookings/idempotency/` (`idempotency.service.ts`, `idempotency.repository.ts`, `idempotency.module.ts`) backed by `idempotency_keys` handling `IN_PROGRESS` (in-flight duplicates) and `COMPLETED` (cached response replay with `X-Idempotent-Replay: true`).
- [x] Implement `src/modules/fleet/` (`DTOs/`, `fleet.controller.ts`, `fleet.service.ts`, `fleet.repository.ts`, `fleet.module.ts`) exposing `GET /api/trucks` and `GET /api/hubs` with live fleet capacities and statuses.
- [x] Implement `src/modules/bookings/` (`DTOs/`, `bookings.controller.ts`, `bookings.service.ts`, `bookings.repository.ts`, `bookings.module.ts`) exposing `POST /api/bookings` for single-truck and multi-truck split-shipment allocations inside an ACID transaction.
- [x] Enforce deterministic lock ordering (sort unique `truckId`s ascending) with `SELECT ... FOR UPDATE` (`pessimistic_write`) to guarantee zero overselling and zero deadlocks.
- [x] Enforce all-or-nothing atomic rollback if any leg of a split-shipment fails capacity, status, or temperature-zone validation.
- [x] **Verification:** Run automated concurrency tests proving: (a) 50+ concurrent bookings never oversell, (b) failing split-bookings roll back 100% cleanly with zero deadlocks, and (c) 20 simultaneous duplicate requests with the same `Idempotency-Key` execute strictly once.

---

## Milestone 4: Mid-Route Cooling Failures, Local AI Rescue Planner & Override Control

- [x] Implement `src/modules/incidents/iot-alerts.controller.ts` (`POST /api/iot/alerts`) with `DTOs/` validation, strict idempotency, and active-incident deduplication.
- [x] Implement `src/modules/incidents/rescue-plans/` (`rescue-planner.interface.ts`, `rescue-plans.service.ts`, `rescue-plans.repository.ts`, `rescue-plans.module.ts`) Stage 1: Deterministic constraint filter (exact `temp_zone` match, `ACTIVE` status, verified spare pallets, and Haversine-based `etaMinutes < remainingSpoilageMinutes`).
- [x] Implement `src/modules/incidents/rescue-plans/` Stage 2: 100% local AI weighted scoring engine (Spoilage Margin 45%, Single-Truck Bonus 25%, Hub Alignment 20%, Capacity Fit 10%) generating ranked single/split rescue plans with structured natural-language rationale (zero paid API keys).
- [x] Implement `src/modules/incidents/` (`DTOs/`, `incidents.controller.ts`, `incidents.service.ts`, `incidents.repository.ts`, `incidents.module.ts`) exposing `GET /api/incidents` returning open/resolved incidents with ranked rescue plans and deterministic safety flags.
- [x] Implement `POST /api/incidents/:id/approve` with optimistic concurrency control (`WHERE id = :id AND version = :expectedVersion AND status = 'OPEN'`), Stage 3 transactional capacity re-verification (`SELECT ... FOR UPDATE`), `409 Conflict` for losing dispatchers, and immutable audit logging for both winners and losers.
- [x] Implement `src/modules/events/` (`events.controller.ts`, `events.service.ts`, `events.module.ts`) exposing `GET /api/events/stream` (`@Sse()`) broadcasting real-time `CAPACITY_UPDATED`, `INCIDENT_CREATED`, `INCIDENT_RESOLVED`, and `AUDIT_LOG_CREATED` events.
- [x] **Verification:** Run automated race-condition test firing two competing approvals at the exact same millisecond and confirm exactly one `200 OK`, one `409 Conflict`, zero double-dispatched trucks, and both attempts logged in `audit_logs`.

---

## Milestone 5: React Operations Console & 4 Chaos Simulators

- [x] Build the Operations Console using `convertupleads-theme` + Material UI (pure white minimalist light theme, zero gradients, component-level `*.module.scss`, Material UI `Tooltip`s) and Redux Toolkit + Redux-Saga 4-file feature modules (`interface`, `slice`, `selector`, `saga` with `base`/`Success`/`Failed`/`reset` actions per API) backed by zero-auth Axios services.
- [x] Build the Operations Console header with live SSE connection indicator, fleet KPIs, and the **Reset Seed Data** button.
- [x] Build the **Live Fleet & Pallet Capacity Grid** showing truck codes, routes, temperature zones, live pallet bars (`booked / total`), and status badges, plus a manual single/split-booking drawer (`DrawerWithHeader`).
- [x] Build the **Emergency Triage & Local AI Rescue Planner** panel showing open incidents, spoilage countdowns, ranked rescue plans, deterministic proof badges, AI rationale, and Approve buttons.
- [x] Build **Simulator 1 (Flash-Surge & Split-Booking):** Fires 50 concurrent booking requests via `simulator/runFlashSurge` saga and displays `Confirmed | Atomic Rollbacks | Oversold: 0`.
- [x] Build **Simulator 2 (ERP & IoT Retry Storm):** Fires 20 simultaneous identical requests with the same `Idempotency-Key` via `simulator/runRetryStorm` saga and displays `Executed Once: 1 | Idempotent Replays: 19 | Double-Booked: 0`.
- [x] Build **Simulator 3 (Mid-Route Cooling Failure):** Triggers a cooling failure on a selected active truck via `incidents/triggerCoolingFailure` saga and immediately populates ranked local AI rescue plans.
- [x] Build **Simulator 4 (Simultaneous Dispatcher Override Race):** Fires two competing rescue approvals at the exact same millisecond via `simulator/runOverrideRace` saga and displays `Winner: 200 OK | Loser: 409 Conflict`.
- [x] Build the filterable, real-time **Immutable Audit Trail** (`Table variant="bordered"`) at the bottom of the console.
- [x] **Verification:** Test all 4 simulators and manual booking drawer in the browser and confirm real-time SSE updates, zero console errors, white minimalist theme, tooltips, and accurate metrics.

---

## Milestone 6: Clean-Room Docker Verification & Submission Prep

* \[ \] Run a full clean-room test: `docker compose down -v && docker compose up --build` and verify every simulator works end-to-end immediately after boot.
* \[ \] Write `README.md` with the **single Docker build & run command at the very top**, the list of AI coding agent(s) used, architecture summary, and simulator walkthrough.
* \[ \] Commit the original, unmodified AI coding agent log as `git-log.md` in the repository root.