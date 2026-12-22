# Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

Single-command Docker build & run:

```bash
docker compose up --build
```

Monorepo containing both the **Frontend** (React + TypeScript + Vite) and **Backend** (NestJS + TypeORM + PostgreSQL) applications in a single repository, with zero authentication and zero external cloud/API dependencies.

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
│   │   │   ├── enums/                      # PostgreSQL enums (*.enum.ts)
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
│   │   └── main.ts                         # Bootstrap: ValidationPipe, HttpExceptionFilter, CORS, Swagger (/swagger & /swagger/index.html)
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
├── .gitignore                              # Unified root monorepo ignore rules
└── README.md                               # Project overview and folder structure
```

---

## Short Descriptions

### Backend (`backend/`)
- **Stack**: NestJS 11, TypeScript, TypeORM (`synchronize: false`) with PostgreSQL 16 (`pg`), Swagger (`/swagger` and `/swagger/index.html`), Jest.
- **Folder Convention**:
  - **`src/db/`**: Centralizes `data-source.ts`, PostgreSQL `enums/`, all TypeORM `entities/*.entity.ts`, timestamped `migrations/`, and idempotent `seed.service.ts` / `seed.ts`.
  - **`src/modules/<feature>/`**: Each domain module encapsulates its own `DTOs/` folder, `*.repository.ts`, `*.service.ts`, `*.controller.ts`, and `*.module.ts` (with nested sub-feature folders such as `bookings/idempotency/` and `incidents/rescue-plans/`).
- **Concurrency & Reliability**: Row-level locking (`SELECT ... FOR UPDATE`) with deterministic lock ordering, DB-enforced idempotency keys, optimistic concurrency control (`version`), append-only audit logs, and a 100% local deterministic-first AI rescue planner.

### Frontend (`frontend/`)
- **Stack**: React 18, TypeScript, Vite, Material UI (`@mui/material` + `@mui/icons-material`) + `convertupleads-theme`, SCSS Modules (`*.module.scss`), Redux Toolkit, Redux-Saga (`typed-redux-saga`), and Axios, served in Docker via Nginx (`:5173`) with `/api/*` reverse-proxied to `backend:3000` (`proxy_buffering off;` for live SSE).
- **Architecture**:
  - **Minimalist White Theme & Tooltips**: Pure white light theme using `convertupleads-theme` (`ThemeProvider`, `CssBaseline`, `DrawerWithHeader`, `Table`, `Button`, `Chip`, `Tooltip`) with zero custom themes, zero gradients, and helpful Material UI `Tooltip`s across all features and buttons.
  - **Redux Toolkit + Redux-Saga Flow**: Strict `Component (useDispatch/useSelector) -> Slice (base / Success / Failed / reset) -> Saga -> Service -> Axios` architecture across 6 feature modules (`fleet`, `bookings`, `incidents`, `audit`, `simulator`, `snackbar`) with zero authentication.
