---
title: Payment Gateway
description: Model idempotent payment attempts, provider boundaries, unknown outcomes, and reconciliation.
---

# Payment Gateway

The central question is what to do when a payment request may have succeeded but its response never arrived.
**Model provenance:** the diagram, protocol, and Java excerpt are original pedagogical models, not exact repository UML. The reviewed processor is a stub, not a working financial integration.

## BEGINNER START HERE

**Read first:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Explain why timeout is not failure |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Declare provider and idempotency contracts |
| 3. Objects | [Objects and drawing order](#objects-and-drawing-order) | Separate attempt persistence from provider I/O |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw repository and external provider boundaries |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Trace the two distinct retry keys |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Present an ambiguous charge safely |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace crash-after-submission recovery |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain create-or-replay without pretending it charges |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Adapter versus pre-submission selection Strategy |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend transitions, refunds and provider limits |

Stages 1–8 are **MUST LEARN FIRST**. Authorization/capture products, disputes, settlement accounting and advanced reconciliation are **LEARN AFTER THE BASICS**.

## Problem and source boundary

The system must answer “what happened to this payment?” after a network timeout or restart. It cannot infer that answer solely from whether the client received a success response. A durable local attempt and an external provider operation are related, but are not one atomic database transaction.

No payment PDF was supplied. The pinned source review below observed a stub processor and hard-coded success. The supplied Zoho note remains unreviewed. This original guide adds a proposed retry/recovery protocol under an explicit provider contract; it is not evidence of implemented financial integration or certification.

**[SAY THIS]** “I model one payment attempt durably and reconcile ambiguous outcomes. I will state what the provider guarantees rather than promise unconditional exactly-once charging.”

## Objects and drawing order

The existing four-box diagram is the **[RECOMMENDED] FIRST DIAGRAM**. Add separate authorization, capture and refund models only after defining those products.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Attempt: ID, fingerprint, providerKey, status | “This is the durable identity and known outcome of one operation.” | Retry target visible; add storage |
| 2 | PaymentRepository: insertOrLoad, transition | “Uniqueness and version checks live where competing writes meet.” | Atomic local boundary; add provider |
| 3 | ProviderPort: submit, lookup | “The provider has its own deduplication and status contract.” | External guarantee explicit; add coordinator |
| 4 | Gateway: pay, reconcile | “This validates input and orchestrates durable work without keeping a transaction open across the network.” | Workflow visible; add worker |
| 5 | Worker claim and stable provider key | “Worker retries continue the same provider operation after a crash.” | Crash recovery visible; trace |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Merchant → gateway → provider | “I support a tokenized payment request and a queryable durable outcome.” | Scope; clarify provider behavior |
| Clarify | Client key scoped by merchant | “The provider must support stable-key submission and status lookup for the automatic recovery shown here.” | State assumptions; model |
| Identify | Attempt, Repository, Gateway, ProviderPort | “The repository decides whether this request already exists; the adapter normalizes external semantics.” | Separate local/external responsibilities; success |
| Trace | insert/load → worker claim → submit → transition | “I persist the attempt before sending it and never hold a database transaction across provider latency.” | Recoverable ordering; failure |
| Unknown | Response lost after charge | “The provider may have charged. I retain UNKNOWN and look up the same operation; I do not create a new provider attempt.” | Prevent duplicate charge; code |
| Code | Fingerprint comparison | “A reused key is a replay only for identical canonical content. A changed amount or instrument is a conflict.” | Correct identity semantics; callbacks |
| Reconcile | Webhook and lookup into one transition function | “Every outcome path checks allowed state transitions and versions. A stale callback cannot regress success.” | Convergent state; close |
| Close | Refund as separate operation | “Refunds have their own identity and status. Adapter handles provider differences; selection happens before an ambiguous charge, not after it.” | Honest boundaries; follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Merchant
  participant Gateway
  participant Repository
  participant Provider
  Merchant->>Gateway: pay with merchant key K
  Gateway->>Repository: insertOrLoad(K, fingerprint)
  Repository-->>Gateway: attempt A with provider key P
  Gateway->>Provider: submit(P, request)
  Note over Gateway,Provider: Provider charges but response is lost
  Gateway->>Repository: mark unknown or retain recoverable pending
  Merchant->>Gateway: retry K with identical payload
  Gateway->>Repository: load A
  Gateway->>Provider: lookup(P)
  Provider-->>Gateway: succeeded
  Gateway->>Repository: versioned success transition for A
  Gateway-->>Merchant: same attempt A succeeded
```

Consider three crash points: before submit, after submit but before response, and after response but before saving success. The first needs recoverable pending work. The latter two need provider reconciliation or contractually safe same-key resubmission. No client-side UUID alone distinguishes these outcomes.

**[MUST UNDERSTAND]** a unique local row is not an external charge guarantee. **[SHOULD BE ABLE TO CODE]** atomic create/load and fingerprint conflict checks. **[OPTIONAL]** worker leases/outbox implementation after explaining their contracts.

## Exact study order

1. **0–5 minutes:** distinguish payment intent, provider attempt, success, failure, and unknown outcome.
2. **5–10 minutes:** define request identity, money representation, and tokenized instrument ownership.
3. **10–18 minutes:** draw gateway, payment attempt, provider adapter, and repository.
4. **18–25 minutes:** trace a successful request followed by a response timeout and retry.
5. **25–32 minutes:** implement atomic create-or-replay before the provider call.
6. **32–40 minutes:** rehearse webhook ordering, reconciliation, and refunds.

## Requirements, assumptions, and invariants

Continue with [Complete worked interview lesson](#complete-worked-interview-lesson) for a detailed payment identity, crash and reconciliation walkthrough.

- Support one payment operation for a merchant, amount, currency, and tokenized payment instrument.
- The example assumes a provider with idempotent submission and status lookup by a stable provider key.
- Use integer minor-unit amounts and validate a positive amount and supported currency.
- Never store or log raw card security codes; token ownership and authorization must be checked before processing.
- Scope client idempotency keys by merchant; one key maps to exactly one immutable request fingerprint.
- Same key and payload returns the same attempt; different payload with that key is a conflict.
- States include `PENDING`, `SUCCEEDED`, `FAILED`, and `UNKNOWN`; only a definitive provider rejection establishes failure.
- Provider calls happen outside a database transaction; local persistence does not make the external charge atomic.
- Duplicate or stale callbacks cannot regress a succeeded payment to pending or initiate a second charge.
- Refunds are separate idempotent operations referencing a successful payment; they do not erase it.

## Minimal class diagram

```mermaid
classDiagram
  class Gateway {
    -PaymentRepository repository
    -ProviderPort provider
    +pay(request) Attempt
    +reconcile(attemptId)
  }
  class Attempt {
    +String id
    +String requestFingerprint
    +String providerKey
    +Status status
    +applyOutcome(outcome)
  }
  class ProviderPort {
    +submit(key, request) Outcome
    +lookup(key) Outcome
  }
  class PaymentRepository {
    +insertOrLoad(key, fingerprint) Attempt
    +transition(id, expectedVersion, outcome)
  }
  Gateway --> ProviderPort
  Gateway --> PaymentRepository
  PaymentRepository "1" *-- "*" Attempt
```

## Incremental DRAW / SAY

1. **DRAW:** merchant key → one attempt. **SAY:** “The idempotency key names a business operation, not a network request.”
2. **DRAW:** a unique constraint on merchant/key. **SAY:** “Concurrent retries must converge before calling the provider.”
3. **DRAW:** a provider adapter outside the transaction box. **SAY:** “No database lock spans slow network I/O.”
4. **DRAW:** timeout → UNKNOWN. **SAY:** “Unknown is an information state, not permission to charge again.”
5. **DRAW:** webhook and lookup converging on one transition function. **SAY:** “Every outcome path follows the same monotonic state rules.”

## Main method-call runtime

This original teaching protocol adds durable request identity and recovery beyond the reviewed sample.

1. `main()` constructs `Gateway` with a fake provider and persistent repository contract.
2. `pay(request)` validates merchant/instrument ownership, amount, currency, and a canonical request fingerprint.
3. `insertOrLoad()` atomically creates a pending attempt with a stable provider key or returns an existing attempt.
4. A worker claims the pending attempt and calls `ProviderPort.submit(providerKey, request)` outside the database transaction.
5. A definitive response is applied through a version-checked state transition and an outbox event is recorded.
6. The merchant reads the current attempt; retried client calls reuse it rather than creating another payment.
7. Authenticated webhooks and scheduled lookup reconcile attempts left pending or unknown after crashes/timeouts.

**Failure flow:** the provider charges successfully but the response is lost.
Mark the attempt unknown and call `lookup(providerKey)` or safely resubmit using the same provider key if its contract permits.
Never fail over to another provider while the first outcome is unknown: provider-local deduplication does not cross provider boundaries.
If the provider lacks idempotency/status guarantees, explicitly limit automated retries and escalate unresolved attempts for reconciliation.

## Visual invariant: unknown is not failed

![Simultaneous gateway and provider snapshots: local attempt A1 is UNKNOWN while provider operation P1 is SUCCEEDED; both refer to the same charge.](/img/concepts/payment-knowledge-gap.svg)

Read the panels as two views of **the same operation at the same instant**. The provider may know it charged successfully while the gateway lacks that evidence. Retrying a lookup for P1 reduces the knowledge gap; inventing P2 changes the business operation. Automatic recovery is valid only under the provider's actual key-retention and lookup guarantees.

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> SUCCEEDED: definitive provider success
  PENDING --> FAILED: definitive provider rejection
  PENDING --> UNKNOWN: response lost or outcome ambiguous
  UNKNOWN --> SUCCEEDED: reconcile same provider operation
  UNKNOWN --> FAILED: authoritative final failure
  SUCCEEDED --> SUCCEEDED: duplicate success replay
```

These states record knowledge about one operation. A timeout changes what the gateway knows, not necessarily what the provider did. Stable merchant and provider keys bind retries to that same operation; changing providers during ambiguity can create a second charge.

**Checkpoint:** an old pending callback cannot regress success. Refunds are new operations referring to the successful payment, not a transition that erases the payment's history.

## Original Java critical method

Excerpt inside `Gateway`; the repository contract atomically inserts or loads under a unique `(merchantId, key)` constraint.
The fingerprint covers canonical amount, currency, instrument token, merchant, and operation type; authentication is performed before this method.

```java
Attempt createOrReplay(PaymentRequest request) {
    if (request.amountMinor() <= 0 || request.key().isBlank()) {
        throw new IllegalArgumentException("Invalid payment request");
    }
    validateCurrencyAndInstrument(request);
    String fingerprint = canonicalFingerprint(request);
    Attempt attempt = repository.insertOrLoad(
        request.merchantId(), request.key(), fingerprint, request);
    if (!attempt.requestFingerprint().equals(fingerprint)) {
        throw new IllegalArgumentException("Idempotency key reused with different payload");
    }
    return attempt; // Provider submission is a separate recoverable worker step.
}
```

Workers need a claim/lease protocol; if a worker crashes after submission, the stable provider key makes recovery safe under the assumed contract.
A unique local row alone prevents duplicate rows, not duplicate external charges. Do not market this as unconditional exactly-once payment processing.

## Pattern decision and tradeoffs

- **Primary:** Adapter to normalize provider request/response semantics behind `ProviderPort`.
- **Optional:** Strategy for choosing a provider before an attempt starts, plus an outbox for reliable merchant notifications.
- **Avoid:** automatic failover after ambiguous submission, blind retry loops, or hard-coded success responses presented as real processing.
- Synchronous responses are convenient but incomplete; asynchronous outcomes are unavoidable when networks or providers delay.
- Keeping an attempt journal improves support and auditability but requires retention, access control, and sensitive-data minimization.
- A two-step authorize/capture product needs additional states and separate idempotency identities; do not silently reuse the one-step model.

## Ready-to-speak interview presentation

> “I model a payment as a durable attempt keyed by merchant and client idempotency key. A canonical fingerprint rejects conflicting reuse. The provider call happens outside the transaction with its own stable deduplication key. Timeouts become unknown, and webhooks or lookup reconcile the attempt through one versioned transition function. Adapter handles provider differences; provider selection happens before submission, not as blind failover after an ambiguous charge.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw pending, succeeded, failed, and unknown states.
- [ ] Trace a successful charge whose response is lost.
- [ ] Explain client key versus provider key and their scopes.

### Round 2 — implementation, 25 minutes
- [ ] Test simultaneous identical requests and conflicting key reuse.
- [ ] Inject crashes before submission, after submission, and before local outcome persistence.
- [ ] Test duplicate/stale webhooks and reconciliation without a second charge.

### Round 3 — interview, 10 minutes
- [ ] Explain why database uniqueness alone is insufficient.
- [ ] Discuss a provider lacking idempotency and lookup support.
- [ ] Add a refund as a new operation rather than overwriting payment history.

## Sources and reviewed scope

- Reviewed [TransactionService](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/paymentgateway/transaction/TransactionService.java) and [Processor](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/paymentgateway/transaction/Processor.java) locally at the pinned commit.
- Observed: TransactionService loads instruments, calls Processor, hard-codes SUCCESS, and appends sender/receiver history; Processor contains comments rather than implemented payment logic.
- Instrument implementations were not reviewed here. Idempotency, durable state, security integration, and reconciliation above are original guidance, not verified source guarantees; Java was not executed.
- [Supplied Zoho payment notes](https://notebook.zohopublic.in/public/notes/bietv6993f5a023ec4e9f89436149ac3ed2f7) are preserved but were not reviewed.

## Answered follow-ups and test oracles

1. **Why scope keys by merchant?** Different merchants can choose the same client key independently. The uniqueness boundary is the merchant plus key, with authorization checked before data is returned.
2. **What belongs in the fingerprint?** Canonical amount, currency, operation type, merchant and tokenized instrument identity, plus other immutable business fields. JSON key order or display formatting must not accidentally redefine identity.
3. **Can two workers call the provider?** A claim/lease reduces duplication, but lease expiry and pauses still allow overlap. The stable provider key and provider contract are essential protection, not just the worker lock.
4. **Why not fail over after a timeout?** Another provider has no knowledge of the first one's key. The first may already have charged, so cross-provider failover can create a second payment.
5. **How should webhooks be trusted?** Verify provider authenticity, replay protection and attempt identity, then apply an allowed transition. An arbitrary HTTP payload is not authoritative payment evidence.
6. **Can FAILED later become SUCCEEDED?** Define provider-specific semantics. If FAILED means definitive terminal rejection, a conflicting success needs investigation; use UNKNOWN/PENDING when the outcome is not final instead of silently relabeling uncertainty.
7. **What if a provider has a short idempotency retention window?** Do not safely resubmit outside that window by assumption. Prefer lookup/reconciliation and stop automatic retry when the guarantee expires.
8. **How do partial refunds work?** Separate refund IDs and amounts, with a transactional remaining-refundable constraint. Retain the original successful charge and each refund outcome.

**Test oracles:** simultaneous identical merchant/key requests converge to one attempt; changed payload conflicts; lost response never creates a new provider key; stale callbacks do not regress success; an unverified webhook cannot transition state; unresolved first-provider outcomes block blind failover.

**Final rehearsal:** trace the lost response first, then draw the components that make its recovery possible. This is stronger than starting with a list of payment-method subclasses.

## Complete worked interview lesson

### 1. Start with the lost-response story

A merchant requests a charge of 1000 minor units. The provider processes it successfully, but the network response is lost. From the gateway's perspective the outcome is unknown; from the provider's perspective the charge succeeded. These are not contradictory facts. They describe different knowledge about one operation.

If the gateway interprets the timeout as definitive failure and creates another payment, the customer may be charged twice. The core design therefore needs stable operation identity and a recovery protocol, not merely a method that calls a processor and returns SUCCESS.

**Opening script:** “I will persist one attempt per merchant idempotency key, submit it using a stable provider key, and reconcile uncertain outcomes. My guarantees depend on the provider's actual idempotency and lookup contract.”

### 2. Ask what the provider actually guarantees

| Question | Assumption for this lesson | Consequence if absent |
|---|---|---|
| Does submission deduplicate a stable key? | Yes, for a documented retention window | Automatic resubmission cannot be assumed safe |
| Can status be looked up by that key? | Yes | Unresolved operations may need provider/manual reconciliation |
| Is a timeout a final rejection? | No | Use UNKNOWN or pending evidence |
| Is this charge or authorize/capture? | One-step payment initially | Two-step products need additional operation identities and states |
| Can providers be switched after uncertain submission? | No blind failover | First establish the original outcome |
| Are refunds edits to payments? | No, separate operations | Preserve successful charge history and refund records |

The supplied Zoho note remains linked but unreviewed, and the prior Java review covers only the named service and processor files. This long-form protocol is original guidance. It does not upgrade those sources into a verified real payment integration.

### 3. Give every identity a distinct purpose

The merchant ID scopes the customer of the gateway. The client idempotency key names one merchant operation. Attempt ID is the gateway's durable record. Provider key names the external operation for that attempt. Callback event ID identifies a particular notification, not a new charge.

Store the immutable payment fingerprint with the attempt. It includes canonical amount, currency, operation type, merchant and tokenized instrument identity, plus any other fields whose change means a different payment. Request timestamps or JSON property order should not accidentally make equivalent payloads different.

Authentication must happen before returning an existing attempt. Knowing another merchant's key is not authorization to read its payment. Never persist raw card security codes or authentication secrets in attempt logs.

### 4. Draw the model around recovery

Draw Gateway connected to PaymentRepository and ProviderPort. Inside the repository, draw a unique `(merchantId, clientKey)` constraint and an Attempt with fingerprint, provider key, status and version.

Draw the provider call outside the database transaction rectangle. Say: “I commit identity before external submission, but I do not hold a database lock while waiting for the network.” Add a recoverable worker arrow and a lookup/webhook arrow returning to the same transition function.

Only then add provider-selection Strategy, if multiple providers are required. Selection happens before submission for this attempt. Adapter normalizes a chosen provider's protocol without pretending all providers have identical finality or retry semantics.

### 5. Trace the happy path with two simultaneous callers

Two requests arrive for merchant M1, key K1 and the same 1000-unit payload. `insertOrLoad` uses the database uniqueness rule so both receive Attempt A1 rather than creating A1 and A2. The fingerprint check confirms their content agrees.

A worker claims A1, uses its already stored provider key P1, and calls submit. The provider returns definitive success. A version-checked transition stores SUCCEEDED and a merchant-notification event. The merchant reads the attempt or receives the notification.

Now retry K1 with amount 1100. It is a conflict even if A1 is complete. The key names one immutable operation, not a mutable slot where the latest amount wins.

### 6. Read the Java boundary precisely

The service validates the request object and required fields before the excerpt; `createOrReplay` then rejects nonpositive amounts and blank keys and validates currency/instrument ownership. Validation should not be deferred until after a provider call.

`canonicalFingerprint` binds business meaning. `insertOrLoad` must be atomic under a shared uniqueness constraint, not implemented as an unprotected select-then-insert sequence. Two callers racing on a missing row must converge even across application instances.

Compare the returned fingerprint before returning the record. This handles the loser of an insert race correctly: it may have loaded a row created by a conflicting payload and must reject it.

The method intentionally makes no provider call. It creates recoverable local intent. Worker claiming, provider submission, transition validation and notification delivery are separate contracts. The Java excerpt was not compiled or executed and is not a complete gateway.

### 7. Walk through the crash windows

| Failure point | Durable evidence | Recovery |
|---|---|---|
| Before local attempt commits | No accepted attempt | Same client request may create it normally |
| After attempt commit, before provider submission | A1 and stable P1 exist | Worker can claim pending work |
| After provider submission, before response | Provider may have charged P1 | Lookup/reconcile P1; do not invent P2 |
| After success response, before local outcome commit | Provider knows success; local status may lag | Reconcile the same operation and apply transition |
| After local success, before merchant notification | Successful attempt and event intent exist | Retry notification without another charge |

A worker lease reduces concurrent execution but is not a proof of single external submission. A paused worker may resume after its lease expires while a replacement worker is active. Provider-side key semantics remain necessary under the stated model.

If the provider's retention window expires, do not keep resubmitting forever with a claim of safety. Stop automated submission and use the available reconciliation process. Key retention is part of the contract, not an implementation footnote.

### 8. Merge outcomes through one rule set

Submission responses, webhooks and scheduled lookups can race. They should all apply an authenticated, version-aware outcome transition to the same attempt. A late PENDING event must not regress SUCCEEDED.

Callback deduplication and payment idempotency solve different problems. Deduplicating a webhook prevents repeated processing of that notification. It does not prevent a second charge if the gateway submits a different provider key.

FAILED in this guide means a definitive terminal rejection. If the provider uses a status called failed for an intermediate condition, the adapter must map it appropriately rather than forcing it into this terminal meaning. Conflicting terminal evidence needs investigation; silently overwriting whichever value arrived last is not a reconciliation policy.

### 9. Explain refunds with the same discipline

A successful 1000-unit payment can have a separate 300-unit refund, leaving at most 700 refundable, subject to other pending refund reservations and provider rules. Two concurrent 700-unit refund requests cannot both be accepted merely because both read the old 1000 total.

Give every refund its own identity and amount, reserve the refundable balance atomically, and reconcile ambiguous provider outcomes. Pending refunds count against what can safely be newly requested until their outcome is resolved. Retain the original successful charge; refund history explains what happened afterward.

Authorize/capture is another extension, not a different name for this flow. Authorization, capture, void and refund have distinct business meanings and may need different keys and finality rules.

### 10. Test and close without overclaiming

Test simultaneous matching requests, conflicting key reuse, a worker crash before submit, a crash after submit, duplicate callbacks, a stale pending callback after success and an unauthenticated callback. Assert provider-key identity and call outcomes, not only the number of local rows.

For the key example, a fake provider records P1 as charged but throws a timeout to the gateway. Recovery must query or safely replay P1 under the test contract; it must never create P2 or switch to another provider automatically.

**“Do you guarantee exactly once?”** “I guarantee one local attempt per scoped key with matching payload. External duplicate protection depends on the provider's key contract and reconciliation. A database constraint alone cannot make a remote charge exactly once.”

**Closing script:** “I designed around the lost response. Durable identity exists before submission, uncertain results remain explicit, and all outcome paths converge on one guarded transition. Adapter handles provider semantics, while selection happens before any ambiguous charge. Refunds are separate recoverable operations, and my tests target the crash windows that a simple SUCCESS-returning demo cannot represent.”

**Ready to move on:** distinguish all five identities, draw the after-submit crash window, and explain why a merchant retry and a webhook retry must not create another payment.