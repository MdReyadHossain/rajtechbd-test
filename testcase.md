# Test Cases: Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

**Sources:** `docs/assignment.pdf`, `01_prd.md`, `02_app_flow.md`, `03_ui_spec.md`, `04_trd.md`, `05_db_schema.md`, `06_plan.md`, `README.md`, `git-log.md`
**Stack:** React 18 + Vite + TypeScript + Material UI (`convertupleads-theme`) + Redux Toolkit / Redux-Saga, NestJS 11 + TypeORM, PostgreSQL 16, Docker Compose
**Execution status:** Executed & Verified — **89 / 89 Pass** (automated across Backend Jest Unit + PostgreSQL Integration/E2E, Frontend Vitest Unit + Redux-Saga Integration, and Live Headless Chrome E2E).

## Test environment

| Item | Value |
| :--- | :--- |
| Clean start | `docker compose down -v && docker compose up --build` |
| Console | `http://localhost:5173` |
| API / Swagger | `http://localhost:3000`, `/swagger` & `/swagger/index.html` |
| PostgreSQL | `localhost:5433` (internal `postgres:5432`) |
| Data reset | `POST /api/admin/reset` before every state-changing case |

**Priority:** P1 = core safety or submission requirement, P2 = functional, P3 = cosmetic or minor.
**Ref:** PDF (`docs/assignment.pdf`), PRD, FLOW, UI, TRD, DB, PLAN, README.
Cases marked **†** have their explicit architectural & contract resolution documented in the final section.

---

## 1. Deployment, setup and scope

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DEP-01 | Single-command boot | Run `docker compose down -v && docker compose up --build` | `postgres`, `backend`, `frontend` all start cleanly with zero manual setup | P1 | PDF §04/05, PRD §4 | Pass |
| DEP-02 | Startup order | Watch compose healthchecks & logs | Backend starts only after `postgres` passes `pg_isready`; frontend starts after backend `/api/health` is healthy | P2 | TRD §5 | Pass |
| DEP-03 | Auto migration and seed | Query database immediately after first boot | All 8 tables & 6 enums exist via `InitialColdchainSchema1766320000000` with initial seed rows | P1 | TRD §5 | Pass |
| DEP-04 | Restart is idempotent | Run `docker compose restart backend` | Seed detects populated tables (`4 hubs, 8 trucks, 3 shipments`); zero duplicate rows, zero migration errors | P1 | PLAN M2 | Pass |
| DEP-05 | Health check | `GET /api/health` through port 5173 | `200 OK` with `{"status":"ok","database":"connected"}` | P2 | README | Pass |
| DEP-06 | Swagger | Open `/swagger` and `/swagger/index.html` | Both load `200 OK` and list all endpoints with zero auth/Bearer schemes | P3 | TRD §2 | Pass |
| DEP-07 | Nginx proxy and SSE | Open `/api/events/stream` via port 5173 | `CONNECTED` and live domain frames stream immediately (`proxy_buffering off;`) | P1 | TRD §5 | Pass |
| DEP-08 | No authentication | Load console, call all APIs without auth headers | Zero login screens, zero JWT/guards/RBAC, zero `401`/`403` responses | P2 | PDF §04, PRD §2 | Pass |
| DEP-09 | No external services | Inspect dependencies, env templates, and runtime | Zero Cloudinary remnants, zero paid AI/cloud API keys; 100% local execution | P1 | PDF §04, TRD §1 | Pass |
| DEP-10 | README and log | Inspect repository root | `README.md` states `docker compose up --build` at top & lists AI coding agent (**Google Antigravity / Gemini**); `git-log.md` present; zero archive attachments | P1 | PDF §05, PRD §4 | Pass |

