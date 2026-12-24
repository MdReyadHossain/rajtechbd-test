# Real-Time B2B Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

## Quick Start (Single Docker Build & Run Command)

Immediately after `git pull` (or `git clone`), build and start the entire system (PostgreSQL 16, automatic TypeORM migrations, idempotent seed data, NestJS backend, and React Operations Console) with a single command and zero manual local setup:

```bash
docker compose up --build
```

Clean-slate volume reset & rebuild:

```bash
docker compose down -v && docker compose up --build
```

Once healthy, open the platform immediately (zero authentication, zero manual setup, zero paid API keys):

| Service | URL | Notes |
| --- | --- | --- |
| **Operations Console (Frontend)** | `http://localhost:5173` | React + Material UI (`convertupleads-theme`) + Redux-Saga served via Nginx |
| **API Swagger Documentation** | `http://localhost:3000/swagger/index.html` | Interactive OpenAPI docs (also accessible at `/swagger`) |
| **Health Endpoint (via Nginx proxy)** | `http://localhost:5173/api/health` | Verifies live PostgreSQL connectivity |
| **Live SSE Event Stream** | `http://localhost:5173/api/events/stream` | Real-time push updates (`proxy_buffering off;`) |
| **PostgreSQL 16** | `localhost:5433` (internal `postgres:5432`) | Configurable via `POSTGRES_HOST_PORT` (default `5433`) |

---

## AI Coding Agent(s) Used

- **Google Antigravity** (powered by Gemini models) — used end-to-end across specification alignment, backend architecture, PostgreSQL concurrency/migration engineering, frontend Material UI + Redux-Saga implementation, automated unit/E2E testing, and Docker verification.
- The original, unmodified AI coding agent prompt and command log is committed in [`git-log.md`](./git-log.md).

---

## Architecture Summary

This monorepo delivers a production-grade TypeScript prototype proving distributed-systems correctness, transactional concurrency, deterministic safety guarantees, and real-time operational visibility for B2B temperature-controlled cargo logistics.

### 1. Backend (`backend/` — NestJS 11 + TypeORM + PostgreSQL 16)
- **Single Source of Truth & Migrations (`src/db/`):**
  - TypeORM configured with `synchronize: false` in `src/db/data-source.ts`.
  - Automated startup entrypoint (`backend/docker-entrypoint.sh`) executes `npm run migration:run`, idempotent `npm run seed` (4 regional hubs, 8 active refrigerated trucks across `-20°C` frozen and `2–8°C` chilled zones, and 3 active shipments), and launches the compiled NestJS API.
  - Database-level invariants: `CHECK (total_capacity > 0)`, `CHECK (available_pallets >= 0 AND available_pallets <= total_capacity)`, `PRIMARY KEY` on `idempotency_keys.key`, and partial unique index `idx_one_open_incident_per_truck` on `cooling_incidents(truck_id) WHERE status = 'OPEN'`.
- **Concurrency-Safe Single & Split-Shipment Bookings (`src/modules/bookings/`):**
  - Runs inside an ACID transaction (`QueryRunner`).
  - Aggregates duplicate truck legs and sorts unique `truckId` values in ascending lexicographical order before acquiring row-level `SELECT ... FOR UPDATE` (`pessimistic_write`) locks — mathematically preventing deadlocks and overselling under heavy surge load.
  - All-or-nothing atomicity: if any leg fails capacity, `ACTIVE` status, or temperature-zone compatibility, the entire transaction rolls back cleanly.
- **Database-Enforced Idempotency (`src/modules/bookings/idempotency/`):**
  - Atomic `INSERT INTO idempotency_keys (...) ON CONFLICT (key) DO NOTHING`.
  - Coalesces simultaneous in-flight duplicate storms (`IN_PROGRESS`) and replays cached responses for completed keys with HTTP header `X-Idempotent-Replay: true` without re-executing business logic.
- **Deterministic-First Local AI Rescue Planner (`src/modules/incidents/rescue-plans/`):**
  - **Stage 1 (Deterministic Safety Filter):** Strictly filters candidates by exact `temp_zone` match, `ACTIVE` status, verified spare pallets, and Haversine-computed `etaMinutes < remainingSpoilageMinutes`.
  - **Stage 2 (100% Local AI Weighted Scorer):** Zero external API calls or paid keys. Ranks feasible single-truck and 2-truck split rescue plans using weighted criteria (**Spoilage Margin 45%**, **Single-Truck Bonus 25%**, **Hub Alignment 20%**, **Capacity Fit 10%**) and generates structured comparative dispatch justifications.
  - **Stage 3 (Transactional Commit Guard + Optimistic Concurrency):** Approvals execute `UPDATE cooling_incidents SET status = 'RESCUE_DISPATCHED', version = version + 1 WHERE id = :id AND version = :expectedVersion AND status = 'OPEN'` alongside `SELECT ... FOR UPDATE` and spoilage-window re-verification on rescue trucks. Losing concurrent dispatchers receive `409 Conflict` with latest state.
