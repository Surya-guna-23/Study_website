---
title: BookMyShow
description: Learn show-specific seats, expiring holds, atomic confirmation, and payment compensation.
---

# BookMyShow

The difficult part is not searching movies: it is preventing two customers from owning the same show-seat.
**Model provenance:** the diagram, timed-hold design, and Java excerpt are original pedagogical models, not exact repository UML.

## BEGINNER START HERE

**Read first:** [Problem and source interpretation](#problem-and-source-interpretation). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / exit checkpoint |
|---|---|---|
| 1. Problem | [Problem and source interpretation](#problem-and-source-interpretation) | Distinguish browsing from ownership |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Define expiry and all-or-nothing selection |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Show why a hold needs identity |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw the inventory/payment boundary |
| 5. Drawing | [Objects and drawing order](#objects-and-drawing-order) | Build boxes in ownership order |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Explain checkout without promising automatic distributed atomicity |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Explain late success after expiry |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Validate every seat before assignment |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Defend enum states and payment adapter |
| 10. Practice | [Answered follow-ups](#answered-follow-ups) | Handle retries, deadlines and contention |

Stages 1–8 are **MUST LEARN FIRST**. Distributed recovery and stages 9–10 are **LEARN AFTER THE BASICS**.

## Problem and source interpretation

Search can return stale availability; only an accepted hold establishes ownership. A physical chair exists once, but it can be sold for many show times. Therefore booking state belongs to `(showId, seatId)`, not the chair alone.

**PDF text review, 2026-11-30:** all 13 pages, including printed Java, read. UML images were not visually inspected. This supplements, but does not broaden, the separately cited GitLab file review.

| Source evidence | What to say about it |
|---|---|
| Pages 1–5: Seat, Screen, Theatre, Movie, Show, search services | These support discovery; draw them after the correctness-critical checkout |
| Pages 5–6: `Show` keeps per-show seat status and per-seat locks | Correct ownership key is show-specific |
| Pages 6, 9–10: sorted lock acquisition | Stable seat ordering avoids the described two-seat circular wait |
| Page 6: LOCKED status remains after Java locks are released | Logical ownership is different from holding a thread lock |
| Page 9: `new Payment(SUCCESS)` | Payment is simulated; a printed failure branch is not a tested provider protocol |
| Printed confirm/release loops | They do not implement token ownership, expiry checks or the same lock acquisition shown in `lockSeats` |

The printed maps are ordinary `HashMap`s; distinct seat locks alone do not establish safety for all shared-map accesses. A production design needs one consistent synchronization or transactional contract for **every** writer. Our per-show monitor is deliberately simpler, and expiry/refund recovery are extensions.

## Objects and drawing order

Use the **[RECOMMENDED] FIRST DIAGRAM** below. Draw the discovery hierarchy separately only when asked; it is not a competing booking model.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | ShowInventory: showId, seats | “Every sale belongs to this show, not the physical seat globally.” | Correct resource key; add temporary claim |
| 2 | Hold: token, owner, seats, expiry | “A token identifies which customer currently owns these seats.” | Stale requests can be recognized; add checkout |
| 3 | BookingService: checkout | “Checkout coordinates the hold, payment attempt and final booking.” | Workflow owner visible; add provider |
| 4 | PaymentPort: pay/refund | “A provider result must be reconciled with current inventory ownership.” | External side effect separated; add transitions |
| 5 | AVAILABLE → HELD → BOOKED, with expiry path | “Expiry can free a hold, but cannot undo a confirmed booking.” | State rules visible; trace late payment |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | City → movie → show → seats | “I support discovery and checkout, but will focus first on preventing double booking.” | Establish priorities; clarify |
| Clarify | Note hold duration and seat set | “Must all selected seats succeed together? I assume yes. I will use a temporary owner token and a clearly defined expiry.” | Scope atomicity; identify objects |
| Model | Inventory, Hold, BookingService | “The hold belongs to one customer and one show. Other customers cannot confirm or release it.” | State ownership; add payment |
| Trace | Payment arrow outside inventory lock | “I claim seats briefly, release the thread lock, then contact payment. The logical hold remains.” | Distinguish locks from holds; failure |
| Failure | Old token A, new token B | “If A pays after expiry and B owns the seats, A cannot confirm. I record compensation and refund rather than take B's seats.” | Preserve invariant across services; code |
| Code | Validate all IDs, then assign all | “I reject duplicates, unknown seats and partial availability before changing any slot.” | All-or-nothing local update; concurrency |
| Defend | Per-show lock versus ordered row locks | “The first version serializes one show. Finer locks improve throughput but every transition must follow the same order and ownership checks.” | Expose cost; close |
| Close | Durable booking and ticket delivery | “A confirmed booking is persisted before notifications. Retry keys and compensation are explicit protocols, not guarantees provided by an interface.” | Honest production scope; follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor BuyerA
  actor BuyerB
  participant Inventory
  participant Checkout
  participant Payment
  BuyerA->>Inventory: hold seats 4 and 5
  Inventory-->>BuyerA: token A expiring at 10:05
  BuyerA->>Checkout: pay for token A
  Checkout->>Payment: charge stable attempt key
  Note over Inventory: Time reaches expiry
  BuyerB->>Inventory: hold seats 4 and 5
  Inventory-->>BuyerB: token B
  Payment-->>Checkout: late success for A
  Checkout->>Inventory: confirm token A
  Inventory-->>Checkout: stale token
  Checkout->>Payment: refund with stable compensation key
```

At exactly expiry, define the hold as expired (`now >= expiresAt`). A browser countdown is not authoritative. Rechecking the server clock at confirmation prevents a slow client from extending its ownership by sending an old timestamp.

**[MUST UNDERSTAND]** payment success does not override seat ownership. **[SHOULD BE ABLE TO CODE]** atomic set validation/assignment. **[OPTIONAL]** outbox, provider reconciliation, fine-grained locks, but never claim they are implemented by the short excerpt.

## Exact study order

1. **0–5 minutes:** narrate city → movie → show → seats → payment → ticket.
2. **5–10 minutes:** distinguish a physical seat from its availability for one show.
3. **10–18 minutes:** draw inventory, hold, booking service, and payment port.
4. **18–25 minutes:** trace two buyers competing for the same seat.
5. **25–32 minutes:** implement all-or-nothing hold acquisition before payment.
6. **32–40 minutes:** rehearse expiration, late success, and retry handling.

## Requirements, assumptions, and invariants

Continue with [Complete worked interview lesson](#complete-worked-interview-lesson) for the full ownership, payment and recovery explanation.

- Search by city, movie, and date; select one show and one or more seat IDs.
- A physical seat may be booked for different non-overlapping shows; inventory is keyed by `(showId, seatId)`.
- Seat lifecycle: `AVAILABLE → HELD → BOOKED`, with expiration or cancellation returning a hold to availability.
- A hold has owner, token, and expiry time; only its owner/token may confirm or release it.
- Acquire all requested seats or none; reject empty, duplicate, or unknown seat IDs.
- Hold acquisition and confirmation serialize per show in the initial in-memory model.
- Payment success alone does not create a ticket: confirmation must still validate a live hold.
- A late successful payment for an expired hold requires compensation, not taking seats from another buyer.
- Use a trusted injected clock; notifications are secondary to the persisted booking result.

## Minimal class diagram

```mermaid
classDiagram
  class BookingService {
    -PaymentPort payments
    +checkout(holdToken) Booking
  }
  class ShowInventory {
    -String showId
    -Map seats
    +hold(owner, seatIds, now) Hold
    +confirm(token, now)
    +release(token)
  }
  class Hold {
    +String token
    +String owner
    +Instant expiresAt
  }
  class PaymentPort {
    +pay(key, amount) Result
    +refund(paymentId)
  }
  BookingService --> ShowInventory
  BookingService --> PaymentPort
  ShowInventory "1" *-- "*" Hold
```

## Incremental DRAW / SAY

1. **DRAW:** one physical seat and two show IDs. **SAY:** “Availability belongs to the show-seat pair.”
2. **DRAW:** AVAILABLE, HELD, BOOKED states. **SAY:** “A hold is temporary ownership, not a confirmed sale.”
3. **DRAW:** a token and expiry on the hold. **SAY:** “Stale requests cannot release a newer customer's hold.”
4. **DRAW:** payment outside the inventory lock. **SAY:** “External latency must not block all seat operations.”
5. **DRAW:** a refund arrow from late payment success. **SAY:** “We compensate rather than oversell.”

## Main method-call runtime

The original teaching driver uses an expiry-aware protocol beyond the reviewed sample.

1. `main()` seeds a show and calls `ShowInventory.hold("A", [4,5], now)`.
2. Inventory validates every seat, then assigns one owner token and expiry to the entire set.
3. `BookingService.checkout(token)` creates or loads a payment attempt keyed to that checkout.
4. `PaymentPort.pay()` runs outside the inventory lock; retries reuse the payment key.
5. On success, `ShowInventory.confirm(token, now)` revalidates ownership and expiry atomically.
6. Booking persistence records payment reference and seat ownership together with confirmation.
7. An outbox or retryable task sends the ticket after the booking commits.

**Failure flow:** A's hold expires while payment is pending; B acquires the seats.
A's late success cannot confirm because its token is stale. Mark compensation pending and request a refund using a stable key.
If payment times out, preserve the attempt as unknown and reconcile; a timeout is not proof of failure.

## Visual invariant: a hold token owns the seat

![A seat changes from owner token A to owner token B; a delayed release carrying A is rejected and B remains the owner.](/img/concepts/stale-owner-token.svg)

Here resource R means a particular **show-seat pair**, not just a seat number reused across shows. A expires, B acquires a new hold, then A's callback arrives. The callback must compare against B's current token before any confirmation or release. Knowing the seat ID and having a successful old payment is not ownership of the new hold.

```mermaid
stateDiagram-v2
  [*] --> Available
  Available --> Held: atomically acquire requested seats with token
  Held --> Available: matching hold expires or is canceled
  Held --> Confirmed: payment accepted while matching hold is valid
  Confirmed --> Confirmed: duplicate confirmation is replay
```

This is the proposed hold lifecycle, not a claim that the reviewed source implements expiration or tokens. A stale callback must match the current hold token before confirming or releasing a seat. Acquiring several seats is all-or-nothing; an unordered collection of independent successful checks is not a reservation.

**Checkpoint:** let hold A expire, grant hold B, then deliver A's payment callback. It must not consume or release B's seats; any late successful payment needs an explicit compensation/reconciliation policy.

## Original Java critical method

Excerpt inside one `ShowInventory`; every seat writer uses the same monitor and the seat map is never exposed.
`availableAt(now)` treats expired holds as available; `assign()` is a nonthrowing in-memory update after validation.

```java
synchronized Hold hold(String owner, List<Integer> ids, Instant now) {
    if (owner == null || owner.isBlank() || ids.isEmpty()
            || new HashSet<>(ids).size() != ids.size()) {
        throw new IllegalArgumentException("Invalid selection");
    }
    for (int id : ids) {
        SeatSlot slot = seats.get(id);
        if (slot == null || !slot.availableAt(now)) {
            throw new IllegalStateException("Seat unavailable");
        }
    }
    Hold h = Hold.create(owner, List.copyOf(ids), now.plusSeconds(300));
    for (int id : ids) seats.get(id).assign(h);
    return h;
}
```

This excerpt demonstrates atomic validation-before-assignment only; it is not a distributed booking transaction.
Persistent implementations need transactional show-seat updates and a booking record, not JVM locking alone.

## Pattern decision and tradeoffs

- **Primary:** explicit state transitions for show-seat ownership; an enum is enough initially.
- **Optional:** Adapter around payment providers and an outbox for reliable ticket delivery.
- **Avoid:** holding a database transaction open throughout payment or claiming a distributed transaction exists automatically.
- Per-show locking is easy to reason about but limits throughput for popular shows; row-level conditional updates improve concurrency.
- Lazy expiry avoids a mandatory timer for correctness; a cleanup task can reclaim storage and update displays.
- Longer holds improve checkout experience but reduce availability; expiry must be a product decision, not a hidden constant.

## Ready-to-speak interview presentation

> “I key inventory by show and seat, then acquire all requested seats under one expiring owner token. Payment happens outside that lock. Success confirms only a still-valid hold; if it arrives after expiry, I refund rather than steal seats. Retries reuse payment and booking keys. The first model serializes one show's inventory, and the production boundary becomes a transactional conditional update with durable booking records.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw physical seat versus show-seat and the three ownership states.
- [ ] Trace A and B requesting one identical seat.
- [ ] Explain why the hold token is needed in addition to an expiry.

### Round 2 — implementation, 25 minutes
- [ ] Test empty, duplicate, unknown, and partially unavailable selections.
- [ ] Test exact-expiry boundaries and stale release attempts with a fake clock.
- [ ] Test duplicate payment callbacks and late success compensation.

### Round 3 — interview, 10 minutes
- [ ] Explain why payment is outside the inventory lock.
- [ ] Compare per-show locks with row-level conditional updates.
- [ ] Distinguish a refund-pending booking outcome from an unpaid failure.

## Sources and reviewed scope

- Reviewed [BookMyShowApp](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/book_my_show/BookMyShowApp.java) and [BookingService](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/book_my_show/service/BookingService.java) locally at the pinned commit.
- Observed: the entry builds theatres/screens/shows; the service calls lock, confirm, or release on a show and constructs a simulated successful payment.
- The Show implementation was not reviewed here. Expiry, ownership tokens, durable confirmation, and reconciliation above are original extensions, not verified source guarantees; Java was not executed.
- [Supplied PDF](https://drive.google.com/file/d/1XbWo8m1hOOdKGww0UO1x3zIskdQjqf2i/view?usp=drive_link): all 13 pages of extracted text reviewed on 2026-11-30, including printed Show and BookingService code. This does not claim the GitLab Show file was independently re-reviewed or that PDF images were verified.

## Answered follow-ups

1. **Why a token as well as owner ID?** The same buyer can make several attempts. A stale attempt must not release a newer hold even if the owner is identical.
2. **What if one selected seat is unavailable?** Fail the whole acquisition before assigning any other seat. Partial success requires an explicitly different product contract.
3. **Why sorted locks?** Requests `[1,5]` and `[5,1]` must acquire in the same order to avoid circular wait. Ordering does not replace validation, expiry or synchronization of other writers.
4. **Can the expiry job be late?** Correctness should use live expiry checks in hold/confirm operations. A cleanup job improves visibility and storage but must not be the only enforcer.
5. **What does a payment timeout mean?** Unknown outcome. Reconcile the existing attempt before issuing a fresh charge; do not assume an HTTP timeout means no money moved.
6. **What if the refund fails?** Keep compensation pending and retry/reconcile its stable identity. Do not report refunded merely because a refund request was sent.
7. **How do two servers confirm safely?** Conditional transactional updates over the same show-seat rows, owner token, expiry and booking record. Separate JVM locks do not coordinate.
8. **What test reveals a stale release bug?** Let A expire, let B acquire, then send A's release. B's token and seat ownership must remain unchanged.

**Five-minute rehearsal:** distinguish seat from show-seat, draw temporary ownership, trace both on-time and late payment, then defend coarse locking before proposing finer granularity.

## Complete worked interview lesson

### 1. Explain what the customer actually buys

A cinema has a physical seat, but the customer buys the right to occupy it for a particular show. Seat 4 can be sold for an afternoon show and again for an evening show. The inventory key is therefore `(showId, seatId)`, not seat ID alone.

Searching for a show and displaying a seat map do not reserve anything. The customer selects seats, obtains a temporary hold, pays, and receives a confirmed booking. A hold prevents another customer from buying during checkout, but it expires so abandoned checkouts do not block inventory forever.

**Opening script:** “I will separate seat discovery, temporary ownership, payment and confirmed booking. The difficult case is payment succeeding after ownership has expired, so I will make the token and expiry part of the model from the start.”

### 2. Clarify the rules that determine correctness

| Question | Lesson contract | Design consequence |
|---|---|---|
| Can a group get only some requested seats? | No, all or none | Validate the complete set before assigning any seat |
| How long does a hold live? | Five minutes in the example | Store an expiry from a trusted clock |
| Is expiry inclusive? | Valid while `now < expiresAt` | At exact expiry, confirmation fails |
| Does payment success always mean booking success? | No | Revalidate ownership at confirmation |
| Can cleanup run late? | Yes | Live checks, not the timer alone, enforce expiry |
| What happens to late successful payment? | Durable compensation workflow | Never take a newer buyer's seats |

The hold duration is a chosen teaching policy. It is not an intrinsic property of a cinema or a guarantee verified from the source. The PDF provides catalogue and booking concepts; the owner-token, expiry and recovery protocol here deliberately goes further.

### 3. Give each object one clear job

Theatre, Screen, Movie and Show describe discovery. They help answer “which show is playing?” ShowInventory answers “who owns these show-seat slots now?” BookingService orchestrates checkout. PaymentPort translates payment-provider interaction. A Hold carries an attempt token, owner, seat set and expiry.

The owner ID and hold token are not interchangeable. The same person can make attempt H1, let it expire, then create H2. A delayed H1 cancellation must not release H2 merely because both belong to that person.

Do not expose mutable SeatSlot objects to catalogue or UI code. A public `setAvailable(true)` would bypass token checks, confirmed-booking rules and concurrency protection. The inventory owner must be the only writer.

### 4. Draw the whiteboard in layers

Draw Show with two SeatSlot boxes. Label both with show ID S1. Draw a second Show S2 referencing the same seat numbers but different ownership state. Say: “Physical layout can be shared; booking state cannot.”

Add AVAILABLE, HELD and BOOKED beside S1. Put token H1 and expiry 10:05 inside HELD. Add BookingService and PaymentPort outside the inventory boundary. Say: “The lock protects a short state transition, not five minutes of customer interaction or provider latency.”

Finish with a compensation arrow for a late successful charge. Say: “A successful charge is evidence about money, not permission to overwrite current seat ownership.” This is the moment the diagram becomes an explanation of failure behavior rather than a list of components.

### 5. Walk through a successful checkout

| Time | Operation | Seat 4 / seat 5 |
|---|---|---|
| 10:00:00 | A requests both seats | Both AVAILABLE |
| 10:00:00 | Validate all and assign H1 | Both HELD by H1 until 10:05 |
| 10:00:02 | Start payment P1 outside inventory boundary | Still HELD by H1 |
| 10:00:04 | Provider confirms P1 | Money result known; seats not yet BOOKED |
| 10:00:04 | Confirm H1 against trusted current time | Both BOOKED under one booking |
| Later | Ticket email retries | Booking remains committed |

If seat 5 was already held, the first operation must leave seat 4 AVAILABLE. The caller requested a pair, so a partial update violates the product contract even if each individual SeatSlot update is thread-safe.

### 6. Trace the hidden late-payment case

H1 expires at 10:05 while P1 is unresolved. At 10:05:01, B acquires H2 for the seats. At 10:05:02, A's P1 reports success. Confirmation checks both token and expiry and rejects H1. H2 remains intact.

Record the late charge as requiring compensation. Request a refund with a stable refund identity and retain pending/unknown state until the provider confirms its result. “Refund requested” and “money refunded” are not the same state. A retry must not create repeated independent refunds.

Even if nobody else has acquired the seats yet, an expired H1 is invalid under this contract. If the product wants to recover that purchase, explicitly acquire a fresh hold and define how it links to the already paid attempt. Do not silently extend expiry only on the happy path.

### 7. Explain the acquisition code line by line

The service validates a non-null request, authenticated owner, non-null seat list and IDs before entering the narrow excerpt. The method then rejects blank ownership, an empty selection or duplicate IDs. Duplicate IDs are not harmless: counting a seat twice can corrupt group-size or pricing calculations.

The first loop checks every slot while the owning monitor is held. `availableAt(now)` means not booked and either unheld or held only by an expired token. Its precise expiry comparison must match confirmation.

Only after the full set passes does `Hold.create` prepare the immutable selection and token. `List.copyOf` prevents the caller from changing the requested seat set after acceptance. The second loop assigns the same hold to every slot; assignments are assumed nonthrowing in-memory updates under this lock.

The excerpt receives `now` to make tests deterministic. A production caller must obtain it from a trusted injected Clock inside the protected operation, not from a customer's request or an arbitrarily old timestamp captured before waiting for the lock.

For confirmation, read time again under the authoritative boundary. Verify every slot still belongs to the matching live token, then persist both ownership and booking identity atomically. A lock on one JVM does not provide this guarantee across application replicas.

### 8. State the lock and persistence contract

A single lock per show is a understandable first implementation. It serializes short seat operations, while different shows proceed independently. Finer-grained seat locks can improve contention, but all multi-seat requests must acquire locks in a stable order to avoid deadlock.

Sorted locks alone do not provide all-or-none semantics. The code still must validate every selected seat before changing any, check tokens on release, and keep booking persistence consistent. A database implementation can use conditional row updates and a transaction over the requested seat set and booking record.

Keep payment outside that transaction. Persist a payment attempt before calling the provider, then reconcile using the same attempt identity after a crash or timeout. An outbox makes ticket delivery retryable; it does not make the payment provider part of the database transaction.

### 9. Practice tests and interview answers

| Test | Exact oracle |
|---|---|
| Request seats 4 and 5 when 5 is unavailable | Neither seat changes ownership |
| Confirm one instant before expiry | May succeed if the token still owns all seats |
| Confirm exactly at expiry | Reject under the stated strict boundary |
| Release H1 after H2 acquired the seat | H2 remains unchanged |
| Replay confirmed checkout | Return its existing booking; no second charge or ticket identity |
| Ticket delivery fails | Booking persists; retry the delivery event |
| Two servers claim one seat | The shared transactional authority accepts at most one |

**“Why not keep seats locked during payment?”** “That would hold scarce synchronization resources across external latency and still would not make the charge atomic with my data. I persist a temporary claim and later validate it.”

**“Why State?”** “The important part is guarded transitions. An enum plus a small set of methods is sufficient initially. Separate State classes are useful only when operations across states become complex.”

**Closing script:** “I distinguish catalogue, hold, charge and confirmed booking. Temporary ownership is identified by an attempt token and a strict expiry. Acquisition is all-or-none, payment runs outside the inventory boundary, and confirmation rechecks current ownership. Late success is compensated rather than stealing seats. I would prove these behaviors with fake-clock and stale-callback tests before optimizing locks.”

**Ready to move on:** draw the H1/H2 race, explain why expiry cleanup is not the authority, and state the difference between compensation pending and completed refund. Java is illustrative, not executed here.