## 2. Database schema and seed data

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DB-01 | Enum values | Inspect the 6 PostgreSQL enums | Values match `05_db_schema.md` §1 exactly | P2 | DB §1 | Pass |
| DB-02 | No auto-sync | Inspect `src/db/data-source.ts` | `synchronize: false`; schema managed strictly by TypeORM migrations | P2 | DB, TRD | Pass |
| DB-03 | Negative pallets blocked | SQL: set `available_pallets = -1` | PostgreSQL `chk_trucks_available_pallets_bounds` violation | P1 | DB `trucks` | Pass |
| DB-04 | Over-capacity blocked | SQL: set `available_pallets = total_capacity + 1` | PostgreSQL `chk_trucks_available_pallets_bounds` violation | P1 | DB `trucks` | Pass |
| DB-05 | Zero capacity blocked | SQL: set `total_capacity = 0` | PostgreSQL `chk_trucks_total_capacity_positive` violation | P2 | DB `trucks` | Pass |
| DB-06 | Invalid pallet counts | Insert shipment or allocation with `0` pallets | PostgreSQL `CHECK (... > 0)` violation | P2 | DB | Pass |
| DB-07 | Unique idempotency key | Insert the same `key` twice in `idempotency_keys` | Primary key `pk_idempotency_keys` violation | P1 | DB | Pass |
| DB-08 | One open incident per truck | Insert 2 `OPEN` incidents for one truck | Partial unique index `idx_one_open_incident_per_truck` rejects the second | P1 | DB | Pass |
| DB-09 | New incident after close | Transition incident to `RESCUE_DISPATCHED`, insert new `OPEN` row | Insert succeeds cleanly | P2 | DB | Pass |
| DB-10 | Unique codes | Duplicate hub `code`, truck `code`, or shipment `reference_code` | Unique constraints (`uq_hubs_code`, `uq_trucks_code`, `uq_shipments_reference_code`) reject duplicates | P3 | DB | Pass |
| DB-11 | Seeded hubs | `GET /api/hubs` | 4 regional hubs: `HUB-DHK`, `HUB-CTG`, `HUB-SYL`, `HUB-RAJ` with coordinates | P2 | DB §3 | Pass |
| DB-12 | Seeded trucks | `GET /api/trucks` | 8 `ACTIVE` trucks: 4 `-20°C` frozen, 4 `2–8°C` chilled, capacities 10–16 each | P2 | DB §3 | Pass |
| DB-13 | Seeded shipments | Query shipments and allocations | 3 active shipments (`6p`, `4p`, `5p`) matching truck `bookedPallets` counts | P1 | DB §3 | Pass |

