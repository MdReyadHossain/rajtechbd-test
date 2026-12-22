# Technical Requirements Document (TRD)

**Frontend:** React + Vite + TypeScript\
**Backend:** NestJS + TypeORM + PostgreSQL\
**Deployment:** Single-command Docker Compose (`docker compose up --build`)

---

## 1. Architectural Principles & Boilerplate Cleanup

1. **Remove Cloudinary:** Strip any Cloudinary SDK, env vars, or upload modules from the boilerplate. The system must have **zero external third-party API dependencies**.
2. **No Authentication:** Remove any auth guards, JWT modules, or user login tables.
3. **PostgreSQL as Single Source of Truth:** Do not add Redis, Kafka, or RabbitMQ. PostgreSQL provides ACID transactions, row-level locking (`SELECT ... FOR UPDATE`), unique constraints for idempotency, and optimistic concurrency control with minimal Docker complexity.

---

## 2. NestJS Backend Module Architecture

Organize `backend/src/` using a **centralized `src/db/` data layer** and **feature-scoped `src/modules/`** following the `DTOs/` + `*.repository.ts` + `*.service.ts` + `*.controller.ts` + `*.module.ts` convention (with nested sub-feature folders where cohesive):

```text
backend/src/
├── db/
│   ├── data-source.ts                  # TypeORM DataSource (synchronize: false)
│   ├── enums/                          # Shared PostgreSQL enums (*.enum.ts)
│   ├── entities/                       # Centralized TypeORM entities (*.entity.ts)
│   │   ├── hub.entity.ts
│   │   ├── truck.entity.ts
│   │   ├── shipment.entity.ts
│   │   ├── shipment-allocation.entity.ts
│   │   ├── idempotency-key.entity.ts
│   │   ├── cooling-incident.entity.ts
│   │   ├── rescue-plan.entity.ts
│   │   └── audit-log.entity.ts
│   ├── migrations/                     # Timestamped TypeORM migrations (<timestamp>-<name>.ts)
│   ├── seed.ts                         # CLI idempotent seed entrypoint
│   └── seed.service.ts                 # Reusable idempotent SeedService
├── modules/
│   ├── health/
│   │   ├── health.controller.ts        # GET /api/health
│   │   └── health.module.ts
│   ├── fleet/
│   │   ├── DTOs/                       # Request/response DTOs (*.dto.ts)
│   │   ├── fleet.controller.ts         # GET /api/trucks, GET /api/hubs
│   │   ├── fleet.module.ts
│   │   ├── fleet.repository.ts
│   │   └── fleet.service.ts
│   ├── bookings/
│   │   ├── DTOs/
│   │   │   └── create-booking.dto.ts
│   │   ├── idempotency/                # Sub-feature backed by idempotency_keys
│   │   │   ├── idempotency.module.ts
│   │   │   ├── idempotency.repository.ts
│   │   │   └── idempotency.service.ts
│   │   ├── bookings.controller.ts      # POST /api/bookings
│   │   ├── bookings.module.ts
│   │   ├── bookings.repository.ts
│   │   └── bookings.service.ts
│   ├── incidents/
│   │   ├── DTOs/
│   │   │   ├── iot-alert.dto.ts
│   │   │   └── approve-incident.dto.ts
│   │   ├── rescue-plans/               # Sub-feature for deterministic + local AI rescue planning
│   │   │   ├── rescue-planner.interface.ts
│   │   │   ├── rescue-plans.module.ts
│   │   │   ├── rescue-plans.repository.ts
│   │   │   └── rescue-plans.service.ts
│   │   ├── iot-alerts.controller.ts    # POST /api/iot/alerts
│   │   ├── incidents.controller.ts     # GET /api/incidents, POST /api/incidents/:id/approve
│   │   ├── incidents.module.ts
│   │   ├── incidents.repository.ts
│   │   └── incidents.service.ts
│   ├── audit/
│   │   ├── DTOs/
│   │   │   └── audit-query.dto.ts
│   │   ├── audit.controller.ts         # GET /api/audit-logs
│   │   ├── audit.module.ts
│   │   ├── audit.repository.ts
│   │   └── audit.service.ts
│   ├── events/
│   │   ├── events.controller.ts        # GET /api/events/stream (@Sse())
│   │   ├── events.module.ts
│   │   └── events.service.ts
│   └── simulator/
│       ├── DTOs/
│       ├── simulator.controller.ts     # POST /api/admin/reset (+ optional chaos helpers)
│       ├── simulator.module.ts
│       └── simulator.service.ts
├── common/                             # Global exception filter & shared pipes/decorators
├── constants/                          # Shared HTTP & domain constants
├── interfaces/                         # Shared TypeScript interfaces
├── utils/                              # Shared utility helpers
├── app.module.ts
└── main.ts                             # Bootstrap: ValidationPipe, HttpExceptionFilter, CORS, Swagger (/swagger & /swagger/index.html) — no setGlobalPrefix, controllers declare 'api/...' routes directly
```

