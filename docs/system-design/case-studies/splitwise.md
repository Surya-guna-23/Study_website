---
title: Splitwise
description: Expense splitting with merged implementation notes on exact money, balanced postings, and retries.
---

# Splitwise

This page merges the design walkthrough and implementation notes: create expenses, split money exactly, and derive who owes whom.
**Model provenance:** the diagram, ledger approach, and Java excerpt are original pedagogical models, not exact repository UML.

## BEGINNER START HERE

**Read first:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Work out who owes whom without code |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Define currency and balance signs |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Separate allocation from accounting |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw service, policy, expense, ledger |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Add signs and zero-sum invariant |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Present the 100-cent example |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace expense, settlement and duplicate |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Allocate every remainder cent |
| 9. Decisions | [Implementation notes and tradeoffs](#implementation-notes-and-tradeoffs) | Explain why simplification is a view |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend rounding, edits and retries |

Stages 1–8 are **MUST LEARN FIRST**. Multi-currency conversion, minimum-transfer optimization and distributed views are **LEARN AFTER THE BASICS**.

## Problem and source boundary

An expense records who paid and who consumed. It does not necessarily move money between members. A settlement records a later transfer that reduces obligations. Mixing those operations produces reversed signs and duplicate accounting.

No Splitwise PDF was supplied. The cited narrow source review observed split validation and mutable double-based balance sheets. The exact-minor-unit ledger, transaction boundary and identity checks here are original improvements, not audited features of every external class.

**[SAY THIS]** “Before classes, I will establish the sign convention: positive means the member should receive money. Every expense and settlement must produce postings summing to zero.”

## Objects and drawing order

Use the **[RECOMMENDED] FIRST DIAGRAM** below. A pairwise debt graph is an optional read model, not a replacement for the expense record.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Expense: payer, total, currency, shares | “This records the agreed business event.” | Immutable evidence visible; add calculation |
| 2 | SplitPolicy: allocate | “Equal, exact and percentage policies all return validated shares.” | Policy variability visible; add accounting |
| 3 | Ledger: postings, appendOnce, balance | “The ledger applies one balanced set atomically, independent of the split method.” | Accounting owner visible; add service |
| 4 | ExpenseService: addExpense, settle | “This validates membership and coordinates allocation with posting.” | Workflow owner visible; add IDs |
| 5 | Expense ID and payload fingerprint at append boundary | “Retries are the same request only when identity and content agree.” | Idempotency visible; trace cents |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | A pays for A, B, C | “I record shared expenses and settlements within one currency group.” | Scope; clarify |
| Clarify | Positive=receivable, total=100 | “Does the payer participate in the split? Here yes, and I allocate 100 cents as 34, 33 and 33 in stable member order.” | Eliminate sign/rounding ambiguity; model |
| Identify | Policy → Expense → Ledger | “The split policy calculates shares; it never updates balances directly.” | Single accounting owner; trace |
| Post | A +100 and A -34, B -33, C -33 | “A's net is plus 66, and the other two owe 33 each. The sum remains zero.” | Concrete conservation proof; settlement |
| Settle | B +33 and A -33 | “B paying A reduces B's debt and A's receivable. It is a new event, not an expense rewrite.” | Show correct signs; failure |
| Reject | Shares total 99 or conflicting E1 | “I reject before any posting. Replaying E1 with identical content returns the previous result; changing its payload is a conflict.” | Atomicity and retries; code |
| Code | base and remainder | “Each participant receives the quotient; the first remainder participants get one more cent.” | Explain deterministic exact sum; defend |
| Close | Separate simplification view | “A suggested settlement plan does not prove money moved or erase expense history. Edits use linked reversal and replacement.” | Preserve audit; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Member
  participant ExpenseService
  participant SplitPolicy
  participant Ledger
  Member->>ExpenseService: E1, A paid 100 for A B C
  ExpenseService->>SplitPolicy: allocate(100, stable member order)
  SplitPolicy-->>ExpenseService: 34, 33, 33
  ExpenseService->>ExpenseService: validate total and balanced postings
  ExpenseService->>Ledger: appendOnce(E1, fingerprint, entries)
  Ledger-->>Member: A +66, B -33, C -33
  Member->>ExpenseService: retry E1
  ExpenseService->>Ledger: check identity and payload
  alt same request
    Ledger-->>Member: recorded expense, no new postings
  else changed request
    Ledger-->>Member: conflict, no new postings
  end
```

After B settles 33 to A, balances are A +33, B 0, C -33. The total is still zero. Reversing the original expense later must not delete the settlement: both are historical facts, and the resulting balances reflect both events until any separate settlement reversal occurs.

**[MUST UNDERSTAND]** exact sums and sign conventions. **[SHOULD BE ABLE TO CODE]** equal split and pre-write validation. **[OPTIONAL]** materialized views and settlement optimization.

## Exact study order

1. **0–5 minutes:** work a 100-cent expense shared by three people on paper.
2. **5–10 minutes:** define payer, participants, currency, rounding, and balance sign convention.
3. **10–18 minutes:** draw expense service, split policy, expense record, and ledger.
4. **18–25 minutes:** trace postings for one expense and one settlement.
5. **25–32 minutes:** implement deterministic equal splitting and test remainder conservation.
6. **32–40 minutes:** rehearse duplicate requests, reversals, and debt simplification limits.

## Requirements, assumptions, and invariants

Continue to [Complete worked interview lesson](#complete-worked-interview-lesson) for a full expense, settlement and correction explanation.

- A group records expenses paid by one member, with equal, exact-amount, or percentage allocation.
- All participants and the payer must belong to the group; the payer may or may not consume a share.
- Use integer minor units and one currency per group; do not add unlike currencies.
- Shares are nonnegative and sum exactly to the expense total; participant IDs are unique.
- Define positive net balance as money a member should receive and negative as money owed.
- Posting an expense credits the payer by the total and debits each participant by their share; net postings sum to zero.
- The payer's own share is debited too, reducing what they should receive from others.
- One expense ID identifies one immutable request; same ID with different content is a conflict, not a retry.
- Settlements transfer obligations without rewriting expense history; edits use reversal plus replacement.

## Minimal class diagram

```mermaid
classDiagram
  class ExpenseService {
    -Ledger ledger
    +addExpense(request) Expense
    +settle(from, to, amount)
  }
  class SplitPolicy {
    +allocate(total, participants) List
  }
  class Expense {
    +String id
    +String payerId
    +long totalMinor
    +List shares
  }
  class Ledger {
    -List postings
    +appendOnce(id, fingerprint, entries)
    +balance(userId) long
  }
  ExpenseService --> SplitPolicy
  ExpenseService --> Ledger
  ExpenseService --> Expense
```

## Incremental DRAW / SAY

1. **DRAW:** A pays 100, shares A=34/B=33/C=33. **SAY:** “Remainders are real money, not a floating-point tolerance.”
2. **DRAW:** +100 for A and −34/−33/−33. **SAY:** “The postings sum to zero and A's net is +66.”
3. **DRAW:** `SplitPolicy` before `Ledger`. **SAY:** “Allocation is validated before any balance changes.”
4. **DRAW:** expense ID and fingerprint on the write boundary. **SAY:** “A replay is safe only when the payload matches.”
5. **DRAW:** a reversal linked to the expense. **SAY:** “Corrections preserve the audit trail.”

## Main method-call runtime

These original teaching calls are intentionally ledger-oriented rather than a copy of the reviewed balance-sheet API.

1. `main()` creates group members A, B, C and submits expense E1: payer A, total 100 cents.
2. `ExpenseService.addExpense()` validates currency, membership, participant uniqueness, and request identity.
3. `SplitPolicy.allocate()` returns 34/33/33 using a stable participant order.
4. Build immutable postings: A +100, A −34, B −33, C −33; verify their sum is zero.
5. `Ledger.appendOnce()` atomically stores expense, postings, and idempotency fingerprint.
6. A balance view derives A +66, B −33, C −33 from committed postings.
7. B settling 33 to A adds B +33 and A −33, leaving A +33, B 0, C −33.

**Failure flow:** shares total 99 for a 100-cent expense. Reject before appending any posting.
A duplicate E1 with identical content returns the recorded expense; E1 with a different total is rejected.
If the process crashes mid-write, the database transaction commits all postings and identity metadata or none.

## Visual invariant: every expense balances to zero

```mermaid
flowchart LR
  Expense["A pays 100 minor units for A, B, C"] --> Shares["Stable order: A 34, B 33, C 33"]
  Shares --> Credit["A credit = 100 - 34 = 66"]
  Shares --> Debits["B debit 33; C debit 33"]
  Credit --> Check["Signed sum: 66 - 33 - 33 = 0"]
  Debits --> Check
```

The example uses integer minor units and gives the remainder to A, the first participant in the stable order, matching the Java helper and worked runtime. Other documented deterministic rules are possible, but one exercise must use one rule consistently. The ledger records facts; simplified settlement suggestions are a derived view, not replacement expense history.

**Checkpoint:** replaying an expense ID must not add another credit. Reject shares that total 99 or 101 for a payment of 100, and do not hide rounding loss in floating-point balances.

## Original Java critical method

Excerpt for equal splitting; `orderedMembers` is a validated immutable list of distinct IDs in stable order.
`Share` is a small value record `(memberId, amountMinor)`; imports and service wiring are omitted.

```java
List<Share> equalShares(long total, List<String> orderedMembers) {
    if (total <= 0 || orderedMembers.isEmpty()) {
        throw new IllegalArgumentException("Positive total and participants required");
    }
    int count = orderedMembers.size();
    long base = total / count;
    long remainder = total % count;
    List<Share> result = new ArrayList<>();
    for (int i = 0; i < count; i++) {
        long amount = base + (i < remainder ? 1 : 0);
        result.add(new Share(orderedMembers.get(i), amount));
    }
    return List.copyOf(result);
}
```

## Implementation notes and tradeoffs

- **Primary:** Strategy for equal, exact, and percentage allocations; the ledger should not know which produced the shares.
- **Optional:** Repository plus transaction boundary for durable postings and materialized balance views for fast reads.
- **Avoid:** `double` money, independent updates to many user totals without a transaction, and silently rounding every share downward.
- Percentage splits can use integer basis points totaling 10,000, then allocate residual cents deterministically by a documented remainder rule.
- Validate bounded amounts or use exact arithmetic helpers when summing; integer money still can overflow.
- Net balances are compact but lose pairwise debt provenance; retain expenses/postings and add a separate pairwise view if required.
- Greedy debtor-creditor matching proposes a settlement plan but does not generally prove the minimum number of transfers.
- Treat simplification as a view; it must not erase the underlying obligations or imply money actually moved.

## Ready-to-speak interview presentation

> “I separate share calculation from accounting. A split strategy produces exact minor-unit shares whose sum equals the expense. Posting credits the payer and debits each consumer, including the payer's own share, so total net balance stays zero. Expense IDs make retries idempotent inside one transaction. Implementation details include deterministic remainder allocation, currency validation, and reversal records for edits. Debt simplification is a separate suggested settlement view.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Calculate 100 cents across three participants and write all postings.
- [ ] Trace one settlement and verify the net sum remains zero.
- [ ] Explain why the payer may also have an expense share.

### Round 2 — implementation, 25 minutes
- [ ] Test remainders, duplicate participants, invalid percentages, and mismatched totals.
- [ ] Test same-ID same-payload replay versus same-ID different-payload conflict.
- [ ] Test reversal plus replacement and ensure history is preserved.

### Round 3 — interview, 10 minutes
- [ ] Compare net balances with pairwise obligations.
- [ ] Explain the transaction boundary for all balance changes.
- [ ] Describe why greedy settlement is not a universal minimum-transfer proof.

## Sources and reviewed scope

- Reviewed [ExpenseController](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/splitwise/Expense/ExpenseController.java) and [BalanceSheetController](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/splitwise/BalanceSheetController.java) locally at the pinned commit.
- Observed: expense creation selects a split validator, constructs an expense, and updates user balance sheets; the reviewed balance updater uses double amounts and separate payer/debtor mutations.
- Split validator implementations were not reviewed here. Integer allocation, append-only postings, idempotency, and transactional writes above are original implementation guidance, not verified source features; Java was not executed.

## Answered follow-ups and test oracles

1. **Why not round each share independently?** Three independently rounded thirds can total 99 or 102 cents. Allocate residual cents according to a stable rule and verify exact conservation.
2. **Can the payer be outside the consumers?** Yes if they are an authorized group member. Credit the payer and debit the selected consumers; do not invent a payer share.
3. **What is a percentage split's representation?** Basis points or another agreed exact scale, validated to sum to the whole. Define deterministic rounding of the resulting minor-unit allocations.
4. **Does integer money eliminate overflow?** No. Bound totals or use checked arithmetic when summing postings, shares and balances. Reject overflow instead of wrapping.
5. **Where does idempotency live?** At the atomic append boundary with the expense and payload fingerprint. An API cache alone cannot prevent duplicate postings after failure.
6. **How do edits work?** Append a linked reversal of the old postings and a validated replacement. State whether these must commit together; do not silently mutate historical totals.
7. **Can simplified debts violate user expectations?** They can change who is asked to pay whom while preserving net balances. Make simplification optional and preserve pairwise provenance when required.
8. **Is greedy settlement globally minimal?** Not generally. Present it as a valid simplifying plan, not a proof of the minimum number of transfers.

**Test oracles:** 100/3 gives 34+33+33; a total smaller than participant count allows zero shares; sum of postings is always zero; an identical retry adds zero entries; a conflicting retry changes nothing; settlement moves debtor toward zero without changing expense records.

**Final rehearsal:** calculate the full expense and settlement aloud, explain each sign, then introduce Strategy and persistence only after the arithmetic is clear.

## Complete worked interview lesson

### 1. Explain the problem without classes

A pays for a shared expense. The application records what each person consumed and how much they should receive or owe. It is not necessarily moving money: recording “B owes A” and executing a bank transfer are different operations.

The payer may also consume part of the expense. Crediting A the full payment without debiting A's own share overstates what everyone else owes A. The simplest way to avoid this confusion is to write both sides of the expense before calculating net balances.

**Opening script:** “I separate allocation from accounting. A split rule assigns exact shares, and a ledger records balanced postings. A settlement changes the outstanding obligation without erasing the expense that created it.”

### 2. Settle the money and membership rules

| Ask | Baseline choice | Consequence |
|---|---|---|
| Can one group mix currencies? | No | Never add 100 cents of one currency to 100 of another |
| Can the payer be outside the consumers? | Yes, but still an authorized group member | Do not invent a share for the payer |
| Are zero shares allowed? | Yes when total is smaller than participant count | Nonnegative is different from strictly positive |
| How are remainder units assigned? | First participants in stable order | Identical requests reproduce identical shares |
| Can an expense be edited? | Reversal plus replacement | Preserve the original accounting evidence |
| Does “settled” prove a bank payment? | Only under an explicitly integrated payment protocol | A recorded manual settlement is a user-reported event |

Validate unique participant IDs. A list containing A twice is not two distinct consumers. Keep the stable order in the accepted expense or derive it canonically; a hash map's incidental iteration order is not a business rounding rule.

### 3. Draw the objects after proving the arithmetic

Draw Expense with ID E1, payer A, total 100 and shares A=34, B=33, C=33. Draw SplitPolicy to its left and Ledger to its right. Say: “The strategy proposes shares; the ledger does not need to know whether they came from equal, exact or percentage allocation.”

Add ExpenseService above them. It validates membership, currency, amount and command identity, then builds postings and requests one append. Do not allow each User object to update its own balance independently: the expense invariant spans several members.

Finally draw a balance view below Ledger. Say: “The view summarizes committed history. It is not the only evidence that an expense happened.”

### 4. Work every posting and sign

Positive balance means a member should receive money. Negative means a member owes money. For A paying 100 shared by A, B and C:

| Posting | A | B | C | Sum |
|---|---:|---:|---:|---:|
| Record payer contribution | +100 | 0 | 0 | +100 |
| Debit A's share | -34 | 0 | 0 | -34 |
| Debit B's share | 0 | -33 | 0 | -33 |
| Debit C's share | 0 | 0 | -33 | -33 |
| Net committed expense | +66 | -33 | -33 | 0 |

The individual rows are prepared together; the ledger must not publish the temporary +100 state before the matching debits. The zero-sum invariant applies to the complete expense batch.

B then pays A 33. Record B +33 and A -33. The new balances are A +33, B 0, C -33. B's debt decreased, so B's negative balance moves toward zero. Reversing these settlement signs would increase the debt instead of settling it.

### 5. Read equal allocation line by line

For total 100 and count 3, integer division gives base 33 and remainder 1. Give every participant 33, then give one extra unit to the first remainder-count participants. That produces 34, 33, 33 and exactly conserves 100.

For total 2 and three participants, base is 0 and remainder is 2. The result is 1, 1, 0. Rejecting the zero share would make a valid small expense impossible to represent under the chosen rule.

`List.copyOf(result)` prevents callers from changing the accepted allocation after validation. The service still checks that the incoming member list is non-null, distinct, stable and authorized, as stated in the helper's surrounding contract.

The method is O(P) for P participants and stores P shares. It is a pure allocation helper, not a transaction. `Ledger.appendOnce` is where identity and the complete posting batch must become durable together.

For percentages, represent the agreed precision exactly, such as basis points totaling 10,000. Compute allocations with checked or arbitrary-precision intermediate arithmetic, apply a documented residual-unit rule and validate the final sum. Integer output does not make unchecked intermediate multiplication safe.

### 6. Explain idempotency before retries

Suppose E1 is accepted but the client loses the response. Replaying E1 with the same payer, currency, total, shares and group returns the existing expense and adds no postings. Replaying E1 with total 101 is a conflict, not a correction.

The fingerprint must include the canonical business payload, not only total amount. Two different participant lists with the same total are different expenses. Store the request identity in the same transaction as expense and postings so a crash cannot leave an accepted expense with no deduplication evidence.

If the application uses materialized balances, update them in the same transaction or treat them as versioned projections that can be rebuilt. A fast but stale balance is not permission to rewrite ledger history.

### 7. Correct an expense without deleting history

Assume E1's total should have been 120. Append a reversal linked to E1, cancelling its original postings, then append a replacement expense with validated 40/40/40 shares. If the user expects an edit to appear atomically, reversal and replacement must commit together.

Replaying the correction should not append a second reversal. Give the correction its own immutable identity and record what it supersedes. Do not simply change E1.total while leaving its old shares and balances behind.

Corrections after settlements require clear product rules. Preserve the settlement facts and recompute the remaining obligations; never pretend a recorded transfer did not occur because an expense was edited later.

### 8. Explain simplification and patterns honestly

With A owing B 10 and B owing C 10, netting can suggest A pays C 10. That preserves net balances but changes who is asked to pay whom. Some users expect pairwise provenance, so make simplification a derived optional view.

A greedy debtor-creditor matching algorithm can produce a valid settlement proposal. It does not generally prove that the number of transfers is globally minimal. State which result you promise before selecting the algorithm.

Strategy is useful for allocation because equal, exact and percentage policies vary independently of ledger posting. A repository supplies persistence, but its transaction contract is what protects balanced writes. No pattern name replaces arithmetic validation.

### 9. Use tests that reveal incorrect accounting

| Exercise | Required answer |
|---|---|
| Equal 100 across A, B, C | 34, 33, 33 using this guide's order |
| Shares sum to 99 for total 100 | Reject with no ledger change |
| Payer A not among B/C consumers | Credit A; debit only B and C |
| Identical E1 replay | Zero additional postings |
| Conflicting E1 replay | Error; original history unchanged |
| B settles 33 to A after the worked expense | A +33, B 0, C -33 |
| Checked sum would overflow | Reject, never wrap to a plausible balance |

**Closing script:** “I derived the postings before choosing classes. Allocation conserves every minor unit, the payer's own share is accounted for, and every committed expense sums to zero. IDs prevent duplicate posting, corrections preserve history, and simplification remains a view. I would test these invariants before optimizing balance reads.”

**Ready to move on:** explain the sign of each settlement posting, calculate 2 split three ways, and distinguish a corrected expense from a retried request. No new upstream-source or Java-execution claim is made by this original lesson.