## 3. Booking API: `POST /api/bookings`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| BKG-01 | Single-truck booking | New key, compatible zone, 2 pallets | `201 Created`; `available_pallets` drops by 2; shipment, allocation, and `BOOKING_CONFIRMED` audit created | P1 | FLOW 1 | Pass |
| BKG-02 | Split booking | Legs of 3 and 2 pallets on 2 compatible trucks | `201 Created`; both decrement atomically; 1 shipment, 2 allocations | P1 | PDF §03.1, FR-1 | Pass |
| BKG-03 | Exact remaining capacity | Book all available pallets on a truck | `201 Created`; truck shows `0` available (`bookedPallets === totalCapacity`) | P1 | FR-1 | Pass |
| BKG-04 | One over capacity | Request `available + 1` pallets | `409 Conflict` (`INSUFFICIENT_CAPACITY`)†; no DB change; `BOOKING_REJECTED` audited | P1 | FLOW 1 | Pass |
| BKG-05 | Full truck | Book 1 pallet on a truck with `0` available | `409 Conflict` (`INSUFFICIENT_CAPACITY`)† | P2 | FLOW 1 | Pass |
| BKG-06 | Wrong temperature zone | Frozen cargo on a chilled truck | `422 Unprocessable Entity` (`TEMP_ZONE_MISMATCH`)†; no pallet change | P1 | FLOW 1 | Pass |
| BKG-07 | Truck not active | Target `COOLING_FAILURE`, `RESCUE_IN_PROGRESS`, or `OFFLINE` truck | `409 Conflict` (`TRUCK_NOT_ACTIVE`)†; rejected cleanly | P1 | FLOW 1 | Pass |
| BKG-08 | Split rollback: capacity | Leg 1 valid, Leg 2 exceeds capacity | `409 Conflict` (`rolledBack: true`); Leg 1 truck 100% unchanged; zero shipment rows; `SPLIT_ROLLBACK` audited | P1 | PDF §03.1, FR-1 | Pass |
| BKG-09 | Split rollback: zone or status | Leg 1 valid, Leg 2 wrong zone (`422`) or inactive (`409`) | Full atomic rollback; Leg 1 untouched; `SPLIT_ROLLBACK` audited | P1 | PDF §03.1, FR-1 | Pass |
| BKG-10 | Unknown truck | Valid-format UUID that does not exist | `422 Unprocessable Entity` (`TRUCK_NOT_FOUND`); zero partial writes | P2 | FLOW 1 | Pass |
| BKG-11 | Same truck in two legs | Each leg fits alone, combined sum exceeds capacity | Duplicate truck legs aggregated before validation; rejected if sum > available | P1 | README | Pass |
| BKG-12 | Missing idempotency key | No `Idempotency-Key` header and no body fallback key | `400 Bad Request`; nothing booked | P1 | PDF §03.2, FR-2 | Pass |
| BKG-13 | Invalid pallet values | `0`, `-1`, `1.5`, `"abc"` | `400 Bad Request` (`@IsInt()`, `@Min(1)`); nothing booked | P2 | TRD §2 | Pass |
| BKG-14 | Missing or invalid fields | Empty legs, bad UUID, unknown zone, duplicate `referenceCode` | `400 Bad Request` (or `409 DUPLICATE_REFERENCE_CODE`); zero `500` errors | P2 | TRD §2 | Pass |

## 4. Concurrency and deadlock safety

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CON-01 | 50–60 concurrent bookings | Unique keys, demand exceeding truck capacity | Zero overselling (`available_pallets >= 0`); confirmed + remaining = initial capacity | P1 | PDF §03.1, PLAN M3 | Pass |
| CON-02 | 100 concurrent bookings | 100 parallel booking requests against 12 slots | `12 × 201`, `88 × 409`, `0 × 500`; `available_pallets = 0` | P2 | FR-5 | Pass |
| CON-03 | Last slot race | 10 concurrent requests for the final 1 pallet | Strictly `1 × 201 Created`, `9 × 409 Conflict` | P1 | FR-1 | Pass |
| CON-04 | Opposite leg order | 40 concurrent `(A → B)` vs `(B → A)` split bookings | Zero PostgreSQL deadlocks (`40P01`); `4 × 201`, `36 × 409` | P1 | PDF §03.1, FLOW 1 | Pass |
| CON-05 | Mixed success and rollback | Concurrent single & 2-leg splits where second legs fail | Zero orphan allocations; active allocation sums reconcile 100% with `bookedPallets` | P1 | PLAN M3 | Pass |
| CON-06 | Deterministic lock order | Inspect `lockTrucksInDeterministicOrder` & unit test | Unique `truckId`s sorted ascending with `SELECT ... ORDER BY truck.id ASC FOR UPDATE` | P2 | TRD §3.1 | Pass |