- **Append-Only Immutable Audit Trail (`src/modules/audit/`):**
  - Writes conflict and rollback logs via an independent `QueryRunner` (`insertIndependent`) so failed/rejected transactions still leave permanent audit records (`BOOKING_REJECTED`, `SPLIT_ROLLBACK`, `IDEMPOTENT_REPLAY`, `OVERRIDE_CONFLICT_REJECTED`, etc.).
- **Real-Time Server-Sent Events (`src/modules/events/`):**
  - `GET /api/events/stream` pushes live `CAPACITY_UPDATED`, `BOOKING_CONFIRMED`, `INCIDENT_CREATED`, `INCIDENT_RESOLVED`, `AUDIT_LOG_CREATED`, and `SYSTEM_RESET` updates to all connected consoles.

### 2. Frontend (`frontend/` — React 18 + Vite + Material UI / `convertupleads-theme` + Redux Toolkit & Redux-Saga)
- **Minimalist Light UI & Tooltips:** Built exclusively with Material UI (`@mui/material`, `@mui/icons-material`) and `convertupleads-theme` (`ThemeProvider`, `CssBaseline`, `DrawerWithHeader`, `Table variant="bordered"`, `Button`, `Chip`, `Tooltip`) on a pure white (`#ffffff`) minimalist surface with zero gradients, component-scoped `*.module.scss` stylesheets, and contextual Material UI `Tooltip` guidance on controls and badges.
- **Strict Redux Toolkit + Redux-Saga State Architecture:** Every domain (`fleet`, `bookings`, `incidents`, `audit`, `simulator`, `snackbar`) uses a 4-file module pattern (`*.interface.ts`, `*.slice.ts`, `*.selector.ts`, `*.saga.ts`) and 4 actions per API (`base`, `Success`, `Failed`, `reset`), flowing strictly `Component (useDispatch/useSelector) -> Slice -> Saga -> Service -> Zero-Auth Axios`.
- **Nginx Reverse Proxy (`frontend/nginx.conf`):** Serves the production bundle on port `5173` and proxies `/api/*` to `http://backend:3000` with `proxy_buffering off;` so live SSE updates stream without buffering delays.

---

## Core REST & SSE Endpoints

| Method & Path | Purpose | Concurrency / Safety Mechanism |
| --- | --- | --- |
| `GET /api/health` | Service & PostgreSQL readiness check | Live `SELECT 1` DB probe |
| `GET /api/trucks` | List refrigerated trucks, hubs, and live pallet counts | PostgreSQL read |
| `GET /api/hubs` | List seeded regional cold-chain hubs | PostgreSQL read |
| `POST /api/bookings` | Single-truck or multi-truck split pallet booking | `Idempotency-Key` + ascending UUID `SELECT ... FOR UPDATE` + ACID rollback |
| `POST /api/iot/alerts` | Ingest mid-route IoT cooling failure webhook & generate rescue plans | `Idempotency-Key` + partial unique active-incident index + Local AI Planner |
| `GET /api/incidents` | List open/resolved cooling incidents with ranked rescue plans | Joined plans + deterministic safety flags |
| `POST /api/incidents/:id/approve` | Approve & commit a rescue transfer plan | Optimistic lock (`expectedVersion`) + Stage 3 `SELECT ... FOR UPDATE` |
| `GET /api/audit-logs` | Filterable, append-only operational audit trail | Supports `eventType`, `entityType`, `limit` filters |
| `GET /api/events/stream` | Real-time Server-Sent Events stream | NestJS `@Sse()` + Nginx `proxy_buffering off;` |
| `POST /api/admin/reset` | Truncate & re-seed initial hubs, trucks, and shipments | Transactional clean-slate reset + `SYSTEM_RESET` SSE broadcast |

---

## Interactive Operations Console & Simulator Walkthrough

Open `http://localhost:5173` immediately after `docker compose up --build`. Confirm the header badge reads **`Connected (Live)`**, KPIs show **8 Active Trucks** (`-20°C` Frozen & `2–8°C` Chilled), and the **Live Fleet & Pallet Capacity Grid** displays all 8 trucks.

