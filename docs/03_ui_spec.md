# UI Specification — Operations Console (UI_SPEC.md)

**Frontend Stack:** React 18 + Vite + TypeScript + Material UI (`@mui/material` & `@mui/icons-material`) + `convertupleads-theme` + SCSS Modules (`*.module.scss`) + Redux Toolkit + Redux-Saga.\
**Design Goal:** A minimalist, pure-white light-theme Logistics Operations Console built strictly on `convertupleads-theme` and Material UI (zero custom themes, zero gradients) with Material UI `Tooltip`s explaining complex features, invariants, and buttons. Every API call flows through Redux Toolkit slices, Redux-Saga workers, and Axios domain services (`Component -> useDispatch -> Slice -> Saga -> Service -> Axios`).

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
     * Outlined white Material UI cards of all refrigerated trucks showing:
       * Truck Code & Route (`Hub A -> Hub B`).
       * Temperature Zone tonal `Chip` (`-20°C Frozen` in info blue, `2–8°C Chilled` in primary) + live temperature with `Tooltip`.
       * Pallet Capacity `LinearProgress` bar (`booked / total` pallets) with strict visual check that `booked <= total`.
       * Status tonal `Chip` (`ACTIVE`, `COOLING FAILURE`, `RESCUE IN PROGRESS`).
     * Quick **Manual Split-Booking Drawer** (`DrawerWithHeader` from `convertupleads-theme`) allowing an evaluator to manually book pallets across 1 or 2 trucks with custom or reused `Idempotency-Key`.
   * **Right Column (40%): Emergency Triage & Local AI Rescue Planner**
     * Lists open/resolved cooling incidents with remaining spoilage countdown timer and version `Chip`.
     * For each open incident, displays ranked **Local AI Rescue Plans**:
       * Rank & AI Confidence Score `Chip` (e.g., `Score: 94/100`) with scoring-weight `Tooltip`.
       * Deterministic Safety Badges (green `Chip`s with explanatory `Tooltip`s): `Temp Match`, `Capacity Verified`, `ETA < Spoilage Window`.
       * Structured AI Rationale callout box (e.g., *"Selected TRK-04 (ETA 18m vs 45m spoilage window). Single-truck transfer avoids split-cargo handling delay."*).
       * **Approve Plan** button with `Tooltip` (dispatches `approveRescuePlan` with `expectedVersion` and dispatcher name).

4. **Bottom Panel: Immutable Audit Trail & Live Event Stream**

   * Real-time scrolling `Table variant="bordered"` (`convertupleads-theme`) of `audit_logs` showing:
     * Timestamp, Event Type (`BOOKING_CONFIRMED`, `SPLIT_ROLLBACK`, `IDEMPOTENT_REPLAY`, `INCIDENT_OPENED`, `RESCUE_APPROVED`, `OVERRIDE_CONFLICT_REJECTED`), Actor, Entity ID, Version, and concise JSON details (with full JSON `Tooltip`).
   * Clickable Material UI filter `Chip`s by event type so evaluators can inspect conflicts and rollbacks immediately.

---

## 2. Visual Feedback, Tooltips & Error States

* **Minimalist Light Design:** Pure white background (`#ffffff`), zero gradients, strictly `convertupleads-theme` / Material UI components, with component-scoped `*.module.scss` files for layout adjustments.
* **Tooltips Everywhere:** Material UI `Tooltip` (`arrow`) explains all simulator buttons, KPIs, temperature zone badges, `booked <= total` invariants, optimistic concurrency version chips, AI scoring weights, and deterministic safety proofs.
* **`409 Conflict` (Override Race):** Display a clear warning/error Material UI `Alert` notification via Redux `snackbar` slice and highlight the losing request row in the Audit Log without crashing the UI; automatically refresh the incident to show the winning plan.
* **Atomic Rollback:** Clearly show rolled-back split-booking attempts in the simulator summary and audit log, proving zero partial pallets were reserved.
* **Idempotent Replay:** Visually tag replayed responses with an `IDEMPOTENT REPLAY` `Chip`.