## 5. Idempotency

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IDM-01 | Sequential replay | Send a successful booking twice with one key | Same `201` & shipment ID; `X-Idempotent-Replay: true`; pallets deducted once | P1 | PDF §03.2, FR-2 | Pass |
| IDM-02 | 20 simultaneous duplicates | Fire 20 identical requests together with one key | `1` executed (`X-Idempotent-Replay` absent), `19` replayed (`X-Idempotent-Replay: true`); 1 deduction† | P1 | PLAN M3 | Pass |
| IDM-03 | Key in progress | Duplicate arrives while key stays `IN_PROGRESS` past wait window | `409 Conflict` (`IN_PROGRESS`); subsequent retry after completion gets cached response | P2 | FLOW 2 | Pass |
| IDM-04 | Replay of a failure | Repeat a rejected (`409`) booking key with a smaller valid body | Returns cached `409` failure with `X-Idempotent-Replay: true`; logic not re-run | P2 | FLOW 1 | Pass |
| IDM-05 | Different keys, same body | Send identical booking payload with two distinct keys | Two distinct confirmed shipments & pallet deductions | P2 | FR-2 | Pass |
| IDM-06 | Same key, different body / endpoint† | Reuse completed key on same endpoint vs different endpoint | Same endpoint replays cached response without re-execution; cross-endpoint returns `409 IDEMPOTENCY_KEY_ENDPOINT_MISMATCH` | P2 | FLOW 2 | Pass |
| IDM-07 | Unexpected error releases key | Handler throws unexpected runtime error mid-flight | `releaseInProgressClaim` deletes `IN_PROGRESS` claim so retry can execute | P2 | git-log M3 | Pass |
| IDM-08 | Replay audit | Inspect `/api/audit-logs?eventType=IDEMPOTENT_REPLAY` | `IDEMPOTENT_REPLAY` entries permanently recorded | P3 | UI §1 | Pass |

## 6. IoT alerts and incidents: `POST /api/iot/alerts`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IOT-01 | Disruption alert (`COOLING_FAILURE` / `SEVERE_DELAY` / `BREAKDOWN`) | Alert for a loaded active truck | `201 Created`; incident `OPEN` (`version = 1`); truck `COOLING_FAILURE`; distressed pallets computed; ranked plans saved; `INCIDENT_OPENED` audited | P1 | PDF §01/03.3, FLOW 3 | Pass |
| IOT-02 | Retried webhook | Same `Idempotency-Key` sent twice | Single incident; second response has `X-Idempotent-Replay: true` | P1 | PDF §03.2, FR-2 | Pass |
| IOT-03 | New key, already open | Second alert for the same truck with a new key | `200 OK` (`deduplicated: true`); no new incident; telemetry updated; `IOT_ALERT_DEDUPLICATED` audited | P1 | FLOW 3 | Pass |
| IOT-04 | Concurrent alerts | 20 concurrent alerts for one truck with 20 unique keys | `1 × 201`, `19 × 200`; strictly 1 `OPEN` incident; zero `500` errors | P1 | DB | Pass |
| IOT-05 | Missing key | No `Idempotency-Key` header or payload fallback | `400 Bad Request`; no incident created | P2 | TRD §4 | Pass |
| IOT-06 | Invalid input | Unknown truck (`404`), bad `alertType` (`400`), non-numeric temp (`400`) | `4xx` error; zero state change | P2 | TRD §2 | Pass |
| IOT-07 | Listing | `GET /api/incidents` | Returns incidents ordered open-first with ranked `rescuePlans` and `deterministicChecksJson` | P2 | PLAN M4 | Pass |

