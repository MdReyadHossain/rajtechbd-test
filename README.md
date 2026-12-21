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
├── frontend/                               # React + Vite + TypeScript Operations Console
│   ├── public/                             # Static public assets
│   ├── src/
│   │   ├── services/api/                   # Axios API client (/api base URL)
│   │   ├── App.tsx                         # Operations Console root application
│   │   ├── main.tsx                        # React entry point
│   │   └── index.css                       # Dark-mode Operations Console styles
│   ├── Dockerfile                          # Multi-stage Vite build served via Nginx
│   ├── nginx.conf                          # Reverse proxy /api/* -> backend:3000 (SSE proxy_buffering off)
│   ├── .env.example                        # Frontend environment template
│   ├── vite.config.ts                      # Vite config with /api dev proxy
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
- **Stack**: React 18, TypeScript, Vite, Axios, served in Docker via Nginx (`:5173`) with `/api/*` reverse-proxied to `backend:3000` (`proxy_buffering off;` for live SSE).
- **Architecture**: Direct-load dark-mode Operations Console (zero login/auth screens) displaying live fleet capacity, emergency triage with local AI rescue plans, 4 one-click chaos simulators, and the real-time immutable audit trail.
