# Test Cases: Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

**Sources:** `01_prd.md`, `02_app_flow.md`, `03_ui_spec.md`, `04_trd.md`, `05_db_schema.md`, `06_plan.md`, `README.md`, `git-log.md`
**Stack:** React + Vite + TypeScript, NestJS + TypeORM, PostgreSQL 16, Docker Compose
**Execution status:** Not run. Fill in the **Result** column (Pass / Fail / Blocked).

## Test environment

| Item | Value |
| :--- | :--- |
| Clean start | `docker compose down -v && docker compose up --build` |
| Console | `http://localhost:5173` |
| API / Swagger | `http://localhost:3000`, `/swagger/index.html` |
| PostgreSQL | `localhost:5433` |
| Data reset | `POST /api/admin/reset` before every state-changing case |

**Priority:** P1 = core safety or submission requirement, P2 = functional, P3 = cosmetic or minor.
**Ref:** PRD, FLOW, UI, TRD, DB, PLAN, README.
Cases marked **†** depend on behaviour the documents do not fully define. See the last section.

---

## 1. Deployment, setup and scope

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DEP-01 | Single-command boot | Run the clean start command | `postgres`, `backend`, `frontend` all start with no manual step | P1 | PRD §4, PLAN M1 | |
| DEP-02 | Startup order | Watch compose logs | Backend starts only after `postgres` passes `pg_isready` | P2 | TRD §5 | |
| DEP-03 | Auto migration and seed | Query the database after first boot | All 8 tables exist with seed rows | P1 | TRD §5 | |
| DEP-04 | Restart is idempotent | `docker compose restart backend` | No duplicate seed rows, no migration error | P1 | PLAN M2 | |
| DEP-05 | Health check | `GET /api/health` through port 5173 | 200 with database connectivity confirmed | P2 | README | |
| DEP-06 | Swagger | Open `/swagger` and `/swagger/index.html` | Both load and list the endpoints | P3 | TRD §2 | |
| DEP-07 | Nginx proxy and SSE | Open `/api/events/stream` via port 5173 | Events arrive immediately, not in buffered batches | P1 | TRD §5 | |
| DEP-08 | No authentication | Load console, call APIs without headers for auth | No login screen, no 401/403; no auth routes exist | P2 | PRD §2 | |
| DEP-09 | No external services | Search env and dependencies; run stack offline after build | No Cloudinary or paid API keys; all features work | P1 | TRD §1 | |
| DEP-10 | README and log | Inspect repository root | README shows the Docker command at the top and names the agent; `git-log.md` is present | P2 | PRD §4 | |

## 2. Database schema and seed data

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DB-01 | Enum values | Inspect the 6 PostgreSQL enums | Values match DB §1 exactly | P2 | DB §1 | |
| DB-02 | No auto-sync | Inspect `data-source.ts` | `synchronize: false`; schema comes from migrations | P2 | DB, TRD | |
| DB-03 | Negative pallets blocked | SQL: set `available_pallets = -1` | CHECK violation | P1 | DB `trucks` | |
| DB-04 | Over-capacity blocked | SQL: set `available_pallets = total_capacity + 1` | CHECK violation | P1 | DB `trucks` | |
| DB-05 | Zero capacity blocked | SQL: set `total_capacity = 0` | CHECK violation | P2 | DB `trucks` | |
| DB-06 | Invalid pallet counts | Insert shipment or allocation with 0 pallets | CHECK violation | P2 | DB | |
| DB-07 | Unique idempotency key | Insert the same `key` twice | Primary key violation | P1 | DB | |
| DB-08 | One open incident per truck | Insert 2 `OPEN` incidents for one truck | Partial unique index rejects the second | P1 | DB | |
| DB-09 | New incident after close | Close an incident, insert a new `OPEN` one for that truck | Insert succeeds | P2 | DB | |
| DB-10 | Unique codes | Duplicate a hub code, truck code, shipment reference | Each is rejected | P3 | DB | |
| DB-11 | Seeded hubs | `GET /api/hubs` | 4 hubs: `HUB-DHK`, `HUB-CTG`, `HUB-SYL`, `HUB-RAJ`, with coordinates | P2 | DB §3 | |
| DB-12 | Seeded trucks | `GET /api/trucks` | 8 `ACTIVE` trucks: 4 frozen, 4 chilled, capacity 10–16 each | P2 | DB §3 | |
| DB-13 | Seeded shipments | Query shipments and allocations | 3 active shipments; allocated pallets agree with truck `booked` counts | P1 | DB §3 | |