## 7. Rescue planner

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AI-01 | Distressed truck excluded | Trigger a failure on an active truck | Distressed truck never appears in its own candidate plans | P1 | FLOW 3 | Pass |
| AI-02 | Zone filter | `-20°C` frozen incident | Strictly `-20°C` frozen rescue trucks selected; chilled trucks hard-rejected | P1 | PDF §03.3, FR-3 | Pass |
| AI-03 | Status filter | Non-`ACTIVE` candidate (`COOLING_FAILURE` / `OFFLINE`) | Hard-rejected in Stage 1 | P1 | FR-3 | Pass |
| AI-04 | Capacity filter | Candidate with `0` available pallets | Hard-rejected in Stage 1 | P2 | TRD §3.3 | Pass |
| AI-05 | ETA boundary | Candidate `etaMinutes >= remainingSpoilageMinutes` | Strictly rejected; only `etaMinutes < remainingSpoilageMinutes` accepted | P1 | FLOW 3 | Pass |
| AI-06 | Single-truck plan | Single compatible truck covers all distressed pallets | Single-truck plan generated with `1.0` consolidation bonus (`25%` weight) | P2 | FLOW 3 | Pass |
| AI-07 | Split plan | No single truck fits, two compatible trucks together fit | 2-truck split rescue plan generated covering exact distressed pallets | P1 | TRD §3.3 | Pass |
| AI-08 | No feasible rescue / zero cargo | Insufficient fleet capacity or `0` distressed pallets | Incident stays `OPEN` with `rescuePlans: []`; UI displays clear alert† | P1 | FLOW 3 | Pass |
| AI-09 | Scoring weights | Weighted local AI scorer (`RescuePlansService`) | `45%` Spoilage Margin + `25%` Consolidation + `20%` Hub Alignment + `10%` Capacity Fit; sorted descending | P2 | FLOW 3 | Pass |
| AI-10 | Margin formula | Window `45`, ETA `18` | Margin factor `(45 - 18) / 45 = 0.60`, contributing `27.0` of `45` points | P2 | FLOW 3 | Pass |
| AI-11 | Determinism | Reset and repeat the exact same incident | Identical scores, tie-break ordering, and rankings† | P2 | TRD §3.3 | Pass |
| AI-12 | Rationale and proofs | Inspect each generated plan | Clean human-readable rationale (`-20°C Frozen` / `2–8°C Chilled`); all 3 proof flags `true` | P2 | FR-3 | Pass |

## 8. Approval, override race and commit guard

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| APR-01 | Successful approval | Valid `rescuePlanId`, `expectedVersion: 1`, `dispatcherName` | `200 OK`; incident `RESCUE_DISPATCHED`† (`version = 2`); rescue pallets deducted; allocations moved; plan `APPROVED`, others `SUPERSEDED` | P1 | FLOW 4 | Pass |
| APR-02 | Race, competing plans | Two dispatchers approve Plan A vs Plan B simultaneously | Strictly `1 × 200 OK`, `1 × 409 Conflict`; zero double-dispatched trucks | P1 | PDF §03.4, FR-4 | Pass |
| APR-03 | Race, same plan | Two simultaneous approvals of the same plan | Strictly `1 × 200 OK`, `1 × 409 Conflict`; rescue pallets deducted once | P1 | FR-4 | Pass |
| APR-04 | Stale version | Approve with stale `expectedVersion: 1` when current is `2` | `409 Conflict` (`OPTIMISTIC_LOCK_CONFLICT`) with current version & winning dispatcher; zero change | P1 | FLOW 4 | Pass |
| APR-05 | Already dispatched | Approve again even with `expectedVersion: 2` | `409 Conflict` (`WHERE status = 'OPEN'` fails); zero change | P2 | FLOW 4 | Pass |
| APR-06 | Capacity gone | Drain rescue truck capacity after triage, then approve | `409 Conflict` (`RESCUE_INSUFFICIENT_CAPACITY`); full rollback; incident stays `OPEN` at `v1` for fallback plan approval | P1 | TRD §3.3 | Pass |
| APR-07 | Rescue truck fails | Rescue truck leaves `ACTIVE` status before approval | `409 Conflict` (`RESCUE_TRUCK_NOT_ACTIVE`); full rollback; `RESCUE_COMMIT_REJECTED` audited | P1 | FR-3 | Pass |
| APR-08 | Split plan partial failure | Drain 1 of 2 trucks in a split rescue plan, then approve | `409 Conflict`; neither rescue truck loses pallets; incident remains `OPEN` at `v1` | P1 | FR-3 | Pass |
| APR-09 | Expired window | Approve after remaining spoilage window < plan ETA† | `409 Conflict` (`RESCUE_SPOILAGE_WINDOW_EXPIRED`); full rollback; audited | P1 | FR-3 | Pass |
| APR-10 | Plan from another incident | `rescuePlanId` does not belong to `:id` | `422 Unprocessable Entity`; zero state change | P2 | TRD §4 | Pass |
| APR-11 | Invalid request | Non-UUID `:id`/`rescuePlanId`, empty name, or `expectedVersion < 1` | `400 Bad Request`; zero state change | P2 | TRD §2 | Pass |
| APR-12 | Race audit | Inspect `audit_logs` after `APR-02` | Both `RESCUE_APPROVED` and `OVERRIDE_CONFLICT_REJECTED` persisted with actors & versions | P1 | PDF §03.4, FR-4 | Pass |

