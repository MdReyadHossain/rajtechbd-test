# Application & System Flows (APP_FLOW.md)

This document defines the exact end-to-end execution flows for all four core business scenarios and real-time console updates.

---

## Flow 1: Flash-Surge & Atomic Split-Shipment Booking

1. **Trigger:** A warehouse ERP (or the UI *Flash-Surge Simulator*) sends `POST /api/bookings` with an `Idempotency-Key`, cargo temperature requirement (e.g., `FROZEN_MINUS_20` or `CHILLED_2_TO_8`), and an array of requested truck legs: `[{ truckId, pallets }, ...]`.
2. **Idempotency Check:** Backend checks `idempotency_keys` (see Flow 2).
3. **Deterministic Lock Ordering:** Backend extracts all unique `truckId`s from the request and **sorts them in ascending lexicographical/UUID order** before acquiring any database locks.
4. **ACID Transaction Begin:**
   * Execute `SELECT ... FROM trucks WHERE id IN (...) ORDER BY id ASC FOR UPDATE` to acquire row-level exclusive locks in deterministic order (preventing circular wait deadlocks).
   * For each requested leg:
     * Verify `truck.status === 'ACTIVE'`.
     * Verify `truck.temp_zone === request.temp_zone`.
     * Verify `truck.available_pallets >= leg.pallets`.
   * **If ANY leg fails:** Throw a domain error, **ROLLBACK** the entire transaction (zero pallets deducted from any truck), persist the failure response in `idempotency_keys`, write an `audit_logs` entry, and return `409 Conflict` or `422 Unprocessable Entity`.
   * **If ALL legs pass:** Decrement `available_pallets` on each truck, insert the `shipments` row and `shipment_allocations` rows, persist the `201 Created` response in `idempotency_keys`, write an `audit_logs` entry, and **COMMIT**.
5. **Real-Time Broadcast:** Emit an SSE event (`CAPACITY_UPDATED` / `BOOKING_CONFIRMED`) to the Operations Console.

---

## Flow 2: Duplicate ERP Booking & IoT Retry Storm (Idempotency)

1. **Trigger:** An ERP or IoT gateway sends multiple identical requests (sequentially or concurrently) with the same `Idempotency-Key` header.
2. **Atomic Claim:**
   * Backend attempts to `INSERT INTO idempotency_keys (key, status, request_hash) VALUES ($1, 'IN_PROGRESS', $2)` inside a short transaction (or using `ON CONFLICT DO NOTHING`).
3. **Branching Outcome:**
   * **Row Inserted (First Request):** Proceed with normal business logic (Flow 1 or Flow 3). Upon completion, update `idempotency_keys` to `status = 'COMPLETED'`, storing `response_status` and `response_body`.
   * **Conflict Detected (`status = 'COMPLETED'`):** Immediately return the stored `response_status` and `response_body` with header `X-Idempotent-Replay: true`. Zero capacity is double-booked and zero duplicate incidents are created.
   * **Conflict Detected (`status = 'IN_PROGRESS'`):** Another identical request is currently executing in flight. Return `409 Conflict` (`Idempotency-Key currently in progress, retry shortly`) or briefly poll/wait before returning the completed cached response.

---

## Flow 3: Mid-Route Cooling Failure & Deterministic + Local AI Triage

1. **Trigger:** An IoT sensor (or the UI *Trigger Cooling Failure* button) sends `POST /api/iot/alerts` with `Idempotency-Key`, `truckId`, `currentTempC`, and `alertType: 'COOLING_FAILURE'`.
2. **Alert Deduplication & Incident Creation:**
   * Idempotency check prevents duplicate webhook processing.
   * If an open `cooling_incidents` record already exists for `truckId`, update its telemetry timestamp instead of spawning a duplicate incident.
   * Otherwise, mark the truck `status = 'COOLING_FAILURE'`, calculate the cargo's remaining spoilage window (minutes), and create a new `cooling_incidents` record with `version = 1` and `status = 'OPEN'`.
3. **Stage 1 — Deterministic Constraint Filter:**
   * Query all candidate trucks where `id != distressedTruckId`, `status = 'ACTIVE'`, `temp_zone === distressedTruck.temp_zone`, and `available_pallets > 0`.
   * Compute distance and rescue ETA (in minutes) between candidate truck coordinates and distressed truck coordinates.
   * **Hard Rejection:** Eliminate any truck where `etaMinutes >= remainingSpoilageMinutes` or where total available pallets across candidates cannot cover the distressed cargo.
4. **Stage 2 — Local AI Rescue Planner:**
   * Score each valid candidate (or split-rescue combination) on weighted criteria:
     * **Spoilage Safety Margin (45%):** `(remainingSpoilageMinutes - etaMinutes) / remainingSpoilageMinutes`
     * **Single-Truck Consolidation Bonus (25%):** Prefer 1 truck over splitting cargo across 2+ trucks.
     * **Route / Hub Alignment (20%):** Proximity to original destination hub.
     * **Capacity Fit (10%):** Minimizing fragmented leftover slots.
   * Generate structured natural-language reasoning explaining why Plan A beats Plan B, along with deterministic guarantee flags (`tempMatch: true`, `capacityVerified: true`, `withinSpoilageWindow: true`).
   * Save top ranked `rescue_plans` linked to the incident.
5. **Real-Time Broadcast:** Emit SSE `INCIDENT_CREATED` so the Operations Console highlights the emergency and displays the ranked rescue plans.

---

## Flow 4: Conflicting Dispatcher Override Race

1. **Trigger:** Two operations managers (e.g., `Dispatcher_A` and `Dispatcher_B`) attempt to approve competing rescue plans for the same incident at the exact same millisecond via `POST /api/incidents/:id/approve` with `{ rescuePlanId, expectedVersion, dispatcherName }`.
2. **Optimistic Concurrency Check (Inside Transaction):**
   * Attempt conditional update:

     ```sql
     UPDATE cooling_incidents
     SET status = 'RESCUE_DISPATCHED',
         approved_plan_id = $1,
         version = version + 1
     WHERE id = $2 AND version = $3 AND status = 'OPEN'
     ```
   * **Winning Dispatcher (`affectedRows === 1`):**
     * Re-verify candidate rescue truck(s) capacity and temperature zone using `SELECT ... FOR UPDATE` (sorted by `truck_id`).
     * Reserve rescue pallet slots, transfer shipment allocations, mark rescue plan `APPROVED`, and mark competing plans `SUPERSEDED`.
     * Append `RESCUE_APPROVED` to `audit_logs`.
     * Commit and return `200 OK`.
   * **Losing Dispatcher (`affectedRows === 0`):**
     * Roll back immediately (zero rescue pallets touched).
     * Append `OVERRIDE_CONFLICT_REJECTED` to `audit_logs` (in a separate non-rolled-back transaction so the conflict attempt is permanently audited).
     * Return `409 Conflict` with the winning dispatcher's details and current incident version.
3. **Real-Time Broadcast:** Emit SSE `INCIDENT_RESOLVED` and `AUDIT_LOG_CREATED`.