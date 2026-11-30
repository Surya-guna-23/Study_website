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

For the detailed explanation, continue to [Complete worked interview lesson](#complete-worked-interview-lesson).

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

## Complete worked interview lesson

### 1. Explain why withdrawal is not one subtraction

A customer inserts a card, authenticates, requests an amount and receives cash. Behind that simple journey are two independent resources: money available in the account and physical notes available in the terminal. A positive account balance cannot make the terminal produce a denomination it does not have.

There is also a physical boundary. A database update can be rolled back before commit; banknotes already delivered cannot be returned by rolling back a Java object. The design must record enough evidence to distinguish no delivery, complete delivery, partial delivery and an unknown result.

**Opening script:** “I will model the customer session separately from the withdrawal operation. The session authorizes actions, while the withdrawal identity follows funds authorization, note reservation, dispensing and settlement.”

### 2. Ask the questions that change the protocol

| Question | Teaching assumption | Why it matters |
|---|---|---|
| How many active sessions? | One per terminal | Does not exclude maintenance or duplicate callbacks |
| What does the bank API provide? | Explicit authorization, capture and release adapter contracts | A real bank may use different operations; do not assume universal semantics |
| Which currency and denominations? | One currency and configured integer minor units | Values and counts must both be validated |
| What is a timeout? | No conclusive outcome | Do not issue another dispense based on silence |
| Can the session end before recovery? | Yes | Pending operations need durable storage outside Session |
| Are real hardware safety and certification implemented? | No | This is an interview model with simulated ports |

No ATM PDF is supplied in the catalog. The guide's source claims remain limited to the previously listed Java files. The durable recovery protocol here is an original design exercise, not a newly audited bank or terminal implementation.

### 3. Explain every owner

Session owns lifecycle and a tokenized account reference after authentication. It rejects withdrawal before authentication. It should not retain raw PINs or put them into debug logs.

CashInventory owns cassette counts and reserved-note quantities. Its snapshot supports planning, but a snapshot does not reserve anything. Refill and operator maintenance must respect the same terminal boundary as withdrawal.

BankPort owns translation to the bank protocol. It must report meaningful outcomes and correlate retries with the same withdrawal identity. Calling an API `authorize` does not prove the upstream bank implements a temporary hold.

Dispenser owns the hardware command contract and evidence about delivery. A separate durable withdrawal record, introduced when recovery is required, owns progress across all these boundaries. It must survive the customer taking their card and leaving.

### 4. Prove exact-note feasibility by hand

Consider one 500-unit note and three 200-unit notes, and a request for 600 units. Total cash is 1100, which exceeds the request. A greedy first choice of 500 leaves 100 that cannot be formed. The valid plan is three 200-unit notes.

Now reduce the 200-unit count to two. Total cash is still 900, but 600 is impossible with the available notes. Divisibility by 100 and enough total cash are both insufficient.

| Inventory | Request | Plan / result |
|---|---:|---|
| 500 x 1; 200 x 3 | 600 | 200 x 3 |
| 500 x 1; 200 x 2 | 600 | Reject; no exact plan |
| 500 x 1; 200 x 3 | 900 | 500 x 1 plus 200 x 2 |
| Any valid inventory | 0 or negative | Reject before planning |

This exercise explains why a denomination chain must not decrement counts while discovering whether the remainder is feasible. Compute an immutable plan first; reserve that complete plan under the inventory boundary.

### 5. Draw and narrate a successful withdrawal

Draw Session on the left, CashInventory and BankPort in the middle, and Dispenser on the right. Add withdrawal W1 above the arrows. Say: “One business operation has several external steps; I will not create a new identity for each retry.”

Trace a 600-unit withdrawal using the first inventory. Validate authentication and amount, plan three 200 notes, reserve those notes, then request authorization for W1. Persist enough journal state before commanding hardware so a restart can discover whether a command may already have been sent.

After definite full delivery, commit note consumption and capture funds according to the bank contract. Retain a pending settlement record if capture is unresolved. The customer session can finish, but the operation remains recoverable until its financial and physical facts agree.

### 6. Read `planWithdrawal` line by line

The state guard answers whether this operation is legal now. It does not prove account funds or note availability. Keeping these checks distinct produces better error handling and tests.

The amount guard rejects nonpositive amounts, values over the configured limit and unsupported increments. The configured unit must be positive so the remainder calculation is defined. Authorization limits and currency validation are also part of the trusted service contract.

`inventory.snapshot()` supplies immutable counts available for planning. `planner.exact` must respect upper bounds on each denomination and leave counts unchanged when no plan exists. It should return an explicit absent result rather than a partially successful list of notes.

The surrounding withdrawal flow reserves the returned plan before another event can consume it. The example states one terminal serialization boundary for planning and reservation. Moving the reservation to an unrelated later thread would invalidate that guarantee.

The method is intentionally not a complete withdrawal implementation. Its return value is a feasible proposal, not proof of bank authorization or physical cash delivery. Java remains illustrative and has not been executed.

### 7. Separate definitive failure from uncertainty

| Evidence | Permitted recovery | What not to infer |
|---|---|---|
| Bank definitively rejects authorization | Release note reservation; never dispense | Authentication was not necessarily invalid |
| Dispenser confirms no notes delivered | Release/reverse funds according to bank contract and release notes | A different earlier command may still need its own record |
| Dispenser confirms all notes delivered | Finalize consumption and settle the same withdrawal | A capture timeout does not undo cash delivery |
| Partial delivery evidence | Record actual denomination counts and reconcile amount | Do not assume full amount or zero |
| Command acknowledgement missing | Retain unknown state and reconcile | Silence is not proof that dispensing never happened |

An authorization timeout also needs reconciliation. Before dispensing, establish the bank outcome; meanwhile preserve or explicitly manage the reservation and the authorization-release obligation. Do not treat every network exception as a clean rejected withdrawal.

### 8. Answer the difficult follow-ups

**“Does a unique command ID guarantee one physical dispense?”** “Only if the device protocol persists and deduplicates that ID with a known retention contract. If the hardware cannot do that, the application must treat an uncertain send conservatively and recover from device evidence.”

**“What if power fails immediately after notes leave?”** “The durable operation identifies the command and reserved plan, but a journal alone is not proof of actual delivery. Recovery combines device counters/sensors and bank state. I do not automatically dispense again.”

**“Why use State?”** “Operations differ by session state: withdraw before authentication and insert another card while dispensing must be rejected. I start with a transition table, then use State classes only if the behavior warrants them.”

**“Why is the note planner not payment logic?”** “It solves a bounded resource-combination problem. Keeping it pure lets me test exact feasibility independently of credentials, bank availability and physical delivery.”

### 9. Rehearse with exact test expectations

Capture note counts, reservations, bank-call count and dispenser-call count before each test. Invalid session and amount tests should make no bank or hardware call. An impossible plan changes no counts. An authorization rejection never reaches the dispenser. A duplicate delivery event changes inventory at most once.

For partial delivery, use a fixture where a request for three 200 notes delivers only two. Record 400 units of evidence and a pending reconciliation state; do not settle the full 600 or issue another 600-unit command. The exact banking adjustment remains dependent on the bank's agreed protocol.

**Closing script:** “My design separates permission, account funds, note feasibility and physical delivery. I reserve a complete plan and keep one durable withdrawal identity. Definitive failure can release resources, while unknown or partial delivery needs evidence-based reconciliation. I would test the pure planner and state guards first, then inject failure before and after every external call.”

**Ready to move on:** solve the two 600-unit denomination fixtures and explain why ending a card session cannot delete an unresolved withdrawal record.