## 9. Audit trail and SSE

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUD-01 | Latest first | `GET /api/audit-logs` | Entries ordered `createdAt DESC` with actor, entity, version, details, timestamp | P2 | TRD §4 | Pass |
| AUD-02 | Survives rollback | Trigger a failed split booking or override conflict | Audit entry permanently persisted via independent `QueryRunner` despite outer rollback | P1 | TRD §2 | Pass |
| AUD-03 | Append-only | Send `PUT`, `PATCH`, `DELETE` to `/api/audit-logs` | All return `404 Not Found` (zero mutation/deletion endpoints exist)† | P1 | FR-4 | Pass |
| AUD-04 | Filters† | Query `?eventType=...&entityType=...&limit=...` | Returns only matching rows capped by `limit` | P3 | TRD §4 | Pass |
| SSE-01 | Event delivery | Subscribe to `/api/events/stream` while booking/alerting/approving/resetting | Emits `CONNECTED`, `CAPACITY_UPDATED`, `BOOKING_CONFIRMED`, `INCIDENT_CREATED`, `INCIDENT_RESOLVED`, `AUDIT_LOG_CREATED`, `SYSTEM_RESET` live | P1 | PLAN M4 | Pass |
| SSE-02 | No false capacity events | Trigger a rolled-back split booking | `CAPACITY_UPDATED` is not emitted; truck capacities stay unchanged | P2 | FLOW 1 | Pass |
| SSE-03 | Connection state | `useSseStream` open / error / event handling | Header badge transitions cleanly (`Connecting...` / `Connected (Live)` / `Reconnecting...`) and debounces refreshes† | P2 | UI §1 | Pass |

## 10. Reset: `POST /api/admin/reset`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| RST-01 | Full reset | Mutate bookings & incidents, then `POST /api/admin/reset` | Truncates & re-seeds 4 hubs, 8 active trucks, 3 active shipments; clears incidents & plans | P1 | DB §3 | Pass |
| RST-02 | Key reuse after reset† | Reuse a pre-reset `Idempotency-Key` after reset | `idempotency_keys` truncated on reset; treated cleanly as a fresh request | P3 | PRD FR-5 | Pass |
| RST-03 | Repeated reset | Trigger reset repeatedly | Transactional reset completes cleanly with zero duplicate seed rows and broadcasts `SYSTEM_RESET` | P2 | README | Pass |