1. **Simulator 1 — Flash-Surge & Split-Booking (`Run 50-Req Flash Surge`):**
   - Fires **50 concurrent single-truck and multi-truck split bookings** against the same frozen fleet simultaneously.
   - **Verified Result:** Result ribbon displays `Confirmed: <N> | Atomic Rollbacks: <M> | Oversold: 0`. No truck ever drops below `0` available pallets, and failed split legs leave zero partial reservations.
   - Click **`Reset Seed Data`** in the header to restore the clean initial dataset.

2. **Simulator 2 — ERP & IoT Retry Storm (`Run 20x Retry Storm`):**
   - Fires **20 simultaneous identical booking requests** sharing a single `Idempotency-Key`.
   - **Verified Result:** Result ribbon displays `Executed Once: 1 | Idempotent Replays: 19 | Double-Booked: 0`. Capacity is deducted strictly once, 19 requests receive `X-Idempotent-Replay: true`, and `IDEMPOTENT_REPLAY` entries stream into the Audit Trail.

3. **Simulator 3 — Mid-Route Cooling Failure & Local AI Rescue Planner (`Trigger Cooling Failure`):**
   - Triggers an IoT cooling failure alert on an active carrying truck (e.g., `TRK-FRZ-01`, 6 frozen pallets at risk).
   - **Verified Result:** Truck flips to `Cooling Failure` in real time via SSE. The **Emergency Triage & Local AI Rescue Planner** panel populates ranked single/split rescue plans, each displaying deterministic proof chips (`Temperature Match`, `Capacity Verified`, `Arrives Before Spoilage`) and local AI weighted scoring rationale.

4. **Simulator 4 — Simultaneous Dispatcher Override Race (`Run Approval Race (Rev 1)`):**
   - Fires two competing approvals (`Dispatcher Alpha` vs. `Dispatcher Beta`) against the open incident's current revision (`Rev 1`) at the exact same millisecond.
   - **Verified Result:** Result ribbon displays `Approved: Dispatcher Alpha (Rev 1 → 2) | Blocked: Dispatcher Beta (Conflict Rejected)`. Exactly one rescue transfer commits (`Rescue Plan Approved` in the Audit Trail), rescue truck pallets decrement once, and both the winning approval and `Competing Approval Rejected` conflict are recorded permanently in the Audit Trail.

5. **Manual Single / Split Booking Drawer (`Manual Split-Booking`):**
   - Click **`Manual Split-Booking`** to open the `DrawerWithHeader` booking form, configure single-truck or split-truck legs, supply or reuse a **Request Protection Key**, and click **`Confirm Atomic Booking`** to observe instant capacity deduction or safe duplicate replay.

6. **Filterable Immutable Audit Trail:**
   - Filter the bottom audit table by human-readable event chips (`All Events`, `Booking Confirmed`, `Split Booking Rolled Back`, `Booking Rejected`, `Duplicate Request Replayed`, `Cooling Incident Opened`, `Rescue Plan Approved`, `Competing Approval Rejected`).

---

## Automated Verification Commands

Run unit, integration, and end-to-end tests across both **Backend** and **Frontend** (with Docker Compose running on `localhost:5173` and PostgreSQL on `localhost:5433`):

