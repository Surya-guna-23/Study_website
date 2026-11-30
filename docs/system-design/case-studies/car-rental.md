---
title: Car Rental
description: Model availability intervals, reservation lifecycle, and independent billing policies.
---

# Car Rental

The central problem is reserving a particular vehicle for a time interval without double booking it.
**Model provenance:** the diagram and excerpt are original pedagogical models, not exact repository UML. The car-rental repository directory was discovered during local inspection, not supplied as a car source link.

## BEGINNER START HERE

**Read first:** [Problem and source interpretation](#problem-and-source-interpretation). **Complete script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / readiness check |
|---|---|---|
| 1. Problem | [Problem and source interpretation](#problem-and-source-interpretation) | Explain a vehicle claim over time |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | State interval and lifecycle assumptions |
| 3. Classes | [Objects and drawing order](#objects-and-drawing-order) | Separate identity, inventory and billing |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw the baseline before repository detail |
| 5. Drawing | [Objects and drawing order](#objects-and-drawing-order) | Narrate each new box |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Deliver the whole presentation |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace a race and an unpaid return |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Write the overlap predicate |
| 9. Decisions | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Justify pricing Strategy, not Singleton |
| 10. Practice | [Answered follow-ups](#answered-follow-ups) | Explain cancellation and recovery |

**MUST LEARN FIRST:** stages 1–8. **LEARN AFTER THE BASICS:** multi-store returns, distributed locking and stages 9–10.

## Problem and source interpretation

A car can be operational and still unavailable for a future interval. A customer can return it physically while still owing money. Those two distinctions prevent most beginner modelling mistakes.

**Source review, 2026-11-30:** full extracted text of both supplied 11-page PDFs read. Their extracted teaching content is substantially the same; they remain two source links, not two independent requirements. Images were not visually inspected. The existing pinned Java review below is not expanded into a claim about every inventory implementation.

| PDF pages | Source idea | Consequence for our model |
|---|---|---|
| 1–2 | Store selection, vehicle search, reserve, trip, bill, payment | Start with the complete customer journey, then scope one store |
| 3–5 | Inventory and reservation managers per store, explicitly not Singletons | Ownership follows the store, not a global variable |
| 6 | ReservationRepository breaks a circular manager dependency | Separate shared records instead of two managers calling each other recursively |
| 7–8 | Concurrent collections still require per-vehicle check-and-reserve locking | Thread-safe individual operations do not make the entire workflow atomic |
| 8–9 | Bill refers to reservation; payment refers to bill | Payment retries must not repeat the trip return |

Our half-open UTC calendar and explicit turnaround policy are proposed refinements. Do not attribute their precise semantics to the PDF.

## Objects and drawing order

The existing diagram is the **[RECOMMENDED] FIRST DIAGRAM**. The `ReservationCalendar` used in the Java excerpt is a per-vehicle collaborator hidden inside the service in that simplified view; add it when discussing concurrency.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Vehicle: ID, type, operational | “This records which asset can be rented, not every future booking.” | Asset visible; add interval claim |
| 2 | Reservation: ID, vehicle ID, start, end, status | “One reservation blocks one vehicle for a planned period.” | Ownership over time visible; add service |
| 3 | RentalService: reserve, pickup, returnVehicle | “The service coordinates lifecycle operations, including which calendar must change.” | Use cases visible; expose calendar |
| 4 | ReservationCalendar: active, reserve | “All changes for a vehicle pass through one check-and-insert boundary.” | Lock scope visible; add pricing |
| 5 | PricingPolicy and Bill reference | “Billing varies without changing interval conflicts; bill payment is separate.” | Independent policy visible; trace the race |

Do not draw a Repository merely to increase the class count. Add it when persistence or circular dependencies create a concrete need, and state whether its operations are transactional.

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Vehicle and timeline | “I will model search, reservation, pickup, return, billing and payment, starting with one store.” | State end-to-end scope; clarify |
| Clarify | Touching intervals [10,11), [11,12) | “Can adjacent reservations touch, or do we need cleaning time? I will use half-open intervals and make a buffer explicit.” | Avoid ambiguous overlap; model |
| Identify | Vehicle, Reservation, service | “Vehicle is the asset; Reservation records a time claim; the service controls state transitions.” | Assign owners; expose atomic boundary |
| Reserve | Calendar lock around scan and insert | “Search is advisory. I recheck overlap while holding the vehicle boundary and insert before releasing it.” | Explain the concurrency guarantee; trace lifecycle |
| Lifecycle | RESERVED → IN_USE → COMPLETED | “Pickup validates readiness. Return records actual time without overwriting the planned interval.” | Preserve business evidence; discuss payment |
| Failure | Unpaid bill beside completed return | “A payment decline leaves a debt, not a physically occupied car. An earlier late return can still prevent the next pickup.” | Separate physical and financial state; code |
| Code | Two strict comparisons | “Intervals overlap only when each starts before the other ends. Equality at the boundary is allowed.” | Make predicate concrete; defend |
| Close | PricingPolicy off the calendar path | “I use Strategy for hourly/daily tariffs, not for every vehicle type. Per-vehicle locking protects this JVM; shared deployment needs transactional coordination.” | State limits; follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor CustomerA
  actor CustomerB
  participant RentalService
  participant ReservationCalendar
  CustomerA->>RentalService: reserve(V1, 10, 12)
  RentalService->>ReservationCalendar: check and insert under vehicle lock
  ReservationCalendar-->>CustomerA: R1 RESERVED
  CustomerB->>RentalService: reserve(V1, 11, 13)
  RentalService->>ReservationCalendar: recheck committed intervals
  ReservationCalendar-->>CustomerB: unavailable without insertion
  CustomerA->>RentalService: pickup(R1) then returnVehicle(R1)
  RentalService-->>CustomerA: completed return and separate bill
```

| Existing interval | New interval | Expected result |
|---|---|---|
| [10,12) | [12,14) | Allowed without a buffer |
| [10,12) | [11,13) | Conflict |
| [10,12) | [10,12) | Conflict, not an automatic retry |
| [10,12) | [9,13) | Conflict: full containment |
| Any | [12,12) | Invalid request |

**[MUST UNDERSTAND]** lock must include recheck and insert. **[SHOULD BE ABLE TO CODE]** overlap plus validation. **[OPTIONAL]** indexed calendars, insurance and cross-store logistics.

## Exact study order

1. **0–5 minutes:** walk through search, reserve, pickup, return, and payment.
2. **5–10 minutes:** define interval boundaries and reservation states before drawing classes.
3. **10–18 minutes:** draw vehicle, reservation, service, and pricing policy.
4. **18–25 minutes:** trace two overlapping requests for the same vehicle.
5. **25–32 minutes:** implement the atomic availability check and insertion.
6. **32–40 minutes:** rehearse cancellation, late return, and billing tradeoffs.

## Requirements, assumptions, and invariants

- One store initially; search by vehicle type and a requested pickup/return interval.
- Use UTC instants and half-open intervals `[start, end)`; adjacent bookings may touch.
- `start` must precede `end`; add a turnaround buffer later if cleaning takes time.
- Lifecycle: `RESERVED → IN_USE → COMPLETED`, or `RESERVED → CANCELLED`.
- Active intervals for the same vehicle cannot overlap; a search result is not a reservation.
- Pickup requires a valid reservation and operational vehicle; completing twice must not bill twice.
- Store money in minor units with currency, and snapshot the accepted pricing policy/version.
- License verification, insurance, and damage claims are external integrations, not implemented in the first model.

## Minimal class diagram

```mermaid
classDiagram
  class RentalService {
    -Map reservations
    +reserve(vehicleId, start, end) Reservation
    +pickup(id)
    +returnVehicle(id)
  }
  class Vehicle {
    +String id
    +String type
    +boolean operational
  }
  class Reservation {
    +String id
    +Instant start
    +Instant end
    +Status status
    +cancel()
  }
  class PricingPolicy {
    +quote(reservation) Money
  }
  RentalService --> Vehicle
  RentalService "1" *-- "*" Reservation
  Reservation "*" --> "1" Vehicle
  RentalService --> PricingPolicy
```

## Incremental DRAW / SAY

1. **DRAW:** one vehicle and a time axis. **SAY:** “Availability is a calendar property, not a single free/busy flag.”
2. **DRAW:** two touching intervals. **SAY:** “Half-open boundaries allow immediate reuse under this assumption.”
3. **DRAW:** `RentalService → Reservation`. **SAY:** “The service owns check-and-reserve as one operation.”
4. **DRAW:** the lifecycle next to the reservation. **SAY:** “Cancellation releases capacity; completion records actual return.”
5. **DRAW:** a separate pricing policy. **SAY:** “A new tariff should not change collision detection.”

## Main method-call runtime

These are original teaching APIs, not a literal reproduction of the discovered implementation.

1. `main()` creates a store, an operational vehicle, and `RentalService`.
2. `search(type, start, end)` returns candidates using current reservation data.
3. `reserve(vehicleId, start, end)` rechecks availability under the vehicle's consistency boundary.
4. The service records a `RESERVED` reservation with immutable interval and quoted price metadata.
5. `pickup(id)` checks state and identity, then records actual pickup and transitions to `IN_USE`.
6. `returnVehicle(id)` records actual return, marks completion, and asks `PricingPolicy.quote()` for the bill.
7. Payment settles the bill separately; a payment retry must not repeat the vehicle return.

**Failure flow:** two customers search before either reserves. Both see the car, but only one overlapping reservation commits.
The second receives an availability conflict and can search again. A later payment failure leaves an unpaid bill, not an occupied car.
If the earlier customer returns late, block the next pickup and offer reassignment; do not pretend planned intervals guarantee physical readiness.

## Visual invariant: overlap is decided at commit

![Booking A ends at 10:00; a new 10:00 booking is adjacent and valid, while a 09:30 to 10:30 booking overlaps and is rejected.](/img/concepts/half-open-bookings.svg)

Treat each row as a request for the **same vehicle**. The open right endpoint means 10:00 no longer belongs to booking A. This explains both the strict comparisons in the overlap predicate and why cleaning or turnaround buffers, if required, must be modeled explicitly rather than quietly changing endpoint semantics.

```mermaid
flowchart LR
  Search["Search snapshot says vehicle available"] --> Request["Request interval 09:00 to 10:00"]
  Request --> Commit["Atomic overlap check and insertion for this vehicle"]
  Commit --> Adjacent["Existing 10:00 to 11:00: compatible"]
  Commit --> Conflict["Existing 09:30 to 10:30: reject"]
```

Intervals are half-open: the start is included and the end excluded. Two reservations overlap when each starts before the other ends. A search result is advisory; the protected commit must recheck current reservations because another caller can reserve between search and booking.

**Checkpoint:** allow adjacent intervals but reject an enclosing or enclosed interval too. Convert timezone-aware input to a consistent timeline before comparison; local clock labels alone are insufficient across daylight-saving changes.

## Original Java critical method

Excerpt inside a single-vehicle `ReservationCalendar`; all writes use this monitor and intervals are immutable.
`active` contains capacity-blocking reservations, and `Reservation.create()` has no external side effects.

```java
synchronized Reservation reserve(Instant start, Instant end) {
    if (start == null || end == null || !start.isBefore(end)) {
        throw new IllegalArgumentException("Invalid interval");
    }
    boolean conflict = active.stream().anyMatch(r ->
        start.isBefore(r.end()) && r.start().isBefore(end));
    if (conflict) throw new IllegalStateException("Unavailable");
    Reservation created = Reservation.create(start, end);
    active.add(created);
    return created;
}
```

The monitor protects one in-memory calendar only. Multiple service instances require transactional range exclusion or serialized writes per vehicle.
Cancellation must remove or deactivate the reservation through the same boundary, never by exposing the mutable collection.

## Pattern decision and tradeoffs

- **Primary:** Strategy for hourly/daily pricing when those policies actually vary.
- **Optional:** Repository for persistence and an explicit State implementation if lifecycle actions become complex.
- **Avoid:** subclasses for every vehicle-rate combination; vehicle category and pricing are separate axes.
- A per-vehicle lock avoids global serialization; database constraints are needed once processes multiply.
- Planned versus actual return times must stay separate; overwriting the plan loses audit and pricing context.
- Conservative turnaround buffers reduce utilization but make late or unclean returns less disruptive.

## Ready-to-speak interview presentation

> “I treat a reservation as a claim on a vehicle over a half-open interval. Search is advisory; reserve rechecks and inserts atomically. Reservation states control pickup, cancellation, and return, while a pricing strategy handles the bill independently. I keep planned and actual timestamps separate. The first implementation uses one serialized vehicle calendar; a database-backed version must preserve the same no-overlap invariant across instances.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw adjacent, nested, and partially overlapping intervals.
- [ ] Trace reservation through pickup and return without mentioning payment first.
- [ ] Explain why a vehicle status flag cannot represent future availability.

### Round 2 — implementation, 25 minutes
- [ ] Test equal endpoints, invalid intervals, and concurrent overlapping requests.
- [ ] Test cancellation releases only its own interval.
- [ ] Test repeated completion and payment callbacks do not duplicate billing.

### Round 3 — interview, 10 minutes
- [ ] Explain lock scope and the multi-process limitation.
- [ ] Handle a late return that affects the next customer.
- [ ] Add a new tariff without changing reservation conflict logic.

## Sources and reviewed scope

- Discovered and reviewed [carrental Demo](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/carrental/Demo.java) and [ReservationManager](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/carrental/reservation/ReservationManager.java) locally at the pinned commit.
- Observed: Demo searches dates, reserves, starts and submits a trip, then bills and pays. ReservationManager calls inventory reserve/release and saves or removes reservations.
- The inventory implementation was not reviewed here; its locking and overlap semantics are not verified. The UTC/half-open model above is original; Java was not executed.
- Full extracted text of both supplied 11-page PDFs reviewed on 2026-11-30: [PDF 1](https://drive.google.com/file/d/1QR51mRs_1cM7Cq5aDlPLKAvrjHMtLiU0/view?usp=drive_link) and [PDF 2](https://drive.google.com/file/d/11UNsQAciYNTr1iDkkR_H9hJ5lj4A4kr4/view?usp=drive_link). Embedded UML was not visually verified.

## Answered follow-ups

1. **Why not ConcurrentHashMap alone?** It protects a map operation, not an availability scan followed by reservation creation and inventory update. The invariant spans all of those actions.
2. **How do identical retries differ from identical intervals?** A stable request ID and matching payload identify a replay. Two different customers asking for the same interval are competing reservations, not duplicates.
3. **How do you cancel safely?** Transition only the owned RESERVED record and deactivate its interval through the same calendar boundary. Retain history rather than deleting evidence needed for retries.
4. **What if the return endpoint is called twice?** Return the existing completion and bill identity after checking the same reservation. Do not create a second bill or repeatedly release capacity.
5. **How do tariffs change?** Persist the agreed pricing version and terms with the reservation. A new strategy should not silently reprice already accepted bookings.
6. **What if a car is damaged after booking?** Keep reservation history, mark operational readiness separately, and reassign or cancel according to an explicit policy. Non-overlapping dates alone do not guarantee a usable car.
7. **How do multiple stores change the design?** Each store owns inventory; a cross-store return changes actual location and future availability. Add transfer coordination instead of one global singleton inventory.
8. **What tests distinguish the design?** Race two overlapping inserts, allow exact adjacency, reject containment overlaps, cancel only the matching claim, and ensure payment retry never repeats return.

**Final rehearsal:** narrate one normal trip, one overlapping race, and one unpaid completed return. Show which object owns each transition before discussing repository interfaces.