### Module Responsibilities

* `src/db/`: Single source of truth for TypeORM `data-source.ts`, centralized `entities/*.entity.ts`, PostgreSQL `enums/`, timestamped `migrations/`, and idempotent `seed.ts` / `seed.service.ts`.
* `src/modules/fleet/`: Hub and Truck read/update endpoints (`GET /api/trucks`, `GET /api/hubs`) backed by `fleet.repository.ts`.
* `src/modules/bookings/`:
  * `BookingsService` & `BookingsRepository`: Atomic single and multi-truck split-shipment allocation with deterministic `truck_id` lock ordering.
  * `idempotency/` (`IdempotencyService` & `IdempotencyRepository`): Reusable idempotency wrapper backed by `idempotency_keys`.
* `src/modules/incidents/`:
  * `IotAlertsController`: `POST /api/iot/alerts` (idempotent webhook ingestion).
  * `rescue-plans/` (`RescuePlansService` & `RescuePlansRepository`): Implements `IRescuePlanner` interface with Stage 1 (Deterministic Filter) + Stage 2 (Local AI Weighted Scoring & Reasoning).
  * `IncidentsService` & `IncidentsRepository`: Optimistic concurrency approval/override (`POST /api/incidents/:id/approve`) + Stage 3 transactional re-verification.
* `src/modules/audit/`: Append-only `AuditService` & `AuditRepository` writing `audit_logs` (using an independent query runner when logging rolled-back conflicts so conflict attempts are never lost).
* `src/modules/events/`: `EventsService` & `EventsController` exposing `GET /api/events/stream` via NestJS `@Sse()` for real-time UI updates.
* `src/modules/simulator/`: Helper endpoints (`POST /api/admin/reset`, plus optional server-side or client-triggered chaos helpers).

---

## 2.5. React Frontend Architecture (`frontend/src/`)

* **UI & Styling Mandate:** Use `convertupleads-theme` (`ThemeProvider`, `CssBaseline`, `DrawerWithHeader`, `Table`, `Button`, `Chip`, `Tooltip`) and Material UI (`@mui/material`, `@mui/icons-material`) exclusively — pure white minimalist light theme, zero custom themes, zero gradients, and component-scoped `*.module.scss` files for layout adjustments.
* **State & API Data Flow (`Component -> Slice -> Saga -> Service -> Axios`):**
  * Components never call Axios directly; they call `useDispatch()` to trigger Redux slice actions and `useSelector()` to read server state.
  * Every domain feature under `frontend/src/state/features/<feature>/` contains 4 files: `<feature>.interface.ts`, `<feature>.slice.ts`, `<feature>.selector.ts`, and `<feature>.saga.ts`.
  * Every API inside a slice defines 4 actions: `<actionName>`, `<actionName>Success`, `<actionName>Failed`, and `reset<ActionName>` (e.g., `getTruckList`, `getTruckListSuccess`, `getTruckListFailed`, `resetGetTruckList`).

```text
frontend/src/
├── components/                             # Material UI / convertupleads-theme components + *.module.scss
│   ├── OpsHeader.tsx (+ .module.scss)
│   ├── ChaosSimulatorBar.tsx (+ .module.scss)
│   ├── FleetCapacityGrid.tsx (+ .module.scss)
│   ├── EmergencyTriagePanel.tsx (+ .module.scss)
│   ├── ManualBookingDrawer.tsx (+ .module.scss)
│   ├── AuditTrailPanel.tsx (+ .module.scss)
│   └── ToastContainer.tsx (+ .module.scss)
├── hooks/
│   └── useSseStream.ts                     # Live EventSource('/api/events/stream') subscription
├── services/
│   ├── api/
│   │   └── httpRequest.ts                  # Zero-auth Axios instance (/api) + postWithMeta
│   ├── fleet.service.ts
│   ├── bookings.service.ts
│   ├── incidents.service.ts
│   ├── audit.service.ts
│   └── simulator.service.ts
├── state/
│   ├── features/
│   │   ├── fleet/                          # interface, slice, selector, saga
│   │   ├── bookings/                       # interface, slice, selector, saga
│   │   ├── incidents/                      # interface, slice, selector, saga
│   │   ├── audit/                          # interface, slice, selector, saga
│   │   ├── simulator/                      # interface, slice, selector, saga
│   │   └── snackbar/                       # interface, slice, selector
│   ├── rootReducer.ts
│   ├── rootSaga.ts
│   └── store.ts
├── types/
│   └── coldchain.types.ts
├── App.tsx (+ App.module.scss)
└── main.tsx                                # <ThemeProvider><CssBaseline /><Provider store={store}><App /></Provider></ThemeProvider>
```