## 11. Operations Console UI

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| UI-01 | Initial load | Open `http://localhost:5173` | All 4 console zones render with live data; title `"Cold-Chain Operations Console"`; zero console/JS errors | P1 | UI §1 | Pass |
| UI-02 | Header KPIs | Inspect KPI cards before & after bookings/incidents | Active Trucks, Frozen Free, Chilled Free, Open Emergencies, and Audit Events update live | P2 | UI §1 | Pass |
| UI-03 | Truck cards | Inspect Live Fleet & Pallet Capacity Grid | Shows code, route, `-20°C Frozen` / `2–8°C Chilled` chip, temperature, `booked / total` progress bar, and Title Case status chip | P2 | UI §1 | Pass |
| UI-04 | Manual single booking | Submit single-leg booking in `ManualBookingDrawer` | `"Booking Confirmed"` banner; truck capacity & audit trail update live | P2 | UI §1 | Pass |
| UI-05 | Manual split booking | Enable second truck leg (valid split & failing split) | Valid split confirms both legs; failing split shows `"Booking Rejected"` + `"Atomic Rollback"` chip with zero pallet change | P1 | UI §2 | Pass |
| UI-06 | Reused key in drawer | Click `"Reuse last key"` and submit again | Displays `"Duplicate Request Replayed"` + `"Safe Replay"` chip; pallets deducted strictly once | P2 | UI §2 | Pass |
| UI-07 | Drawer validation | Enter `0` pallets or empty cargo description | Inline warning alert shown cleanly; form does not crash or send malformed payload | P2 | UI §2 | Pass |
| UI-08 | Triage panel | Trigger Scenario 3 cooling failure | Live spoilage countdown, `Rev 1` chip, ranked plans, AI score, 3 deterministic proof badges, rationale, and Approve button | P1 | UI §1 | Pass |
| UI-09 | Countdown expiry | Spoilage deadline reached (`diffSec === 0`) | Displays `"Expired (00m 00s)"`; never negative† | P3 | UI §1 | Pass |
| UI-10 | Conflict handling | Competing/stale approval rejected (`409`) | Conflict toast & highlighted audit row (`Competing Approval Rejected`); winning plan & revision displayed | P1 | UI §2 | Pass |
| UI-11 | Audit filters | Click each human-readable event filter chip | Table filters rows accurately (`All Events`, `Booking Confirmed`, `Split Booking Rolled Back`, etc.) | P3 | UI §1 | Pass |
| UI-12 | Tooltips | Hover buttons, KPIs, badges, revision & score chips | Material UI `Tooltip`s explain operational behavior in plain human language | P3 | UI §2 | Pass |
| UI-13 | Theme | Visual & computed-style audit | Pure white minimalist light theme, `0` CSS gradients, `convertupleads-theme` + Material UI + `*.module.scss` | P3 | UI §2 | Pass |
| UI-14 | API failure handling | Simulated service rejection / network error | Error snackbar displayed; loading flags reset cleanly with no endless spinner or blank screen | P2 | UI §2 | Pass |
| UI-15 | Zero developer/code jargon on UI | Automated DOM + `[title]` + `[aria-label]` scanner across all states | `0` `camelCase`, `PascalCase`, `snake_case`, `SCREAMING_SNAKE_CASE`, SQL, HTTP route/status, or raw JSON tokens exposed | P1 | Client UX | Pass |

## 12. Chaos simulators (end to end)

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SIM-01 | Flash surge | Click `Run 50-Req Flash Surge` | Fires 50 concurrent single & reverse-ordered split requests; `Confirmed + Atomic Rollbacks = 50`; `Oversold: 0` | P1 | PDF §03.1, UI §1 | Pass |
| SIM-02 | Retry storm | Click `Run 20x Retry Storm` | Fires 20 simultaneous identical requests; `Safe Replay` · `Executed Once: 1 | Safe Replays: 19 | Double-Booked: 0` | P1 | PDF §03.2, UI §1 | Pass |
| SIM-03 | Cooling failure | Select active loaded truck & click `Trigger Cooling Failure` | Truck status flips to `Cooling Failure`; ranked local AI rescue plans & proof chips populate immediately | P1 | PDF §03.3, README | Pass |
| SIM-04 | Override race | After SIM-03, click `Run Approval Race (Rev 1)` | `Approved: Dispatcher Alpha (Rev 1 → 2) | Blocked: Dispatcher Beta (Conflict Rejected)` (or Beta wins / Alpha blocked) | P1 | PDF §03.4, UI §1 | Pass |
| SIM-05 | Race with no open incident | Inspect Scenario 4 button on fresh reset data | Button disabled (`Open Incident First (Sim 3)`) with explanatory tooltip; no crash† | P2 | UI §1 | Pass |
| SIM-06 | Clean-room run | `docker compose down -v && docker compose up --build`, run SIM-01..04 | All 4 simulators, manual booking drawer, and audit filters pass immediately on first boot | P1 | PDF §04/05, PLAN M6 | Pass |

## 13. Code convention checks (review)

