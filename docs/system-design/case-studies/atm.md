---
title: ATM
description: Model authenticated sessions, feasible cash plans, and recoverable withdrawal outcomes.
---

# ATM

Treat cash withdrawal as a session-controlled operation involving both a bank ledger and a physical dispenser.
**Model provenance:** the diagram and Java excerpt are original pedagogical models, not exact repository UML. Cash planning and recovery below extend beyond the two reviewed source files.

## BEGINNER START HERE

**Start with:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Explain account funds versus physical notes |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Define session, limits and bank contract |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Name the owner of each decision |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw four boxes without handlers first |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Narrate each new arrow |
| 6. Presentation | [Exactly how to present this](#exactly-how-to-present-this) | Explain one withdrawal end to end |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Separate rejection from unknown delivery |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain why planning is non-mutating |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | State versus denomination chain |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend recovery and privacy |

Stages 1–8 are **MUST LEARN FIRST**. Durable reconciliation, denomination optimization and advanced follow-ups are **LEARN AFTER THE BASICS**.

## Problem and source boundary

An ATM has two independent constraints: the bank must permit the withdrawal, and this terminal must have a feasible physical note combination. A database rollback cannot put cash back into a cassette after a customer receives it.

No ATM PDF was supplied. This expansion uses original explanations and the limited pinned Java review listed below. The inspected withdrawal flow deducts balances before invoking denomination processing; the unreviewed processors do not establish an exact-note or recovery guarantee. Our plan/reserve/authorize/dispense/settle protocol is an explicit improvement, not a description of fully audited source behavior.

**[SAY THIS]** “I will design a session-based withdrawal simulation, then identify the bank and hardware contracts a real terminal would need. I will not assume an HTTP timeout means no cash was delivered.”

## Objects and drawing order

The existing four-box diagram is the **[RECOMMENDED] FIRST DIAGRAM**. Denomination handlers are an optional implementation of planning, not the main architecture.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Session: state, account token, withdraw | “This owns legal customer operations and authentication context.” | No withdrawal before authentication; add bank |
| 2 | BankPort: authorize, capture, release | “The bank controls funds through an agreed protocol, not a locally editable account balance.” | Financial boundary visible; add notes |
| 3 | CashInventory: counts, plan, reserve | “Exact physical availability is independent of the account balance.” | Feasibility owner visible; add hardware |
| 4 | Dispenser: withdrawal ID, plan, outcome | “I need delivery evidence, including partial or unknown outcomes.” | Irreversible boundary visible; add journal |
| 5 | Operation ID across all calls | “Every retry continues one withdrawal and cannot become a fresh dispense by accident.” | Recovery identity visible; trace |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Card → authentication → cash | “One authenticated customer session chooses a withdrawal from one account and one currency.” | Bound scope; clarify |
| Clarify | Limits, denominations, bank adapter | “What authorization and reversal operations does the bank provide? My adapter contract will make those assumptions explicit.” | Avoid universal bank assumptions; model |
| Identify | Session, BankPort, Inventory, Dispenser | “Session coordinates; bank owns funds; inventory owns notes; dispenser reports physical delivery.” | Assign ownership; trace |
| Success | Plan → reserve → authorize → dispense → settle | “I establish feasibility and identify the operation before physical I/O. A successful dispense is settled once.” | Show order and commit points; failure |
| Reject | Insufficient funds before motor | “A bank rejection releases note reservations and never invokes the dispenser.” | Define safe compensation; uncertainty |
| Unknown | Missing acknowledgement → recovery | “If delivery is uncertain, I preserve the record and reconcile. Blindly refunding or dispensing again can duplicate value.” | Respect physical effects; code |
| Code | Underline state, limits and exact planner | “Divisibility is necessary, not sufficient: bounded note counts may still make an amount impossible.” | Explain method's limits; defend |
| Close | State table beside pure planner | “State controls legal operations. A denomination chain is optional and must not mutate irreversibly before proving feasibility.” | Pattern choice follows behavior; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  participant Session
  participant CashInventory
  participant BankPort
  participant Dispenser
  Session->>CashInventory: plan and reserve notes for W1
  Session->>BankPort: authorize(W1, amount)
  alt rejected
    Session->>CashInventory: release W1 reservation
  else authorized
    Session->>Session: persist W1 before physical command
    Session->>Dispenser: dispense(W1, plan)
    alt delivered
      Dispenser-->>Session: actual delivery evidence
      Session->>BankPort: capture W1
    else uncertain or partial
      Session->>Session: recovery pending, no fresh dispense
    end
  end
```

With one 500-unit note and three 200-unit notes, 600 is feasible as 200+200+200. A greedy choice of 500 gets stuck. With one 500 and only two 200s, the terminal has 900 in total but still cannot dispense 600. State exact counts when giving this example.

**[MUST UNDERSTAND]** amount validation does not reserve notes. **[SHOULD BE ABLE TO CODE]** state/limit guards and invocation of a pure bounded planner. **[OPTIONAL]** implement the full planner or bank recovery adapter after agreeing scope.

## Exact study order

1. **0–5 minutes:** narrate insert card → authenticate → choose withdrawal → collect cash/card.
2. **5–10 minutes:** define session state, amount rules, and cash feasibility.
3. **10–18 minutes:** draw session, bank port, note inventory, and dispenser.
4. **18–25 minutes:** trace authorization, reservation, dispense, and settlement.
5. **25–32 minutes:** implement a non-mutating note-plan check before any debit.
6. **32–40 minutes:** rehearse insufficient funds, impossible denominations, and unknown hardware outcomes.

## Requirements, assumptions, and invariants

- One active card session per terminal; authenticate before balance or withdrawal operations.
- Authentication uses a bank-facing service; never log or persist the raw PIN in application traces.
- States: `IDLE → CARD_INSERTED → AUTHENTICATED → DISPENSING → IDLE`, plus a recovery/fault state.
- Use one currency and integer minor units; requested amounts must be positive and within configured limits.
- Cash feasibility depends on exact denominations and counts, not just total ATM balance.
- Plan and reserve notes before issuing a physical dispense command.
- A withdrawal ID correlates authorization, hardware outcome, settlement, and any reversal.
- Duplicate callbacks cannot debit twice or decrement cassette counts twice.
- A timeout is an unknown outcome; automatic second dispensing is forbidden until the first is resolved.
- Bank authorization/capture semantics are an explicit adapter contract, not assumed universal bank behavior.

## Minimal class diagram

```mermaid
classDiagram
  class Session {
    -State state
    -String accountToken
    +authenticate(pin)
    +withdraw(amount) Withdrawal
    +end()
  }
  class BankPort {
    +authorize(id, account, amount) Hold
    +capture(id)
    +release(id)
  }
  class CashInventory {
    -Map noteCounts
    +plan(amount) Optional
    +reserve(id, plan)
  }
  class Dispenser {
    +dispense(id, plan) Outcome
  }
  Session --> BankPort
  Session --> CashInventory
  Session --> Dispenser
```

## Incremental DRAW / SAY

1. **DRAW:** session states beside the card. **SAY:** “A withdrawal is illegal before authentication.”
2. **DRAW:** bank balance and note inventory as separate boxes. **SAY:** “Both must permit the amount.”
3. **DRAW:** a note plan before the debit arrow. **SAY:** “Enough total cash does not imply exact dispense feasibility.”
4. **DRAW:** a withdrawal ID across every boundary. **SAY:** “Retries refer to the same operation.”
5. **DRAW:** UNKNOWN to recovery. **SAY:** “We reconcile evidence rather than treating silence as rejection.”

## Main method-call runtime

These are original teaching APIs, not a literal repository call listing.

1. `main()` constructs a session, mock bank adapter, note inventory, and dispenser.
2. `insertCard()` establishes a tokenized identity; `authenticate()` moves to authenticated on success.
3. `withdraw(amount)` calls `planWithdrawal()` and reserves its notes under a terminal-wide lock.
4. `BankPort.authorize(withdrawalId, account, amount)` reserves funds using a stable request ID.
5. A durable withdrawal record is written before `Dispenser.dispense()` is invoked.
6. On definite delivery, capture the authorized amount and commit actual note counts exactly once.
7. End the session and return the card; unfinished settlement remains a recoverable backend task.

**Failure flow:** bank authorization rejects insufficient funds; release reserved notes and do not call the dispenser.
If the dispenser definitively delivers nothing, release authorization and note reservations.
If delivery is unknown or partial, retain the journal and reconcile actual delivery; do not blindly refund the full amount or dispense again.
If capture fails after delivery, retry settlement with the same ID rather than undoing the physical cash delivery.

## Visual invariant: cash and account outcomes must reconcile

```mermaid
flowchart LR
  Auth["Authenticated session"] --> Plan["Validate funds and available denomination plan"]
  Plan --> Reserve["Reserve under one withdrawal identity"]
  Reserve --> Cash["Request physical cash dispense"]
  Cash --> Known["Known outcome: finalize or compensate by policy"]
  Cash --> Unknown["Unknown outcome: retain record and reconcile"]
```

Card presence is not authentication, account balance is not available cassette cash, and a successful software call is not necessarily confirmed physical delivery. These are separate contracts; the teaching model must not claim an atomic transaction across a bank and a cash dispenser.

**Checkpoint:** after a dispense timeout, do not automatically create a second withdrawal or assume zero cash was delivered. Keep one operation identity, record hardware evidence and define partial-dispense handling explicitly.

## Original Java critical method

Excerpt inside `Session`; `limitMinor` and `unitMinor` are positive configured values.
`planner.exact()` searches bounded note counts without modifying them; reservation occurs immediately afterward under the same terminal serialization boundary.

```java
CashPlan planWithdrawal(long amountMinor) {
    if (state != State.AUTHENTICATED) {
        throw new IllegalStateException("Authenticate first");
    }
    if (amountMinor <= 0 || amountMinor > limitMinor
            || amountMinor % unitMinor != 0) {
        throw new IllegalArgumentException("Unsupported amount");
    }
    return planner.exact(amountMinor, inventory.snapshot())
        .orElseThrow(() -> new IllegalStateException("Cannot dispense exactly"));
}
```

An amount divisible by the smallest denomination can still be impossible with current note counts.
For example, available notes of 500 and 200 cannot necessarily make 600: count limits matter, and greedy choices may require backtracking.

## Pattern decision and tradeoffs

- **Primary:** State for legal session operations; use a clear transition table before splitting into classes.
- **Optional:** Chain of Responsibility for denomination handling only if it can prove full feasibility before mutating counts.
- **Avoid:** decrementing money in each denomination handler and discovering an unfillable remainder afterward.
- A pure bounded-change planner is more robust than an irreversible greedy chain, at the cost of more computation.
- Hardware adapters make tests possible, but simulated success does not validate physical fault handling.
- Durable journals and bank reconciliation add complexity because software transactions cannot atomically roll back physical cash.

## Ready-to-speak interview presentation

> “The session controls which operations are legal, while cash inventory and bank funds are separate constraints. I validate a positive amount and compute an exact note plan before changing balances. A withdrawal ID follows authorization, dispense, and settlement. Definite rejection releases reservations; uncertain hardware delivery enters recovery. I would test the state machine and note planner first, then inject failures at every external boundary.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw authenticated and unauthenticated paths.
- [ ] Trace a feasible withdrawal with explicit note counts.
- [ ] Explain why total ATM balance is insufficient validation.

### Round 2 — implementation, 25 minutes
- [ ] Test negative, zero, over-limit, and impossible exact-change amounts.
- [ ] Verify failed planning changes neither account nor cassette state.
- [ ] Inject authorization rejection, duplicate callback, and partial-delivery outcomes.

### Round 3 — interview, 10 minutes
- [ ] Explain the limitations of a greedy denomination chain.
- [ ] Distinguish definitely no cash from uncertain delivery.
- [ ] Explain how a durable journal supports settlement after a restart.

## Sources and reviewed scope

- Reviewed [ATMRoom entry point](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/atm/ATMRoomComponents/ATMRoom.java) and [CashWithdrawalState](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/atm/ATMStates/CashWithdrawalState.java) locally at the pinned commit.
- Observed: the entry invokes state-based insert/authenticate/select/withdraw operations; withdrawal checks total balances, deducts them, and invokes a denomination processor chain.
- Individual denomination processors and authentication implementations were not reviewed here. Exact-note feasibility and transaction recovery are not verified source guarantees; Java was not executed.

## Answered follow-ups and test oracles

1. **Why not debit immediately after authentication?** Authentication proves an allowed identity, not funds or physical feasibility. Validate and reserve resources according to the bank's actual authorization contract first.
2. **What if capture fails after delivery?** Continue settlement for the same withdrawal ID. Cash has already left the terminal; a failed response cannot reverse that physical event.
3. **What if only some notes are delivered?** Record actual evidence, isolate the terminal if required, and reconcile the delivered amount. Never assume either zero or the full request without evidence.
4. **Can card ejection finish before reconciliation?** The customer session can end while a durable operation remains pending. Do not store unfinished settlement only in an ephemeral Session object.
5. **What should logs contain?** Operation IDs, redacted account references, state transitions and error categories. Never raw PINs, full card details or authentication secrets.
6. **Does one session prevent all races?** No. Refill, operator actions and duplicate hardware events still compete with inventory state. They must respect the same terminal coordination boundary.
7. **What does Chain of Responsibility buy?** It can express denomination handling, but a one-way greedy mutation chain is unsuitable when backtracking is needed. A pure plan avoids irreversible partial deductions.
8. **What should retries return?** The existing operation state after identity/payload validation. A repeated client request must not create another cash command.

| Injected condition | Required oracle |
|---|---|
| Unauthenticated request | No bank or dispenser call |
| Impossible note combination | No debit and unchanged note counts |
| Authorization rejection | Reservation released, dispenser never called |
| Duplicate delivery callback | At most one inventory commit and settlement |
| Timeout after command | Recovery record retained, no second dispense |

**Final rehearsal:** explain the two independent balances, draw four owners, show a denomination counterexample, then distinguish rejected authorization from unknown physical delivery.