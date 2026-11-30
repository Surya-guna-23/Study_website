---
title: Vending Machine
description: An original state-based guide to credit, stock, change, and dispensing uncertainty.
---

# Vending Machine

Design a cash-only machine that never promises a product unless both stock and exact change can be reserved.
**Model provenance:** this is an original pedagogical model, not exact repository UML. The supplied PDF's full text and printed Java were reviewed on 2026-11-30; no separate repository implementation was reviewed. Hardware recovery below is a proposed design, not a source guarantee.

## BEGINNER START HERE

**Read first:** [Problem and source interpretation](#problem-and-source-interpretation). **Complete script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source interpretation](#problem-and-source-interpretation) | Explain money, product and change ownership |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Decide cash, cancel and failure policies |
| 3. Classes | [Objects and drawing order](#objects-and-drawing-order) | Separate state, inventory, planning and motor |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw the four-box baseline |
| 5. Drawing | [Objects and drawing order](#objects-and-drawing-order) | Add legal transitions progressively |
| 6. Present | [Exactly how to present this](#exactly-how-to-present-this) | Justify State with differing legal inputs |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace success, rejection and uncertainty |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain a pure preflight method |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Enum first versus State classes |
| 10. Practice | [Answered follow-ups](#answered-follow-ups) | Defend refund and motor retry behavior |

**MUST LEARN FIRST:** stages 1–8. **LEARN AFTER THE BASICS:** durable hardware journals, bounded coin search and advanced recovery.

## Problem and source interpretation

The same button cannot mean the same thing in every state. Inserting money while already dispensing should not start a second sale. Cancellation before dispensing is different from cancellation after a product might have dropped.

**Full 12-page PDF extracted text read on 2026-11-30.** Pages 1–3 introduce State with traffic lights; pages 4–8 cover vending states and operations; pages 9–12 show inventory and a demonstration. Images were not visually verified and Java was not run.

| Printed source detail | Why the interview explanation must go further |
|---|---|
| Narrative says invalid operations throw, but abstract State defaults mostly do nothing | A no-op can hide an invalid transition; define rejection explicitly |
| Refund methods construct `IdleState(machine)` before returning the coin list | That constructor clears the list, so the returned list does not demonstrate refunding the original coins |
| `getChange` returns an amount and prints a message | It does not choose a feasible set of physical coins |
| `DispenseState` performs dispensing in its constructor and sets Idle internally | The outer setter can subsequently install the just-constructed DispenseState, obscuring the intended final state |
| Sold-out inventory is updated immediately after a printed dispense message | Printing is not a sensor acknowledgement or evidence of physical delivery |

These are static observations of the printed example, not executed bug reports. The original model below makes transitions explicit and distinguishes planning from hardware effects; it does not claim to repair the external repository.

## Objects and drawing order

Use the **[RECOMMENDED] FIRST DIAGRAM** below. Add individual concrete State classes only when their operation-specific behavior justifies the extra boxes.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Machine: state, credit, selectedSlot | “The session owns credit and which inputs are currently legal.” | One lifecycle owner; add stock |
| 2 | Inventory: available, reserve | “I must claim a product before commanding the motor.” | Physical capacity visible; add money planning |
| 3 | ChangePlanner: exact(amount) | “Enough total cash does not guarantee the required change combination.” | Feasibility visible; add motor |
| 4 | Dispenser: dispense(vendId, slot) | “This returns a definite or uncertain hardware outcome, not an assumed success.” | External boundary visible; add states |
| 5 | IDLE, COLLECTING, DISPENSING, OUT_OF_SERVICE | “While dispensing, new customer input cannot change this operation.” | Legal transitions visible; trace cancellation |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Product, coin escrow, customer | “I will model one cash purchase at a time, including change and cancellation.” | Set scope; clarify hardware contract |
| Clarify | Note escrow and exact change | “Can we return the inserted coins before vending? I assume escrow support and integer minor units.” | Make cancellation implementable; identify states |
| Model | Four states beside Machine | “Input legality depends on state. I start with explicit transitions, then extract State classes if branches become complex.” | Justify pattern without forcing classes; add collaborators |
| Plan | Stock and change checks before motor | “prepareVend produces a plan without mutating resources. I then reserve that plan before any other event can consume it.” | Separate feasibility and ownership; trace success |
| Success | Vend ID → product → change → completion | “The operation completes only after physical outcomes and liabilities are accounted for.” | Avoid premature reset; failure |
| Failure | Timeout → out of service | “If the motor acknowledgement is missing, I do not know whether the product fell. I stop and reconcile instead of blindly dispensing or refunding again.” | Explain unknown result; code |
| Code | Underline state/stock/credit/change guards | “Every preflight rejection leaves stock and cash unchanged, allowing a suitable retry or cancellation.” | Connect code to invariant; close |
| Close | State vs hardware adapter | “State handles legal operations; an adapter isolates hardware. Neither makes a physical command transactional.” | Defend responsibilities; follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Customer
  participant Machine
  participant Inventory
  participant ChangePlanner
  participant Dispenser
  Customer->>Machine: select price 65 and insert 100
  Machine->>Inventory: check stock
  Machine->>ChangePlanner: exact(35)
  alt stock and change feasible
    Machine->>Machine: reserve plan and identify vend
    Machine->>Dispenser: dispense(vendId, slot)
    alt definite success
      Dispenser-->>Machine: delivered
      Machine-->>Customer: product and accounted change
    else unknown hardware result
      Machine->>Machine: retain journal and stop sales
    end
  else preflight rejected
    Machine-->>Customer: continue collecting or cancel
  end
```

Suppose change due is 6 and the bank has one 4-unit coin and two 3-unit coins, but no 1-unit coins. Largest-first chooses 4 and gets stuck; 3+3 succeeds. This is why the planner's contract is bounded exact change, not “greedy always works.” The short Java method calls such a planner; it does not implement the search.

**[MUST UNDERSTAND]** a vend plan is not a reservation. **[SHOULD BE ABLE TO CODE]** side-effect-free preflight. **[OPTIONAL]** hardware journal details, while still stating that unknown physical outcomes cannot be retried blindly.

## Exact study order

1. **0–5 minutes:** describe select → insert coins → vend → collect product/change.
2. **5–10 minutes:** choose cancellation, exact-change, and hardware-failure policies.
3. **10–18 minutes:** draw machine state, inventory, change planner, and dispenser.
4. **18–25 minutes:** trace one successful purchase and one insufficient-change rejection.
5. **25–32 minutes:** implement preflight planning without stock or money mutation.
6. **32–40 minutes:** distinguish definite failure from an unknown hardware outcome.

## Requirements, assumptions, and invariants

- One active customer session; fixed product slots and integer minor-unit prices.
- Accept a configured set of coin denominations; reject unsupported coins before crediting them.
- Keep inserted coins in escrow until a purchase succeeds; cancellation can return those same coins.
- States: `IDLE`, `COLLECTING`, `DISPENSING`, and `OUT_OF_SERVICE`.
- Selection may change while collecting; credit belongs to the session, not a product.
- A vend needs available stock, sufficient credit, and a feasible bounded change plan.
- Exact-change planning respects coin counts, not just total monetary value.
- Once dispensing starts, block further input until a definite outcome or recovery decision.
- Decrement stock and consume escrow once per successful vend ID; never retry an uncertain physical dispense blindly.

## Minimal class diagram

```mermaid
classDiagram
  class Machine {
    -State state
    -long credit
    -String selectedSlot
    +insertCoin(value)
    +prepareVend() VendPlan
    +cancel()
  }
  class Inventory {
    -Map slots
    +available(slot) int
    +reserve(slot, vendId)
  }
  class ChangePlanner {
    -Map coinCounts
    +exact(amount) Optional
  }
  class Dispenser {
    +dispense(vendId, slot) Outcome
  }
  Machine --> Inventory
  Machine --> ChangePlanner
  Machine --> Dispenser
```

## Incremental DRAW / SAY

1. **DRAW:** four state circles. **SAY:** “The same input has different legality depending on lifecycle state.”
2. **DRAW:** escrow separately from the coin bank. **SAY:** “Cancellation returns the customer's inserted coins.”
3. **DRAW:** stock and change reservations before the motor. **SAY:** “Check both resources before issuing a physical command.”
4. **DRAW:** a vend ID on the command. **SAY:** “Recovery identifies one operation, not a new sale.”
5. **DRAW:** UNKNOWN leading to out-of-service. **SAY:** “An absent acknowledgement is not proof that nothing was dispensed.”

## Main method-call runtime

This is an original teaching protocol with explicit planning and recovery, distinct from the reviewed PDF demonstration.

1. `main()` loads product counts and coin counts and creates an idle `Machine`.
2. `select("A1")` records a product; `insertCoin()` moves to collecting and increases escrow credit.
3. `prepareVend()` checks stock, price, and whether exact change exists without mutating resources.
4. Under the machine's serialized event loop, reserve stock and change and persist a vend ID before hardware I/O.
5. `Dispenser.dispense(vendId, slot)` runs while input is disabled.
6. A definite success commits product removal, moves escrow to cash holdings, and dispenses reserved change.
7. Complete the vend record and return to idle only after the outcome is accounted for.

**Failure flow:** no exact change exists despite enough total money. Keep the session collecting and offer more suitable coins or cancellation.
For a definite no-product motor failure, release reservations and return escrow.
For a timeout with unknown physical outcome, retain the vend record, disable sales, and reconcile sensors/operator evidence before refunding or retrying.
If product succeeds but change delivery fails, record a change liability; do not roll back the already delivered product.

## Visual invariant: paid does not mean dispensed

```mermaid
flowchart TD
  Paid["Credit covers selected item"] --> Prepare["Validate stock and feasible change"]
  Prepare --> Dispense["Record operation and request physical dispense"]
  Dispense --> Known{"Outcome known?"}
  Known -->|Success| Complete["Finalize sale, inventory and change accounting"]
  Known -->|Definite failure| Recover["Apply explicit refund and stock-release policy"]
  Known -->|Unknown| Reconcile["Retain operation identity; reconcile before retry"]
```

This conceptual extension separates money held, inventory reserved and physical delivery. A hardware timeout cannot prove whether an item left the machine. Blindly retrying dispense or refunding without checking can produce both an item and a refund.

**Checkpoint:** snapshot the refund amount before clearing accepted-credit state. Track the same operation through recovery instead of treating a repeated button press as an unrelated sale.

## Original Java critical method

Excerpt inside `Machine`; fields are read on one event loop, prices are positive, and the planner is a pure bounded-coin search.
This method deliberately plans only; reservation, persistence, and hardware handling are separate steps.

```java
VendPlan prepareVend() {
    if (state != State.COLLECTING || selectedSlot == null) {
        throw new IllegalStateException("Select and fund first");
    }
    Product product = inventory.product(selectedSlot);
    if (inventory.available(selectedSlot) == 0) {
        throw new IllegalStateException("Sold out");
    }
    if (credit < product.price()) throw new IllegalStateException("More credit needed");
    long change = credit - product.price();
    CoinPlan coins = planner.exact(change)
        .orElseThrow(() -> new IllegalStateException("Exact change unavailable"));
    return new VendPlan(selectedSlot, product.price(), coins);
}
```

The plan must be reserved before any other event can consume its stock or coins; a read-only plan is not a resource lock.
Greedy largest-coin-first is not correct for arbitrary denominations and bounded counts; test a case requiring a different combination.

## Pattern decision and tradeoffs

- **Primary:** State-oriented event handling; use an enum transition table first, then State classes if behavior grows.
- **Optional:** Strategy for change planning and Adapter for hardware ports.
- **Avoid:** product subclasses for every slot and a payment strategy hierarchy for a cash-only requirement.
- Escrow simplifies cancellation but requires compatible hardware; merging coins immediately requires a refund-change algorithm.
- A pure planner is easy to test; a durable vend journal is needed for crash recovery around physical actions.
- Availability may be sacrificed after an uncertain motor result because a second dispense can create a second physical delivery.

## Ready-to-speak interview presentation

> “I first define legal inputs for idle, collecting, dispensing, and out-of-service states. Customer coins stay in escrow until success. Before vending I reserve both a product and an exact change combination. Every hardware action has a vend ID and durable outcome record. A timeout is uncertain, so I stop and reconcile instead of issuing another motor command. The critical method I would code first is the side-effect-free preflight planner.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw the state transitions and place cancellation only on legal states.
- [ ] Trace a product costing 65 with 100 credit and a 35 change plan.
- [ ] Explain escrow versus the machine's existing coin bank.

### Round 2 — implementation, 25 minutes
- [ ] Test sold-out, insufficient credit, unsupported coin, and no-exact-change cases.
- [ ] Verify preparation mutates neither stock nor coin counts.
- [ ] Inject definite failure, unknown dispense, and change-delivery failure outcomes.

### Round 3 — interview, 10 minutes
- [ ] Explain why greedy change may fail with bounded coins.
- [ ] State what evidence permits recovery after an unknown outcome.
- [ ] Explain why the example is an original model, not audited PDF behavior.

## Sources and reviewed scope

- [Supplied vending-machine PDF](https://drive.google.com/file/d/1FDEdh2xhvlZpftC_392pml9h2lcl_q3A/view?usp=drive_link): all 12 pages of extracted text and printed Java read on 2026-11-30. Diagram images were not visually verified.
- No vending-machine repository source was supplied or reviewed for this guide; no pinned implementation claim is made.
- All requirements, state transitions, diagram relationships, and Java logic here are original teaching choices. The Java excerpt was not executed and omits hardware-specific recovery implementation.

## Answered follow-ups

1. **Why State instead of Strategy?** State changes which events are legal as the purchase progresses. Strategy selects an interchangeable algorithm such as change planning; it does not itself represent lifecycle progression.
2. **Do we need concrete State classes immediately?** No. A small transition table is easier to verify. Extract classes when state-specific actions become substantial, keeping invalid-event behavior explicit.
3. **Where should state changes happen?** In named transition/event methods, not constructors with hidden physical side effects. This makes the final state and failure handling visible to the caller.
4. **Can cancellation always refund immediately?** Before dispensing, escrow can be returned. After an unknown hardware outcome, reconciliation must establish product/cash delivery before deciding compensation.
5. **What if product delivery succeeds and change fails?** Preserve the completed product delivery and record change owed. Refunding the full purchase or vending again would duplicate value.
6. **How do you prevent two sessions consuming the same coins?** Serialize machine events and reserve exact coin counts plus stock before I/O. A pure planner alone does not lock resources.
7. **What should refilling do?** Require maintenance authorization and a compatible service state. Refill must not mutate a slot or coin plan used by an active vend.
8. **What proves a good test suite?** Inject sold-out, exact-change failure, definite motor failure, unknown acknowledgement and partial delivery. Assert stock, escrow, liabilities and session state, not just printed output.

**Final practice:** draw a state transition before naming a pattern, explain the 65/100 purchase, reject one unfulfillable change request, and finish with the unknown-motor case.