```bash
# 1. Backend: Build + Unit Tests + PostgreSQL Integration Tests + Concurrency/Race E2E Suites
cd backend
npm run build
npm run test:unit
DB_HOST=127.0.0.1 DB_PORT=5433 npm run test:integration
DB_HOST=127.0.0.1 DB_PORT=5433 npm run test:e2e

# 2. Frontend: Strict Typecheck + ESLint + Unit Tests + Redux-Saga Integration Tests + Live Browser E2E
cd ../frontend
npx tsc --noEmit
npm run lint
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

---

## Repository Structure

```text
rajtech-task/
├── docs/                                   # Product, flow, UI, technical, DB, and execution specs
│   ├── 01_prd.md                           # Product Requirements Document
│   ├── 02_app_flow.md                      # End-to-end concurrency & triage flows
│   ├── 03_ui_spec.md                       # Operations Console & Chaos Simulators UI spec
│   ├── 04_trd.md                           # Technical architecture & module conventions
│   ├── 05_db_schema.md                     # PostgreSQL schema & src/db/ entity layout
│   └── 06_plan.md                          # Milestone-by-milestone execution checklist
│
├── backend/                                # NestJS + TypeScript + TypeORM REST & SSE API
│   ├── src/
│   │   ├── db/                             # Centralized TypeORM data layer
│   │   │   ├── data-source.ts              # TypeORM DataSource (synchronize: false)
│   │   │   ├── enums/                      # PostgreSQL enums (*.enums.ts)
│   │   │   ├── entities/                   # Centralized TypeORM entities (*.entity.ts)
│   │   │   ├── migrations/                 # Timestamped TypeORM migrations
│   │   │   ├── seed.service.ts             # Idempotent seed service
│   │   │   └── seed.ts                     # CLI seed entrypoint executed on container boot
│   │   ├── modules/                        # Feature modules (DTOs/ + repository + service + controller + module)
│   │   │   ├── health/                     # GET /api/health
│   │   │   ├── fleet/                      # GET /api/trucks, GET /api/hubs
│   │   │   ├── bookings/                   # POST /api/bookings (+ idempotency/ sub-feature)
│   │   │   ├── incidents/                  # POST /api/iot/alerts, GET/POST /api/incidents (+ rescue-plans/)
│   │   │   ├── audit/                      # GET /api/audit-logs (append-only audit trail)
│   │   │   ├── events/                     # GET /api/events/stream (@Sse())
│   │   │   └── simulator/                  # POST /api/admin/reset & chaos test helpers
│   │   ├── common/                         # Global HttpExceptionFilter & shared utilities
│   │   ├── constants/                      # Shared HTTP & domain constants
│   │   ├── interfaces/                     # Shared TypeScript interfaces
│   │   ├── utils/                          # Core & response utilities
│   │   ├── app.module.ts                   # Root NestJS module
│   │   └── main.ts                         # Bootstrap: ValidationPipe, HttpExceptionFilter, CORS, Swagger (/swagger)
│   ├── test/                               # Live PostgreSQL concurrency & race-condition E2E tests
│   ├── Dockerfile                          # Multi-stage Node 22 build + auto migration & seed startup
│   ├── docker-entrypoint.sh                # Runs migration:run -> seed -> node dist/main
│   ├── .env.example                        # Local PostgreSQL environment template
│   └── package.json                        # Backend dependencies, TypeORM scripts, and Jest config
│
├── frontend/                               # React + Vite + TypeScript + Material UI / convertupleads-theme Console
│   ├── public/                             # Static public assets
│   ├── src/
│   │   ├── components/                     # Minimalist white MUI / convertupleads-theme components + *.module.scss
│   │   │   ├── OpsHeader.tsx (+ .module.scss)
│   │   │   ├── ChaosSimulatorBar.tsx (+ .module.scss)
│   │   │   ├── FleetCapacityGrid.tsx (+ .module.scss)
│   │   │   ├── EmergencyTriagePanel.tsx (+ .module.scss)
│   │   │   ├── ManualBookingDrawer.tsx (+ .module.scss)
│   │   │   ├── AuditTrailPanel.tsx (+ .module.scss)
│   │   │   └── ToastContainer.tsx (+ .module.scss)
│   │   ├── hooks/
│   │   │   └── useSseStream.ts             # Live EventSource('/api/events/stream') auto-sync hook
│   │   ├── services/                       # Zero-auth Axios domain services
│   │   │   ├── api/httpRequest.ts          # Axios instance (/api) + postWithMeta
│   │   │   ├── fleet.service.ts
│   │   │   ├── bookings.service.ts
│   │   │   ├── incidents.service.ts
│   │   │   ├── audit.service.ts
│   │   │   └── simulator.service.ts
│   │   ├── state/                          # Redux Toolkit + Redux-Saga store
│   │   │   ├── features/                   # 4-file modules (interface, slice, selector, saga)
│   │   │   │   ├── fleet/
│   │   │   │   ├── bookings/
│   │   │   │   ├── incidents/
│   │   │   │   ├── audit/
│   │   │   │   ├── simulator/
│   │   │   │   └── snackbar/
│   │   │   ├── rootReducer.ts
│   │   │   ├── rootSaga.ts
│   │   │   └── store.ts
│   │   ├── types/coldchain.types.ts        # Shared TypeScript API & UI models
│   │   ├── App.tsx (+ App.module.scss)     # Operations Console root application
│   │   └── main.tsx                        # ThemeProvider (convertupleads-theme) + Redux Provider mount
│   ├── Dockerfile                          # Multi-stage Vite build served via Nginx
│   ├── nginx.conf                          # Reverse proxy /api/* -> backend:3000 (SSE proxy_buffering off)
│   ├── .env.example                        # Frontend environment template
│   ├── vite.config.ts                      # Vite config with /api dev proxy & modern Sass compiler
│   └── package.json                        # Frontend dependencies and build scripts
│
├── docker-compose.yml                      # Single-command stack: postgres, backend, frontend
├── git-log.md                              # Original, unmodified AI coding agent prompt & command log
├── .gitignore                              # Unified root monorepo ignore rules
└── README.md                               # Project overview, Docker run guide, and simulator walkthrough
```
