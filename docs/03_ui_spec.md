# UI Specification — Operations Console (UI_SPEC.md)

**Frontend Stack:** React + Vite + TypeScript (Tailwind CSS recommended for rapid, clean operations-console styling).\
**Design Goal:** A high-signal, dark-mode-friendly Logistics Operations Console where an evaluator can immediately observe fleet capacity, trigger all 4 chaos scenarios with one click, and visually verify concurrency safety, idempotency, local AI rescue reasoning, and conflict resolution.

---

## 1. Layout Structure

Use a single-page dashboard layout with 4 distinct zones (no login screen, loads directly into live data):

1. **Top Header & System Health Bar:**

   * Platform title: *ColdChain Ops Console*.
   * Live SSE connection indicator (`Connected (Live)` green pulsing dot).
   * Quick summary KPIs: Active Trucks, Available Frozen ($-20^\circ\text{C}$) Slots, Available Chilled ($2\text{--}8^\circ\text{C}$) Slots, Open Emergencies, Total Audits.
   * **Reset Seed Data** button (`POST /api/admin/reset`) so evaluators can re-run scenarios cleanly at any time.

2. **Chaos & Scenario Simulator Control Bar (Prominent Top Banner):** Four dedicated one-click simulator cards/buttons with live result summaries:

   * **Scenario 1: Flash-Surge & Split-Booking Test**
     * Fires 50 concurrent booking requests (mix of single-truck and multi-truck split orders) against a tight capacity pool.
     * Displays live summary badge: `Confirmed: X | Atomic Rollbacks: Y | Oversold: 0`.
   * **Scenario 2: ERP & IoT Retry Storm**
     * Fires 20 identical booking requests simultaneously with the same `Idempotency-Key`.
     * Displays live summary badge: `Executed Once: 1 | Idempotent Replays: 19 | Double-Booked: 0`.
   * **Scenario 3: Trigger Mid-Route Cooling Failure**
     * Dropdown to pick an active truck + button to fire a `COOLING_FAILURE` IoT webhook.
     * Automatically opens the Emergency Triage Panel with ranked local AI rescue plans.
   * **Scenario 4: Simultaneous Dispatcher Override Race**
     * Fires two competing `POST /api/incidents/:id/approve` requests (`Dispatcher Alpha` vs `Dispatcher Beta`) at the exact same millisecond for the active incident.
     * Displays live race result: `Winner: 200 OK (v1 -> v2) | Loser: 409 Conflict (Rejected)`.

3. **Main Split Workspace (2 Columns):**

   * **Left Column (60%): Live Fleet & Pallet Capacity Grid**
     * Cards/table of all refrigerated trucks showing:
       * Truck Code & Route (`Hub A -> Hub B`).
       * Temperature Zone badge (`-20°C Frozen` in cyan, `2-8°C Chilled` in indigo) + current live temp.
       * Pallet Capacity progress bar (`booked / total` pallets) with strict visual check that `booked <= total`.
       * Status badge (`ACTIVE`, `COOLING_FAILURE` pulsing red, `RESCUE_DISPATCHED`).
     * Quick **Manual Split-Booking Modal/Drawer** allowing an evaluator to manually book pallets across 1 or 2 trucks.
   * **Right Column (40%): Emergency Triage & Local AI Rescue Planner**
     * Lists open/resolved cooling incidents with remaining spoilage countdown timer.
     * For each open incident, displays ranked **Local AI Rescue Plans**:
       * Rank & AI Confidence Score (e.g., `Score: 94/100`).
       * Deterministic Safety Badges (green checkmarks): `Temp Match`, `Capacity Verified`, `ETA < Spoilage Window`.
       * Structured AI Rationale text (e.g., *"Selected TRK-04 (ETA 18m vs 45m spoilage window). Single-truck transfer avoids split-cargo handling delay."*).
       * **Approve Plan** button (sends current `expectedVersion` and dispatcher name).

4. **Bottom Panel: Immutable Audit Trail & Live Event Stream**

   * Real-time scrolling table of `audit_logs` showing:
     * Timestamp, Event Type (`BOOKING_CONFIRMED`, `SPLIT_ROLLBACK`, `IDEMPOTENT_REPLAY`, `INCIDENT_OPENED`, `RESCUE_APPROVED`, `OVERRIDE_CONFLICT_REJECTED`), Actor, Entity ID, Version, and concise JSON details.
   * Filter pills by event type so evaluators can inspect conflicts and rollbacks immediately.

---

## 2. Visual Feedback & Error States

* **`409 Conflict` (Override Race):** Display a clear amber/red toast and highlight the losing request in the Audit Log without crashing the UI; automatically refresh the incident to show the winning plan.
* **Atomic Rollback:** Clearly show rolled-back split-booking attempts in the simulator summary and audit log, proving zero partial pallets were reserved.
* **Idempotent Replay:** Visually tag replayed responses with an `IDEMPOTENT REPLAY` badge.