## 3. Booking API: `POST /api/bookings`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| BKG-01 | Single-truck booking | New key, compatible zone, 2 pallets | 201; `available_pallets` drops by 2; shipment, allocation and `BOOKING_CONFIRMED` audit created | P1 | FLOW 1 | |
| BKG-02 | Split booking | Legs of 3 and 2 pallets on 2 compatible trucks | 201; both decrement; 1 shipment, 2 allocations | P1 | FR-1 | |
| BKG-03 | Exact remaining capacity | Book all available pallets | 201; truck shows 0 available | P1 | FR-1 | |
| BKG-04 | One over capacity | Request available + 1 | 409/422†; no change; rejection audited | P1 | FLOW 1 | |
| BKG-05 | Full truck | Book 1 pallet on a truck with 0 available | 409/422† | P2 | FLOW 1 | |
| BKG-06 | Wrong temperature zone | Frozen cargo on a chilled truck | Rejected; no change | P1 | FLOW 1 | |
| BKG-07 | Truck not active | Target a `COOLING_FAILURE`, `RESCUE_IN_PROGRESS` or `OFFLINE` truck | Each is rejected | P1 | FLOW 1 | |
| BKG-08 | Split rollback: capacity | Leg 1 valid, leg 2 too large | Whole request rejected; leg 1 truck unchanged; no shipment row; `SPLIT_ROLLBACK` audited | P1 | FR-1 | |
| BKG-09 | Split rollback: zone or status | Leg 1 valid, leg 2 wrong zone or failed truck | Same full rollback | P1 | FR-1 | |
| BKG-10 | Unknown truck | Valid-format UUID that does not exist | Rejected; no partial write | P2 | FLOW 1 | |
| BKG-11 | Same truck in two legs | Each leg fits alone, combined total exceeds capacity | Legs are summed and the request is rejected | P1 | README | |
| BKG-12 | Missing idempotency key | No header and no payload key | 4xx; nothing booked | P1 | FR-2 | |
| BKG-13 | Invalid pallet values | 0, -1, 1.5, `"abc"` | 400†; nothing booked | P2 | TRD §2 | |
| BKG-14 | Missing or invalid fields | Empty legs, bad UUID, unknown zone, no body | 400†; nothing booked, no 500 | P2 | TRD §2 | |

## 4. Concurrency and deadlock safety

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CON-01 | 50 concurrent bookings | Unique keys, demand above capacity | Never oversold; confirmed pallets + remaining = starting availability | P1 | PLAN M3 | |
| CON-02 | 100 concurrent bookings | Same as CON-01 at 100 | Same invariants; no 500 | P2 | FR-5 | |
| CON-03 | Last slot race | 10 requests for the final 1 pallet | Exactly 1 succeeds | P1 | FR-1 | |
| CON-04 | Opposite leg order | Concurrent A→B and B→A split bookings | No PostgreSQL deadlock error; all requests finish | P1 | FLOW 1 | |
| CON-05 | Mixed success and rollback | Concurrent splits where some second legs fail | No orphan allocations; pallet totals reconcile | P1 | PLAN M3 | |
| CON-06 | Lock order | Enable SQL logging on a split booking | `SELECT ... FOR UPDATE` ordered by truck `id` ascending | P2 | TRD §3.1 | |

