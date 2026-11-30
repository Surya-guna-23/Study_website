---
title: Inventory Management
description: An original guide to on-hand stock, reservations, fulfillment, and idempotent commands.
---

# Inventory Management

Start with the invariant that an order may reserve only stock that is physically on hand and not already reserved.
**Model provenance:** all diagrams and Java below are original pedagogical models, not exact repository UML. The supplied inventory link belongs to a different repository that was not fetched or reviewed.

## BEGINNER START HERE

**First reading:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Distinguish physical units from promises |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | State all three counter invariants |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Identify warehouse-SKU ownership |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw aggregate and write boundary |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Explain reserve, ship and cancel arrows |
| 6. Presentation | [Exactly how to present this](#exactly-how-to-present-this) | Show the counter arithmetic aloud |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace competition for the last units |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain replay before availability checking |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Justify transaction scope without forced patterns |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend retries, shipment and shortages |

Stages 1–8 are **MUST LEARN FIRST**. Multi-item allocation, batches and distributed fulfillment are **LEARN AFTER THE BASICS**.

## Problem and source boundary

Inventory is a record of physical sellable units and commitments against them. Reserving stock does not mean shipping it. Canceling an unshipped reservation does not mean receiving a new delivery.

No Inventory PDF was supplied. The separate linked repository remains unreviewed; this expansion deliberately makes no claims about its class names, algorithms or correctness. Everything below is an original interview model. A source link is not evidence that this design was extracted from that implementation.

**[SAY THIS]** “I will start with one warehouse-SKU reservation. The key invariant is zero or more reserved units, never more than on-hand stock; available is the difference.”

## Objects and drawing order

The existing diagram is the **[RECOMMENDED] FIRST DIAGRAM**. Treat a warehouse-SKU as the consistency boundary; an order containing many SKUs is a separate coordination problem.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | StockItem: warehouse-SKU, onHand, reserved | “This aggregate owns counters that must change consistently.” | Correct resource key visible; add ownership |
| 2 | Reservation: ID, order owner, quantity, status | “A promise has identity so only that promise can be canceled or shipped.” | Lifecycle evidence visible; add use cases |
| 3 | InventoryService: reserve, ship, cancel | “The service selects the aggregate and validates command ownership.” | Workflow visible; add persistence |
| 4 | StockRepository: loadForUpdate, save | “The transaction saves counters and command identity together.” | Durable boundary visible; add notifications |
| 5 | Optional low-stock event after commit | “Alerts are projections of committed stock, not the authority that changes counts.” | Secondary effects separated; trace |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Warehouse shelf and order | “I support receive, reserve, cancel and ship for integer units of one SKU.” | Scope; clarify |
| Clarify | onHand=10, reserved=3, available=7 | “Do we permit backorders? I assume no, so reserved cannot exceed sellable on-hand stock.” | Make invariant explicit; model |
| Identify | StockItem and Reservation | “Counters tell me quantity; reservation identity tells me whose units they are.” | Avoid ownerless decrements; trace |
| Reserve | reserved 3→5 | “Reserving two changes only the promise. Physical on-hand stays ten and available becomes five.” | Correct arithmetic; ship |
| Ship | onHand 10→8, reserved 5→3 | “Shipment consumes both physical stock and the associated promise. Available remains five.” | Distinguish reserve from ship; failure |
| Failure | Two requests see available=3 | “Search is advisory. The atomic writer rechecks availability, so only one request for two can commit.” | Explain race; code |
| Code | request ID check before availability | “An identical retry returns the original reservation, even if remaining availability is now zero. A changed quantity is a conflict.” | Correct replay semantics; defend |
| Close | Repository transaction box | “The aggregate invariant matters more than a behavioral pattern. Multi-SKU atomicity widens the transaction and needs an explicit policy.” | Avoid overselling claims; follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor OrderA
  actor OrderB
  participant InventoryService
  participant StockItem
  OrderA->>InventoryService: reserve R1 for 2 units
  InventoryService->>StockItem: atomic reserve with 3 available
  StockItem-->>OrderA: R1 active, 1 available
  OrderB->>InventoryService: reserve R2 for 2 units
  InventoryService->>StockItem: recheck after R1
  StockItem-->>OrderB: insufficient stock, no mutation
  OrderA->>InventoryService: retry R1
  InventoryService->>StockItem: identity and payload check
  StockItem-->>OrderA: same reservation, still 1 available
```

| Operation from initial 10/0/10 | On-hand | Reserved | Available |
|---|---:|---:|---:|
| Reserve R1 for 4 | 10 | 4 | 6 |
| Cancel R1 | 10 | 0 | 10 |
| Repeat cancel R1 | 10 | 0 | 10 |
| Reserve R2 for 4 | 10 | 4 | 6 |
| Ship R2 | 6 | 0 | 6 |
| Repeat ship R2 | 6 | 0 | 6 |

**[MUST UNDERSTAND]** ship reduces both counters, cancel only reserved. **[SHOULD BE ABLE TO CODE]** identity check and atomic reserve. **[OPTIONAL]** movement ledger and warehouse-selection policy.

## Exact study order

1. **0–5 minutes:** distinguish receiving, reserving, canceling, and shipping stock.
2. **5–10 minutes:** calculate on-hand, reserved, and available counts for one SKU.
3. **10–18 minutes:** draw stock item, reservation, inventory service, and repository boundary.
4. **18–25 minutes:** trace two orders competing for the last units.
5. **25–32 minutes:** implement atomic idempotent reservation for one stock item.
6. **32–40 minutes:** rehearse cancellation, shipment retries, and multi-item tradeoffs.

## Requirements, assumptions, and invariants

For a full counter-by-counter walkthrough, read [Complete worked interview lesson](#complete-worked-interview-lesson).

- Track integer units by `(warehouseId, sku)`; no fractional quantities in the first model.
- `onHand` counts sellable physical units; `reserved` counts units promised to unshipped orders.
- `available = onHand - reserved`; all counts remain nonnegative and reserved never exceeds on-hand.
- Receiving increases on-hand; reservation increases reserved but does not remove physical units.
- Shipping a reservation decreases both on-hand and reserved by its quantity.
- Canceling an unshipped reservation decreases reserved only; repeated cancellation has no second effect.
- Every command has a stable operation ID and payload fingerprint; conflicting ID reuse is rejected.
- Start with one SKU per reservation; an all-or-nothing multi-SKU order needs a wider transaction boundary.
- Backorders, batches, expiry dates, and serial numbers are explicit extensions rather than hidden assumptions.
- Lost or damaged reserved units require shortage resolution; do not silently make available stock negative.

## Minimal class diagram

```mermaid
classDiagram
  class InventoryService {
    -StockRepository repository
    +reserve(key, requestId, quantity) Reservation
    +ship(reservationId)
    +cancel(reservationId)
  }
  class StockItem {
    +String sku
    -long onHand
    -long reserved
    +available() long
    +reserve(id, quantity) Reservation
  }
  class Reservation {
    +String id
    +long quantity
    +Status status
  }
  class StockRepository {
    +loadForUpdate(key) StockItem
    +save(item)
  }
  InventoryService --> StockRepository
  StockRepository --> StockItem
  StockItem "1" *-- "*" Reservation
```

## Incremental DRAW / SAY

1. **DRAW:** three counters: on-hand 10, reserved 3, available 7. **SAY:** “Reservation promises units without removing them.”
2. **DRAW:** reserve +2, then ship 2. **SAY:** “Shipment reduces both on-hand and reserved.”
3. **DRAW:** a reservation ID next to the counters. **SAY:** “We need ownership to release the correct promise.”
4. **DRAW:** a lock or version on one warehouse-SKU row. **SAY:** “Availability check and increment must commit together.”
5. **DRAW:** canceled and shipped terminal states. **SAY:** “Retries consult the record instead of decrementing again.”

## Main method-call runtime

This wholly original driver is not asserted to match the unreviewed repository.

1. `main()` creates stock W1/SKU1 with on-hand 10, reserved 0.
2. `InventoryService.reserve(key, "R1", 4)` loads the stock item under its write boundary.
3. `StockItem.reserve()` checks the request ID, validates quantity, and verifies four units are available.
4. Commit reservation R1 plus reserved=4 together; available becomes 6.
5. `ship("R1")` checks that R1 is active, then commits on-hand=6, reserved=0, status=SHIPPED.
6. A repeated ship request returns the recorded shipment rather than decrementing the counters again.

**Failure flow:** R2 and R3 each request four units while only six are available.
One reserves successfully; the second rechecks after serialization and is rejected with available=2.
If an order cancels before shipment, cancel its active reservation; do not increase on-hand because the goods never left.
Unknown warehouse fulfillment outcomes need reconciliation before cancellation, otherwise physically shipped goods may be resold.

## Visual invariant: reserved stock is not available stock

```mermaid
flowchart LR
  Initial["On hand 10; reserved 0; available 10"] --> Reserve["Reserve 3: on hand 10; reserved 3; available 7"]
  Reserve --> Ship["Ship those 3: on hand 7; reserved 0; available 7"]
  Reserve --> Release["Cancel instead: on hand 10; reserved 0; available 10"]
```

In this simplified model, available equals on-hand minus reserved. Reservation promises stock without physically removing it; shipment consumes both on-hand stock and its reservation. Damaged, quarantined or in-transit units require additional explicit categories rather than silently changing this equation.

**Checkpoint:** shipping a reservation twice must not decrement stock twice. Concurrent reservations must atomically verify available quantity, and every release must identify the reservation it owns.

## Original Java critical method

Excerpt inside one `StockItem`; all writers share its monitor and `requests` retains terminal reservations for idempotency.
`Reservation` is immutable to callers; lifecycle changes also occur through the stock item's guarded methods.

```java
synchronized Reservation reserve(String requestId, long quantity) {
    if (requestId == null || requestId.isBlank() || quantity <= 0) {
        throw new IllegalArgumentException("Invalid request");
    }
    Reservation prior = requests.get(requestId);
    if (prior != null) {
        if (prior.quantity() != quantity) throw new IllegalArgumentException("ID conflict");
        return prior;
    }
    if (quantity > onHand - reserved) throw new IllegalStateException("Insufficient stock");
    Reservation created = Reservation.active(requestId, quantity);
    requests.put(requestId, created);
    reserved += quantity;
    return created;
}
```

Here the object already fixes warehouse and SKU; a service-wide fingerprint must also include those fields and the order owner.
The monitor provides no cross-process protection or crash persistence. A database transaction must save counters and request identity together.

## Pattern decision and tradeoffs

- **Primary:** Repository plus an aggregate transaction boundary for one warehouse-SKU; correctness matters more than a named behavioral pattern.
- **Optional:** Strategy for warehouse selection and Observer/outbox notifications for low-stock alerts.
- **Avoid:** a Singleton inventory map or treating stock search as a guaranteed allocation.
- Pessimistic row locks simplify high-contention updates; optimistic versions work well with fewer collisions but need bounded retries.
- Reserving multiple SKUs in one database can use ordered locks and a transaction; distributed warehouses may require compensation.
- A movement ledger improves auditability, while cached counts accelerate reads; reconciliation checks the two remain consistent.
- Reservations with expiry reduce abandoned stock holds, but cannot expire during uncertain physical fulfillment without coordination.

## Ready-to-speak interview presentation

> “I separate on-hand, reserved, and available stock. Reserve promises units; ship removes them physically and releases the promise; cancel only releases the promise. A warehouse-SKU aggregate owns the availability check and update, and command IDs make retries safe. I start with one-SKU operations, then explain the transaction or compensation needed for a multi-item order. This guide is an original design because the supplied separate repository was not reviewed.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Calculate the three counters across receive, reserve, cancel, and ship.
- [ ] Draw ownership from stock item to reservation.
- [ ] Explain why cancel does not add physical stock.

### Round 2 — implementation, 25 minutes
- [ ] Test zero/negative quantities and competing requests for the last units.
- [ ] Test duplicate reserve, conflicting ID reuse, repeated cancel, and repeated ship.
- [ ] Assert the count invariants after every accepted command.

### Round 3 — interview, 10 minutes
- [ ] Compare optimistic versions with row locks.
- [ ] Explain multi-SKU atomicity and rollback/compensation requirements.
- [ ] Handle a shipment timeout without incorrectly releasing stock.

## Sources and reviewed scope

- [Supplied inventory repository directory](https://gitlab.com/shrayansh8/interviewcodingpractise/-/tree/main/src/main/java/com/conceptandcoding/LowLevelDesign/DesignOrderManagementSystem?ref_type=heads) belongs to `interviewcodingpractise`, not the locally reviewed `lld-lowleveldesign` clone.
- That separate source was not fetched or reviewed; its classes, behavior, current revision, and correspondence to this model are unverified.
- No pinned inventory implementation claim is made. The original excerpt was not executed and demonstrates only one in-memory consistency boundary.

## Answered follow-ups and test oracles

1. **Why retain canceled reservations?** They identify terminal operations. Deleting all evidence makes a delayed retry look like a new reservation and may consume units again.
2. **Can reservation expiry always free stock?** Not if fulfillment may already have shipped it. Coordinate expiry with shipment state and reconcile uncertain external outcomes.
3. **How do damaged units affect promises?** Record the physical shortage, prevent further sale and resolve affected reservations. Do not silently pretend all commitments remain fulfillable.
4. **Is a row version enough?** Only if the write condition checks it and the retry recomputes against fresh state. Blindly retrying an old increment can violate availability.
5. **What about all-or-nothing orders?** Lock all affected keys in stable order and commit together in one database, or use an explicitly compensating distributed workflow. Single-SKU success does not imply order-wide success.
6. **How is cancellation authorized?** Validate the order/owner and reservation lifecycle at the service boundary. Knowing a reservation ID is not sufficient permission to release it.
7. **What if receiving overflows a counter?** Bound inputs and use checked arithmetic. Positive quantities do not prevent integer overflow in an accumulated total.
8. **Which failure is most revealing?** A shipment timeout followed by cancellation. Until physical dispatch is resolved, freeing the promise can resell units that already left the warehouse.

**Test oracles:** every accepted command preserves `0 <= reserved <= onHand`; two contenders cannot reserve more than availability; same-ID same-payload replay changes no counters; cancel and ship cannot both consume an active reservation; rejected multi-item orders leave no accidental partial claims under an all-or-nothing contract.

**Final rehearsal:** calculate receive/reserve/cancel/ship before drawing classes, then justify the ownership record and atomic write boundary. State openly that this is an original model, not an audit of the supplied separate repository.

## Complete worked interview lesson

### 1. Start with what the warehouse actually promises

A warehouse physically holds units, promises some to orders, and eventually ships them. Reserving units does not make them disappear from the shelf. Cancelling an unshipped reservation does not create new physical units. Those two observations give the model its three quantities: on-hand, reserved and available.

Use one warehouse-SKU key for the first design. Identical SKU codes in different warehouses are not the same stock pool. A product catalogue describes the item; StockItem describes quantity at one location.

**Opening script:** “I will distinguish physical sellable stock from promised stock. Every operation preserves nonnegative availability, and each promise has an identity so retries cannot reserve or release units twice.”

### 2. Fix the quantity and fulfillment contract

| Question | Baseline | Extension if needed |
|---|---|---|
| Fractional units? | No, integer pieces | Introduce explicit unit/precision semantics |
| Backorders allowed? | No | Separate demand beyond stock from ordinary reservation |
| One SKU or entire cart? | One SKU per atomic operation | Multi-SKU all-or-none needs a wider transaction |
| Does reserve remove physical stock? | No | Only confirmed shipment reduces on-hand |
| Can active shipment expire automatically? | Not while its outcome is uncertain | Coordinate fulfillment and release |
| Are damaged/quarantined goods included? | Only sellable units are in baseline on-hand | Model additional categories and shortage resolution explicitly |

The linked Inventory source is in a separate repository and remains unreviewed. This lesson is an original design, not a claim about that repository's exact types, locking or fulfillment implementation. A public link is not evidence of a completed audit.

### 3. Explain responsibilities before the database

StockItem owns counters and reservation transitions for one key. Reservation records how many units a particular operation owns and whether that promise is active, cancelled or shipped. InventoryService checks authorization and coordinates the request. StockRepository loads and saves under a stated transaction/version contract.

Several reservations can be active on the same StockItem. Unlike one cinema seat, a quantity pool does not have one exclusive owner. Releasing R1 must subtract R1's quantity without disturbing R2. That is why both counters and ownership records are necessary.

Search can display approximate availability. The authoritative reservation operation must check fresh availability while it commits the new claim; a search response is not a guarantee that units are still free.

### 4. Work a full stock ledger

| Operation | On-hand | Reserved | Available | Explanation |
|---|---:|---:|---:|---|
| Initial | 10 | 0 | 10 | Ten sellable physical units |
| Receive 5 | 15 | 0 | 15 | More physical units |
| Reserve R1 for 4 | 15 | 4 | 11 | Four promised, still on shelf |
| Reserve R2 for 6 | 15 | 10 | 5 | Two simultaneous ownership records |
| Cancel R1 | 15 | 6 | 9 | Release its promise only |
| Ship R2 | 9 | 0 | 9 | Six leave shelf and six cease to be reserved |
| Replay ship R2 | 9 | 0 | 9 | No second consumption |

Notice that shipping R2 does not change available quantity: both on-hand and reserved fall by six. Those units had already stopped being available when they were reserved. If shipping reduces only on-hand, reserved may exceed on-hand or availability may be artificially depressed.

### 5. Draw the owner and atomic boundary

Draw StockItem W1/SKU1 with `onHand`, `reserved` and derived `available`. Beneath it, draw R1 and R2 with quantities and lifecycle. Above it, draw InventoryService and StockRepository.

Put a boundary around “check request ID, check quantity, check availability, create reservation, update reserved.” Say: “This is one business action even though it contains several map and counter operations.”

Use the existing minimal diagram first. Add a movement ledger only when audit/rebuild is required, and add warehouse selection separately from stock mutation. The algorithm for choosing a warehouse does not grant permission to oversell it.

### 6. Read the reservation method carefully

Reject blank IDs and nonpositive quantities before looking for capacity. An existing ID with the same quantity returns its recorded reservation, including a terminal state if it already shipped or cancelled. It must not recreate active ownership just because availability has increased since the original request.

The StockItem already fixes warehouse and SKU, but the service-wide fingerprint must also bind order ownership and key. Without that, two unrelated orders could accidentally share an idempotency identity.

Compare quantity with `onHand - reserved` inside the monitor, then create the reservation and increase reserved. Under the baseline invariant and bounded nonnegative counters, a successful reservation cannot push reserved past on-hand. Receiving and other accumulated operations still require checked arithmetic to prevent overflow.

All writers, including cancel, ship and receive, must use the same boundary. Returning the mutable reservation or counter maps would let callers bypass lifecycle checks. The method is an in-memory example, not a durable transaction, and Java has not been executed.

### 7. Explain a race with numbers

Suppose available is six. R3 and R4 each request four. Both might read six from a search cache. R3 commits first, increasing reserved by four and leaving two available. R4 then rechecks and rejects. A test must observe one success, one failure and two remaining units, never eight units promised out of six.

Pessimistic row locking makes that serialization explicit. Optimistic versioning can also work if a failed conditional write reloads the current state and recomputes feasibility. Blindly retrying the same old increment after a conflict is not optimistic concurrency control.

The reservation record and counters must persist together. A counter increment without a corresponding owner leaks stock; an owner record without the matching reserved count can permit overselling.

### 8. Handle shipment ambiguity and stock loss

If an external warehouse command times out, the units may already have shipped. Do not automatically cancel and make them available to another buyer. Retain the reservation/fulfillment identity and reconcile the warehouse outcome before deciding whether to release or consume it.

If reserved goods are damaged, acknowledge the physical discrepancy and stop new allocations for the affected stock. The simple `reserved <= onHand` model cannot faithfully represent every shortage without an extension. Record shortage/quarantine information and resolve or reassign affected promises through an explicit workflow; do not hide the damage by retaining a fictional sellable count.

This is an example of a requirement changing the state model. Adding an exception field is not enough unless its effect on search, reservation, shipping and reconciliation is defined.

### 9. Widen scope only when the order requires it

For an all-or-nothing order containing SKU A and SKU B, reserving A and then failing B must not leave an accidental partial order. In one database, acquire keys in a stable order and commit the whole set transactionally. Across independent warehouses, a compensating workflow may be required and intermediate states must be visible.

A compensation is another business operation that can fail or retry. Give it identity and lifecycle rather than pretending a remote partial reservation can always be rolled back like a local variable.

**Pattern answer:** “The important abstraction is the StockItem ownership boundary and repository transaction. Strategy may select a warehouse; Observer or an outbox may deliver low-stock alerts. Neither changes the quantity invariant.”

### 10. Practice with counters, not just messages

For each command assert all three counts and the targeted reservation status. Repeated cancellation decreases reserved zero additional times. Repeated shipment changes neither on-hand nor reserved. A cancelled reservation cannot later ship through the same normal lifecycle.

Use the table above as a deterministic fixture. Add a race for the final units, a conflicting reused ID, an integer-overflow receive, and a shipment-timeout-then-cancel scenario. A printed “reserved successfully” message is not a sufficient oracle.

**Closing script:** “I derived availability from physical and promised quantities, then attached identity to every promise. Reserve, cancel and ship have different counter effects. One warehouse-SKU boundary protects the compound operation, while multi-item orders require a deliberately wider transaction. Unknown fulfillment and physical shortages are modeled explicitly rather than repaired by arbitrary counter edits.”

**Ready to move on:** reproduce the full stock table and explain why shipment leaves available unchanged for an already reserved quantity.