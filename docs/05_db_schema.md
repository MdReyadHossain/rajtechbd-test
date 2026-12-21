# Database Schema Specification (DB_SCHEMA.md)

**Database:** PostgreSQL 16\
**ORM:** TypeORM (with explicit migrations enabled; `synchronize: false` in production/Docker)\
**Code Layout:** Centralized under `backend/src/db/`

---

## 0. TypeORM File Layout (`backend/src/db/`)

All database definitions, entities, migrations, and seed logic live centrally under `backend/src/db/`:

```text
backend/src/db/
├── data-source.ts                          # TypeORM DataSource & CLI config
├── enums/
│   └── cold-chain.enums.ts                 # PostgreSQL enum definitions
├── entities/
│   ├── hub.entity.ts                       # Table: hubs
│   ├── truck.entity.ts                     # Table: trucks
│   ├── shipment.entity.ts                  # Table: shipments
│   ├── shipment-allocation.entity.ts       # Table: shipment_allocations
│   ├── idempotency-key.entity.ts           # Table: idempotency_keys
│   ├── cooling-incident.entity.ts          # Table: cooling_incidents
│   ├── rescue-plan.entity.ts               # Table: rescue_plans
│   └── audit-log.entity.ts                 # Table: audit_logs
├── migrations/
│   └── <timestamp>-initial-coldchain-schema.ts
├── seed.service.ts                         # Reusable idempotent SeedService
└── seed.ts                                 # CLI seed entrypoint for Docker startup
```

---

## 1. Enums

* `temp_zone_enum`: `'FROZEN_MINUS_20'` ($-20^\circ\text{C}$), `'CHILLED_2_TO_8'` ($2\text{--}8^\circ\text{C}$)
* `truck_status_enum`: `'ACTIVE'`, `'COOLING_FAILURE'`, `'RESCUE_IN_PROGRESS'`, `'OFFLINE'`
* `shipment_status_enum`: `'CONFIRMED'`, `'IN_RESCUE'`, `'RESCUED'`, `'CANCELLED'`
* `incident_status_enum`: `'OPEN'`, `'RESCUE_DISPATCHED'`, `'RESOLVED'`
* `rescue_plan_status_enum`: `'PROPOSED'`, `'APPROVED'`, `'SUPERSEDED'`, `'FAILED'`
* `idempotency_status_enum`: `'IN_PROGRESS'`, `'COMPLETED'`

---

## 2. Table Definitions

### `hubs`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `code` | `VARCHAR(20)` | `UNIQUE NOT NULL` (e.g., `HUB-DHK`, `HUB-CTG`) |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `lat` | `DOUBLE PRECISION` | `NOT NULL` |
| `lng` | `DOUBLE PRECISION` | `NOT NULL` |