## 5. Idempotency

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IDM-01 | Sequential replay | Send a successful booking twice with one key | Same status and body; `X-Idempotent-Replay: true`; capacity deducted once | P1 | FR-2 | |
| IDM-02 | 20 simultaneous duplicates | Fire 20 identical requests together | Executed once; 1 shipment; others replay the result† | P1 | PLAN M3 | |
| IDM-03 | Key in progress | Hold the first request open, send a duplicate past the wait window | 409 "in progress"; a later retry gets the cached response | P2 | FLOW 2 | |
| IDM-04 | Replay of a failure | Repeat a rejected booking with its key, after capacity is freed | Original failure is returned; logic not re-run | P2 | FLOW 1 | |
| IDM-05 | Different keys, same body | Send twice | Two separate bookings | P2 | FR-2 | |
| IDM-06 | Same key, different body† | Reuse a completed key with another payload | No second execution. Required status is not specified | P2 | FLOW 2 | |
| IDM-07 | Unexpected error releases key | Force a runtime or database error mid-request, then retry | Key is not stuck in `IN_PROGRESS`; retry executes | P2 | git-log M3 | |
| IDM-08 | Replay audit | Inspect logs after IDM-01 | `IDEMPOTENT_REPLAY` entry recorded | P3 | UI §1 | |

## 6. IoT alerts and incidents: `POST /api/iot/alerts`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IOT-01 | Cooling failure | Alert for a loaded active truck | Incident `OPEN`, `version = 1`; truck `COOLING_FAILURE`; correct distressed pallets; ranked plans saved; `INCIDENT_OPENED` audited | P1 | FLOW 3 | |
| IOT-02 | Retried webhook | Same key twice | One incident; second response is a replay | P1 | FR-2 | |
| IOT-03 | New key, already open | Second alert for the same truck with a new key | No new incident; telemetry updated | P1 | FLOW 3 | |
| IOT-04 | Concurrent alerts | 20 alerts for one truck, unique keys | Exactly 1 open incident; no 500 | P1 | DB | |
| IOT-05 | Missing key | No `Idempotency-Key` | 4xx; no incident | P2 | TRD §4 | |
| IOT-06 | Invalid input | Unknown truck, bad alert type, non-numeric temperature | 4xx; no state change | P2 | TRD §2 | |
| IOT-07 | Listing | `GET /api/incidents` | Each incident includes ranked plans and safety flags | P2 | PLAN M4 | |

## 7. Rescue planner

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AI-01 | Distressed truck excluded | Trigger a failure | It never appears in its own plans | P1 | FLOW 3 | |
| AI-02 | Zone filter | Frozen incident | Only frozen candidates | P1 | FR-3 | |
| AI-03 | Status filter | Make a candidate non-active | It is excluded | P1 | FR-3 | |
| AI-04 | Capacity filter | Candidate with 0 available | It is excluded | P2 | TRD §3.3 | |
| AI-05 | ETA boundary | ETA = window - 1, window, window + 1 | Only window - 1 is accepted | P1 | FLOW 3 | |
| AI-06 | Single-truck plan | One truck can take all cargo | Single-truck plan offered and gets the consolidation bonus | P2 | FLOW 3 | |
| AI-07 | Split plan | No single truck fits, two together do | 2-truck plan covering exactly the distressed pallets | P1 | TRD §3.3 | |
| AI-08 | No feasible rescue | Not enough capacity or all ETAs too long | Incident stays `OPEN`; no invalid plan; UI says none available† | P1 | FLOW 3 | |
| AI-09 | Scoring weights | Unit test with known factor values | Score = 45% margin + 25% single + 20% hub + 10% fit; ranks descend by score | P2 | FLOW 3 | |
| AI-10 | Margin formula | Window 45, ETA 18 | Margin factor = 0.60, contributing 27 of 45 points (100-point scale) | P2 | FLOW 3 | |
| AI-11 | Determinism | Reset and repeat the same incident | Same ranking and scores† | P2 | TRD §3.3 | |
| AI-12 | Rationale and proofs | Inspect each plan | Readable rationale; `tempMatch`, `capacityVerified`, `withinSpoilageWindow` all true | P2 | FR-3 | |