---

## 3. Concurrency & Safety Implementation Details

### 3.1 Deadlock-Free Split-Booking (TypeORM)

```ts
// Inside dataSource.transaction(async (manager) => { ... })
const sortedTruckIds = [...new Set(legs.map(l => l.truckId))].sort();
const trucks = await manager
  .createQueryBuilder(Truck, 'truck')
  .setLock('pessimistic_write') // SELECT ... FOR UPDATE
  .where('truck.id IN (:...ids)', { ids: sortedTruckIds })
  .orderBy('truck.id', 'ASC')
  .getMany();
```

* Validate every leg against locked rows.
* Update `available_pallets` only if all legs pass.
* Database `CHECK (available_pallets >= 0 AND available_pallets <= total_capacity)` acts as a final safety net.

### 3.2 Idempotency State Machine

* Table `idempotency_keys` has a `UNIQUE` index on `key`.
* On incoming request, insert `(key, status='IN_PROGRESS')` with `ON CONFLICT DO NOTHING`.
* If insert succeeds: run handler, save `status='COMPLETED'`, `response_status`, `response_body`.
* If conflict: read existing row. If `COMPLETED`, return cached response with header `X-Idempotent-Replay: true`. If `IN_PROGRESS`, return `409 Conflict` (`Request already in flight`).

### 3.3 Deterministic + Local AI Rescue Planner

* **No paid API keys, no multi-GB LLM downloads.**
* `IRescuePlanner` interface allows swapping in an external LLM later without changing core domain logic.
* **Stage 1 (Deterministic Guardrails):** Hard-filter trucks by `temp_zone`, `status = 'ACTIVE'`, `available_pallets > 0`, and `etaMinutes < remainingSpoilageMinutes` (computed via Haversine distance / average speed).
* **Stage 2 (Local AI Decision Engine):** Evaluate single-truck and 2-truck split rescue candidates using a deterministic weighted scoring model (Spoilage Margin 45%, Single-Truck Bonus 25%, Hub Alignment 20%, Capacity Fit 10%) and generate structured natural-language justifications.
* **Stage 3 (Transactional Commit Guard):** When a dispatcher approves a plan, re-lock the rescue truck(s) with `SELECT ... FOR UPDATE` and re-verify capacity and temperature before committing.

### 3.4 Optimistic Concurrency for Dispatcher Overrides

* `cooling_incidents` includes a `version` integer column.
* Approval executes an atomic conditional `UPDATE ... SET version = version + 1, status = 'RESCUE_DISPATCHED' WHERE id = :id AND version = :expectedVersion AND status = 'OPEN'`.
* If `affected === 0`, log `OVERRIDE_CONFLICT_REJECTED` via a separate connection/transaction and throw `ConflictException` (`409 Conflict`).

---

## 4. Core REST & SSE API Contracts

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/trucks` | List all trucks, hubs, capacities, and statuses |
| `POST` | `/api/bookings` | Create single or split-shipment booking (requires `Idempotency-Key`) |
| `POST` | `/api/iot/alerts` | Ingest IoT cooling failure webhook (requires `Idempotency-Key`) |
| `GET` | `/api/incidents` | List incidents with ranked local AI rescue plans |
| `POST` | `/api/incidents/:id/approve` | Approve/override rescue plan (`{ rescuePlanId, expectedVersion, dispatcherName }`) |
| `GET` | `/api/audit-logs` | Fetch append-only audit trail (latest first) |
| `GET` | `/api/events/stream` | Server-Sent Events (SSE) stream for live console updates |
| `POST` | `/api/admin/reset` | Reset database to clean seeded state for re-testing |

---

## 5. Single-Command Docker Architecture

`docker-compose.yml` defines 3 services:

1. `postgres`: `postgres:16-alpine` with `pg_isready` healthcheck.
2. `backend`: Builds NestJS app, waits for `postgres` (`condition: service_healthy`), runs migrations + idempotent seed automatically on startup, and listens on port `3000`.
3. `frontend`: Builds React Vite app and serves it via Nginx (proxying `/api/*` to `http://backend:3000` with SSE buffering disabled: `proxy_buffering off;`) on port `5173` or `8080`.