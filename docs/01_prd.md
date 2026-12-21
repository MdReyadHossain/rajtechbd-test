# Product Requirements Document (PRD)

**Project:** Real-Time B2B Cold-Chain Cargo Capacity & Emergency Re-allocation Platform\
**Stack Mandate:** TypeScript Ecosystem (React + Vite Frontend, NestJS + TypeORM + PostgreSQL Backend)\
**Deployment Mandate:** Single-command Docker build & run (`docker compose up --build`) with zero manual setup

---

## 1. Executive Summary

Pharmaceutical distributors, seafood exporters, and perishable food suppliers need to book individual temperature-controlled pallet slots (e.g., $-20^\circ\text{C}$ frozen, $2\text{--}8^\circ\text{C}$ chilled) on active refrigerated trucks traveling between regional hubs, rather than renting entire static trucks. When a refrigerated truck suffers a cooling failure or severe delay mid-route, the platform must triage the emergency and coordinate a zero-spoilage rescue transfer to nearby compatible trucks.

This prototype focuses 100% on **distributed-systems correctness, transactional concurrency, deterministic safety guarantees, and an interactive Operations Console** to prove all four core requirements under load.

---

## 2. Explicit Scope & Exclusions

* **In Scope:**
  * Dynamic pallet-slot allocation across active refrigerated trucks.
  * Atomic multi-truck split-shipment booking with deadlock-free locking and full rollback on partial failure.
  * Strict end-to-end idempotency for booking APIs and inbound IoT alert webhooks.
  * Mid-route cooling failure triage powered by a **deterministic-first + local AI-assisted rescue planner** (zero paid API keys).
  * Optimistic concurrency control for conflicting dispatcher overrides with an immutable audit trail.
  * Real-time React Operations Console with built-in chaos/concurrency simulators to demonstrate and verify all 4 scenarios.
  * Single-command Docker execution with automatic schema migrations and realistic pre-seeded data.
* **Out of Scope (Explicitly Excluded):**
  * **No Authentication:** Do not build login, signup, JWT, session guards, or RBAC.
  * **No External Cloud Services:** Remove Cloudinary and any third-party APIs that require API keys or internet access.

---

## 3. Core Business Problems & Functional Requirements

### FR-1: Flash-Surge Overselling & Split-Shipment Deadlocks

* **Problem:** During peak harvest or vaccine dispatch windows, hundreds of automated warehouse systems attempt to book the last compatible pallet slots simultaneously, causing overselling or partial split-bookings (e.g., 6 pallets succeed on Truck A while 4 fail on Truck B without rollback).
* **Requirements:**
  * Support single-truck and multi-truck split-shipment pallet bookings.
  * Guarantee **zero overselling** (`booked_pallets <= total_capacity` at all times, enforced both in transaction logic and at the database constraint level).
  * Guarantee **all-or-nothing atomicity**: if any leg of a split-shipment fails capacity or temperature compatibility checks, the entire shipment booking rolls back cleanly.
  * Guarantee **deadlock freedom** under concurrent multi-truck bookings via deterministic lock ordering.

### FR-2: Duplicate Webhook & Retry Storms

* **Problem:** Partner ERP systems and IoT temperature sensors aggressively retry timed-out requests, causing double-booked capacity or duplicate emergency incidents.
* **Requirements:**
  * Require an `Idempotency-Key` header (or payload key) on all mutating booking requests and inbound IoT cooling-alert webhooks.
  * Handle both **sequential retries** and **simultaneous in-flight duplicate storms**.
  * Return the exact original cached response for completed duplicate keys without re-executing business logic or consuming additional capacity.

### FR-3: Mid-Route Cooling Failures & Local AI Rescue Planner

* **Problem:** When a truck's cooling unit fails mid-route, dispatchers are flooded with alerts. Manual triage is too slow, but blindly letting an AI move high-value medical cargo without hard guarantees is unacceptable.
* **Requirements:**
  * Ingest IoT cooling-failure alerts, deduplicate repeated alerts for the same active incident, and flag the distressed truck and its affected shipments.
  * Enforce a strict **Deterministic-First / AI-Assisted** rescue pipeline:
    1. **Deterministic Constraint Filter:** Filter candidate rescue trucks strictly by compatible temperature zone, verified spare pallet capacity ($\ge$ distressed pallets), active status, and calculated rescue ETA strictly less than the cargo's remaining spoilage window.
    2. **Local AI Rescue Planner:** Run 100% locally with zero paid API keys. Rank valid rescue candidates (or multi-truck split rescue plans) using a weighted multi-factor scoring engine (spoilage safety margin, distance/ETA, capacity utilization, hub proximity) and generate structured, human-readable dispatch justifications.
    3. **Deterministic Commit Guard:** Before executing any approved rescue transfer, re-verify all capacity and temperature invariants inside a database transaction.

### FR-4: Conflicting Dispatcher Overrides & Immutable Audit Trail

* **Problem:** During an emergency, two operations managers may approve or override competing rescue plans for the same distressed cargo at the exact same millisecond, causing double-dispatched rescue trucks and corrupted audit logs.
* **Requirements:**
  * Enforce optimistic concurrency control (`version` check) on every rescue incident/plan approval and override.
  * When two dispatchers submit competing approvals simultaneously, exactly one succeeds (`200 OK`) and the losing request is cleanly rejected (`409 Conflict`) with the latest state.
  * Record every state transition—including both winning approvals and rejected conflict attempts—in an **append-only, immutable audit log** capturing dispatcher ID/name, timestamp, action, version, and outcome.

### FR-5: Operations Console & Built-In Scenario Simulators

* Provide a live React Operations Console that visualizes:
  * Active refrigerated trucks, temperature zones, pallet capacity bars, and live status (`ACTIVE`, `COOLING_FAILURE`, `RESCUE_IN_PROGRESS`).
  * Active emergencies, ranked local AI rescue recommendations with deterministic proof badges, and one-click Approve/Override controls.
  * Real-time immutable audit log and live event feed.
  * **4 One-Click Chaos Simulators** to prove all backend guarantees directly from the UI:
    1. *Flash-Surge & Split-Booking Simulator* (fires 50–100 concurrent booking requests).
    2. *ERP & IoT Retry Storm Simulator* (fires burst of identical requests with the same idempotency key).
    3. *Mid-Route Cooling Failure Trigger* (breaks cooling on an active truck and runs triage).
    4. *Simultaneous Dispatcher Override Race* (fires two competing approvals at the exact same millisecond).

---

## 4. Non-Functional & Submission Requirements

* **Single-Command Docker:** `docker compose up --build` must start PostgreSQL, run TypeORM migrations, seed realistic cold-chain data, start NestJS, and serve the React Vite frontend with zero manual steps.
* **Documentation:** `README.md` must list the single Docker command at the very top and specify the AI coding agent(s) used.
* **Agent Transparency:** `git-log.md` must be committed with the original, unmodified AI coding agent prompt/command log.