## 8. Approval, override race and commit guard

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| APR-01 | Successful approval | Valid `rescuePlanId`, `expectedVersion: 1`, `dispatcherName` | 200; incident `RESCUE_DISPATCHED`†; version 2; rescue pallets reserved; allocations moved; plan `APPROVED`, others `SUPERSEDED` | P1 | FLOW 4 | |
| APR-02 | Race, competing plans | Two dispatchers approve at once | One 200, one 409; no double dispatch | P1 | FR-4 | |
| APR-03 | Race, same plan | Two approvals of one plan | One 200, one 409; pallets deducted once | P1 | FR-4 | |
| APR-04 | Stale version | Approve with an old `expectedVersion` | 409 with current version and winner details; no change | P1 | FLOW 4 | |
| APR-05 | Already dispatched | Approve again with the current version | 409 | P2 | FLOW 4 | |
| APR-06 | Capacity gone | Fill the rescue truck after planning, then approve | Rejected; full rollback; incident still `OPEN` at the same version | P1 | TRD §3.3 | |
| APR-07 | Rescue truck fails | Fail the planned rescue truck, then approve | Rejected; full rollback | P1 | FR-3 | |
| APR-08 | Split plan partial failure | One of two rescue trucks has lost capacity | Neither truck changes | P1 | FR-3 | |
| APR-09 | Expired window | Approve after the spoilage window has passed† | Should be rejected. Not specified in the documents | P1 | FR-3 | |
| APR-10 | Plan from another incident | Mismatched plan and incident IDs | 4xx; no change | P2 | TRD §4 | |
| APR-11 | Invalid request | Unknown IDs, missing name or version | 4xx; no change | P2 | TRD §2 | |
| APR-12 | Race audit | Inspect after APR-02 | Both `RESCUE_APPROVED` and `OVERRIDE_CONFLICT_REJECTED`, with actors | P1 | FR-4 | |

## 9. Audit trail and SSE

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUD-01 | Latest first | `GET /api/audit-logs` | Entries newest first with actor, entity, version, details, timestamp | P2 | TRD §4 | |
| AUD-02 | Survives rollback | Trigger a failed split booking | Audit entry persists although the transaction rolled back | P1 | TRD §2 | |
| AUD-03 | Append-only | Try PUT, PATCH, DELETE on audit logs | No such operation exists† | P1 | FR-4 | |
| AUD-04 | Filters† | Filter by event type, entity type, limit | Only matching rows | P3 | git-log M3 | |
| SSE-01 | Event delivery | Keep 2 browser tabs open; book, fail a truck, approve | Both receive `CAPACITY_UPDATED`, `INCIDENT_CREATED`, `INCIDENT_RESOLVED`, `AUDIT_LOG_CREATED` without reload | P1 | PLAN M4 | |
| SSE-02 | No false events | Trigger a rolled-back booking | No capacity change is shown | P2 | FLOW 1 | |
| SSE-03 | Reconnect | Restart the backend with the console open | Indicator shows disconnected, then reconnects and refreshes† | P2 | UI §1 | |

## 10. Reset: `POST /api/admin/reset`

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| RST-01 | Full reset | Change data, then reset | Hubs, trucks and shipments return to seed state; incidents and plans cleared | P1 | DB §3 | |
| RST-02 | Key reuse after reset† | Reuse a pre-reset idempotency key | Treated as new | P3 | PRD FR-5 | |
| RST-03 | Repeated reset | Reset 3 times quickly | No errors or duplicate rows; open consoles refresh | P2 | README | |

## 11. Operations Console UI

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| UI-01 | Initial load | Open the console | 4 zones render with live data; title "ColdChain Ops Console"; no console errors | P1 | UI §1 | |
| UI-02 | Header KPIs | Compare with API data before and after a booking | Active trucks, frozen slots, chilled slots, open emergencies, total audits are accurate and live | P2 | UI §1 | |
| UI-03 | Truck cards | Inspect the grid | Code, route, zone chip, temperature, `booked / total` bar, status chip | P2 | UI §1 | |
| UI-04 | Manual single booking | Use the drawer | Success message; capacity updates live | P2 | UI §1 | |
| UI-05 | Manual split booking | 2 legs, then a failing 2-leg attempt | Success, then clear rollback message with no capacity change | P1 | UI §2 | |
| UI-06 | Reused key in drawer | Submit twice with one key | `IDEMPOTENT REPLAY` chip; one deduction | P2 | UI §2 | |
| UI-07 | Drawer validation | Empty or zero pallet fields | Clear error; UI does not crash | P2 | UI §2 | |
| UI-08 | Triage panel | Trigger a failure | Countdown, version chip, ranked plans, score, safety badges, rationale, Approve button | P1 | UI §1 | |
| UI-09 | Countdown expiry | Let the timer reach zero | Stops at zero or shows expired; no negative value† | P3 | UI §1 | |
| UI-10 | Conflict handling | Approve from a stale tab | Warning alert; audit row highlighted; winning plan shown after refresh | P1 | UI §2 | |
| UI-11 | Audit filters | Click each event-type chip | Table shows only that type | P3 | UI §1 | |
| UI-12 | Tooltips | Hover buttons, KPIs, badges, version and score chips | Each explains its purpose | P3 | UI §2 | |
| UI-13 | Theme | Visual review | White background, no gradients, `convertupleads-theme` and Material UI | P3 | UI §2 | |
| UI-14 | API failure | Stop the backend, use a button | Error shown; no blank screen or endless spinner | P2 | UI §2 | |