### `trucks`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `code` | `VARCHAR(30)` | `UNIQUE NOT NULL` (e.g., `TRK-FRZ-01`) |
| `temp_zone` | `temp_zone_enum` | `NOT NULL` |
| `current_temp_c` | `DOUBLE PRECISION` | `NOT NULL` |
| `total_capacity` | `INTEGER` | `NOT NULL CHECK (total_capacity > 0)` |
| `available_pallets` | `INTEGER` | `NOT NULL CHECK (available_pallets >= 0 AND available_pallets <= total_capacity)` |
| `status` | `truck_status_enum` | `NOT NULL DEFAULT 'ACTIVE'` |
| `origin_hub_id` | `UUID` | `REFERENCES hubs(id)` |
| `destination_hub_id` | `UUID` | `REFERENCES hubs(id)` |
| `current_lat` | `DOUBLE PRECISION` | `NOT NULL` |
| `current_lng` | `DOUBLE PRECISION` | `NOT NULL` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `shipments`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `reference_code` | `VARCHAR(50)` | `UNIQUE NOT NULL` |
| `cargo_type` | `VARCHAR(100)` | `NOT NULL` (e.g., `mRNA Vaccines`, `Fresh Tuna`) |
| `temp_zone` | `temp_zone_enum` | `NOT NULL` |
| `total_pallets` | `INTEGER` | `NOT NULL CHECK (total_pallets > 0)` |
| `spoilage_window_minutes` | `INTEGER` | `NOT NULL DEFAULT 60` |
| `status` | `shipment_status_enum` | `NOT NULL DEFAULT 'CONFIRMED'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `shipment_allocations`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `shipment_id` | `UUID` | `NOT NULL REFERENCES shipments(id) ON DELETE CASCADE` |
| `truck_id` | `UUID` | `NOT NULL REFERENCES trucks(id)` |
| `pallets` | `INTEGER` | `NOT NULL CHECK (pallets > 0)` |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `idempotency_keys`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `key` | `VARCHAR(128)` | `PRIMARY KEY` |
| `endpoint` | `VARCHAR(100)` | `NOT NULL` |
| `status` | `idempotency_status_enum` | `NOT NULL DEFAULT 'IN_PROGRESS'` |
| `response_status` | `INTEGER` | `NULL` |
| `response_body` | `JSONB` | `NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `cooling_incidents`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `truck_id` | `UUID` | `NOT NULL REFERENCES trucks(id)` |
| `reported_temp_c` | `DOUBLE PRECISION` | `NOT NULL` |
| `remaining_spoilage_minutes` | `INTEGER` | `NOT NULL` |
| `distressed_pallets` | `INTEGER` | `NOT NULL` |
| `status` | `incident_status_enum` | `NOT NULL DEFAULT 'OPEN'` |
| `approved_plan_id` | `UUID` | `NULL` |
| `approved_by` | `VARCHAR(80)` | `NULL` |
| `version` | `INTEGER` | `NOT NULL DEFAULT 1` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

*Index:* Partial unique index `CREATE UNIQUE INDEX idx_one_open_incident_per_truck ON cooling_incidents(truck_id) WHERE status = 'OPEN';` to prevent duplicate open incidents for the same truck.

### `rescue_plans`

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `incident_id` | `UUID` | `NOT NULL REFERENCES cooling_incidents(id) ON DELETE CASCADE` |
| `rank` | `INTEGER` | `NOT NULL` |
| `ai_score` | `DOUBLE PRECISION` | `NOT NULL` |
| `eta_minutes` | `INTEGER` | `NOT NULL` |
| `allocations_json` | `JSONB` | `NOT NULL` (`[{ truckId, truckCode, pallets, etaMinutes }]`) |
| `deterministic_checks_json` | `JSONB` | `NOT NULL` (`{ tempMatch, capacityVerified, withinSpoilageWindow }`) |
| `rationale` | `TEXT` | `NOT NULL` |
| `status` | `rescue_plan_status_enum` | `NOT NULL DEFAULT 'PROPOSED'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `audit_logs` (Append-Only)

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `event_type` | `VARCHAR(60)` | `NOT NULL` |
| `actor` | `VARCHAR(80)` | `NOT NULL` (e.g., `ERP-WH-01`, `Dispatcher_Alpha`, `AI_PLANNER`) |
| `entity_type` | `VARCHAR(50)` | `NOT NULL` |
| `entity_id` | `VARCHAR(100)` | `NOT NULL` |
| `version` | `INTEGER` | `NULL` |
| `details` | `JSONB` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

---

## 3. Initial Seed Dataset

Seed automatically on first boot (and on `POST /api/admin/reset`):

* **4 Regional Hubs:** Dhaka (`HUB-DHK`), Chattogram (`HUB-CTG`), Sylhet (`HUB-SYL`), Rajshahi (`HUB-RAJ`) with realistic lat/lng coordinates.
* **8 Active Refrigerated Trucks:**
  * 4 Frozen ($-20^\circ\text{C}$) trucks with capacities between 10 and 16 pallets and realistic mid-route coordinates.
  * 4 Chilled ($2\text{--}8^\circ\text{C}$) trucks with capacities between 10 and 16 pallets.
* **3 Pre-Booked Active Shipments** so that triggering a cooling failure immediately has distressed cargo ready for rescue.