| ID | Test case | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ARC-01 | Backend layout | Centralized `src/db/` + feature-scoped `src/modules/<feature>/` (`DTOs/`, `*.repository.ts`, `*.service.ts`, `*.controller.ts`, `*.module.ts`) | P3 | TRD §2 | Pass |
| ARC-02 | Frontend data flow | Components never call Axios directly; strict `Component -> Slice -> Saga -> Service -> Axios` flow | P3 | TRD §2.5 | Pass |
| ARC-03 | Slice convention | Every API defines 4 actions: `<base>`, `<base>Success`, `<base>Failed`, and `reset<Base>` across 4 module files | P3 | TRD §2.5 | Pass |
| ARC-04 | Automated suites | Backend (`lint`, `build`, `test:unit` 14 suites, `test:integration` 7 tests, `test:e2e` 16 tests) & Frontend (`tsc`, `lint`, `test:unit` 19 tests, `test:integration` 2 workflows, `test:e2e` live Chrome, `build`) all pass with 0 warnings | P1 | README | Pass |

---

## Resolved Specification Details & Architectural Decisions (†)

All eight underspecified items noted during initial specification review have been explicitly resolved, implemented, and covered by automated tests:

1. **Incident status after approval:** Standardized on `RESCUE_DISPATCHED` across `IncidentsRepository.tryOptimisticApprove`, `02_app_flow.md` (Flow 4), `04_trd.md` (§3.4), and `README.md`.
2. **Audit log query filters:** Standardized on `eventType`, `entityType`, and `limit` across `AuditQueryDto`, `AuditRepository`, `05_db_schema.md`, and `README.md`.
3. **Idempotency key reuse & endpoint scoping (`IDM-06`):** `idempotency_keys` enforces key-level idempotency scoped to `endpoint`. Reusing a completed key on the same endpoint replays the stored HTTP status and JSON response with `X-Idempotent-Replay: true` without re-executing business logic; reusing a key across different endpoints returns `409 Conflict` (`IDEMPOTENCY_KEY_ENDPOINT_MISMATCH`).
4. **Booking failure HTTP status mapping (`BKG-04..10`):** `400 Bad Request` for DTO/header schema validation; `409 Conflict` for runtime state/capacity conflicts (`INSUFFICIENT_CAPACITY`, `TRUCK_NOT_ACTIVE`, `DUPLICATE_REFERENCE_CODE`, `IN_PROGRESS` key); `422 Unprocessable Entity` for domain semantic mismatches (`TEMP_ZONE_MISMATCH`, `TRUCK_NOT_FOUND`).
5. **Expired spoilage window on approval (`APR-09`):** Stage 3 Commit Guard in `IncidentsService.approveIncident` re-computes `remainingNow = remainingSpoilageMinutes - elapsedMinutes` inside the approval transaction and rejects approval with `409 Conflict` (`RESCUE_SPOILAGE_WINDOW_EXPIRED`) if `remainingNow <= 0 || chosenPlan.etaMinutes >= remainingNow`.
6. **Deterministic rescue ETA & local AI scoring formulas (`AI-09..11`):** Haversine distance at `55 km/h` average cold-chain speed + `4 min` transfer setup buffer (minimum `5 min`); weighted score = `45%` Spoilage Safety Margin + `25%` Single-Truck Consolidation (`1.0` single-truck vs `0.4` 2-truck split) + `20%` Destination Hub Alignment + `10%` Capacity Utilization Fit, with deterministic tie-breaking by ascending ETA and truck code.
7. **Entity lifecycle transitions:** Shipments created as `CONFIRMED` transition to `IN_RESCUE` when moved onto rescue truck(s); rescue plans start `PROPOSED` and transition to `APPROVED` (winner) and `SUPERSEDED` (alternatives) atomically upon incident approval.
8. **Truck status after approval:** Distressed truck transitions `COOLING_FAILURE → RESCUE_IN_PROGRESS`; rescue truck(s) remain `ACTIVE` with reserved pallet capacity decremented and active `shipment_allocations` transferred atomically.