## 12. Chaos simulators (end to end)

Reset seed data before each case. Confirm on-screen numbers against the database.

| ID | Test case | Steps / input | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SIM-01 | Flash surge | Run Scenario 1 | 50 requests; confirmed + rollbacks = 50; `Oversold: 0` | P1 | UI §1 | |
| SIM-02 | Retry storm | Run Scenario 2 | `Executed Once: 1`, `Idempotent Replays: 19`, `Double-Booked: 0` | P1 | UI §1 | |
| SIM-03 | Cooling failure | Pick a loaded truck (e.g. `TRK-FRZ-01`) and trigger | Truck flips to `COOLING FAILURE`; ranked plans appear | P1 | README | |
| SIM-04 | Override race | After SIM-03, run Scenario 4 | `Winner: 200 OK (v1 -> v2)`, `Loser: 409 Conflict` | P1 | UI §1 | |
| SIM-05 | Race with no open incident | Run Scenario 4 on fresh data | Button disabled or clear message; no crash† | P2 | UI §1 | |
| SIM-06 | Clean-room run | Clean start, run SIM-01 to 04 with resets | All pass on first boot | P1 | PLAN M6 | |

## 13. Code convention checks (review)

| ID | Test case | Expected result | Pri | Ref | Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ARC-01 | Backend layout | `src/db/` and `src/modules/` follow TRD §2 | P3 | TRD §2 | |
| ARC-02 | Frontend data flow | Components never call Axios; flow is Slice → Saga → Service | P3 | TRD §2.5 | |
| ARC-03 | Slice convention | Each API has base, `Success`, `Failed`, `reset` actions | P3 | TRD §2.5 | |
| ARC-04 | Automated suites | Backend build, `npm test`, `test:e2e`; frontend `tsc`, lint, build all pass | P1 | README | |

---

## Gaps and conflicts found in the documents (†)

Resolve these before marking the related cases Pass or Fail.

1. **Status after approval:** FLOW 4 and TRD §3.4 say `RESCUE_DISPATCHED`; `README.md` says `RESOLVED`. The git log's Milestone 4 summary matches `RESCUE_DISPATCHED`, so the README looks wrong.
2. **Audit filters:** `README.md` lists `action`, `actor`, `outcome`, `limit`; the git log's Milestone 3 summary lists `eventType`, `entityType`, `limit`. The schema has no `action` or `outcome` column.
3. **Request hash:** FLOW 2 stores `request_hash`, but the `idempotency_keys` schema has no such column. Behaviour for a reused key with a different body is undefined.
4. **Booking failure status:** FLOW 1 allows 409 or 422 without saying which applies when.
5. **Expired spoilage window:** no document says whether approval must re-check ETA against the time remaining.
6. **Rescue details:** average truck speed, spoilage window calculation, hub alignment and capacity fit formulas are not defined, so exact ETAs and total scores cannot be predicted from the specs.
7. **Unused states:** no flow says when an incident becomes `RESOLVED`, a plan becomes `FAILED`, or a shipment becomes `IN_RESCUE` or `RESCUED`.
8. **Truck status after approval:** the distressed and rescue trucks' next status is not defined.
