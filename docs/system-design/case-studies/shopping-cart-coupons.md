---
title: Shopping Cart Coupons
description: Make discount eligibility, composition, rounding, and redemption rules explicit.
---

# Shopping Cart Coupons

The challenge is not subtracting a percentage: it is defining which discounts apply, in what order, and with what audit trail.
**Model provenance:** the diagram and Java excerpt are original pedagogical models, not exact repository UML. Pricing policy details below are explicit teaching choices.

## BEGINNER START HERE

**First reading:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Explain why price rules precede patterns |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Decide order, eligible base and rounding |
| 3. Objects | [Objects and drawing order](#objects-and-drawing-order) | Separate pure pricing from quota mutation |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw quote and redemption paths |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Narrate an adjustment ledger |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Explain mixed discounts numerically |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace two buyers competing for one redemption |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain half-up adjustment rounding |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Defend Decorator versus explicit rule list |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Handle stale quotes without silent repricing |

Stages 1–8 are **MUST LEARN FIRST**. Taxes, partial refunds, quota recovery and advanced rule interactions are **LEARN AFTER THE BASICS**.

## Problem and source boundary

A coupon has eligibility, a calculation rule and sometimes a redemption limit. Calculating a quote is a read; consuming a limited coupon is a write. A customer refreshing a cart must not consume another redemption.

No Coupons PDF was supplied. The limited pinned review below inspected a cart's wrapper composition and a double-based percentage decorator, not every eligibility rule. Our exact rounding, explainable quotes and quota protocol are original improvements. Decorator is a useful reference pattern, not a substitute for deciding business semantics.

**[SAY THIS]** “I will define the price base, stacking order and rounding first. Then I can choose whether simple decorators or an explicit rule pipeline better exposes those decisions.”

## Objects and drawing order

Use the **[RECOMMENDED] FIRST DIAGRAM** below for the richer quote model. A wrapper chain is an **OPTIONAL SIMPLER ALTERNATIVE** when all that varies is a small sequence of price adjustments.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Cart: immutable priced line snapshot | “The calculation cannot permanently mutate catalog prices.” | Repeated quotes stable; add rules |
| 2 | CouponRule: eligible, discount, priority, version | “Eligibility decides whether a rule applies; calculation decides how much.” | Separate decisions; add orchestration |
| 3 | PricingService: ordered rules, quote | “I apply accepted rules in deterministic order over a documented base.” | Order visible; add result |
| 4 | Quote: total, adjustments, expiry | “The customer sees the exact rules and amounts behind the total.” | Auditable result; add quota |
| 5 | RedemptionService: reserveOnce(checkoutId, couponId) | “Only checkout claims limited usage, under an atomic boundary.” | Read/write separation; trace |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Cart → quote → checkout | “I support deterministic discount pricing and separate limited-use redemption.” | Scope; clarify |
| Clarify | Original subtotal, rule priority, rounding | “Do thresholds inspect the original or remaining subtotal? I choose original-subtotal eligibility and ordered adjustments to the remaining eligible base.” | Remove hidden choices; model |
| Identify | Rule, PricingService, Quote | “A quote is an immutable explanation, not just a final number.” | Result contract visible; calculate |
| Trace | 100 → 80 → 72 | “Twenty percent followed by ten percent produces 72, not 70. Mixed fixed and percentage rules can also change the result when reordered.” | Show arithmetic; redemption |
| Quota | Separate checkout arrow | “Refreshing a quote does not consume a coupon. At checkout I revalidate and reserve usage once.” | Avoid side-effecting reads; failure |
| Failure | Two quotes, one remaining use | “Only one reservation succeeds. The other buyer must accept a revised quote before any different charge.” | Preserve consent and quota; code |
| Code | basis points and rounded discount | “I round the adjustment once, then subtract that exact value and record it. I do not round the remaining amount independently.” | Consistent audit arithmetic; defend |
| Close | Decorator or ordered rules | “Decorator fits simple wrappers; a rule list is clearer when explanations, exclusions and priorities are central. Neither decides the pricing policy for us.” | Justified pattern choice; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Buyer
  participant PricingService
  participant CouponRule
  participant RedemptionService
  participant Checkout
  Buyer->>PricingService: quote(cart snapshot)
  PricingService->>CouponRule: evaluate and calculate in priority order
  PricingService-->>Buyer: immutable quote without quota mutation
  Buyer->>Checkout: accept quote
  Checkout->>RedemptionService: reserveOnce(checkoutId, couponId)
  alt quota available and quote current
    RedemptionService-->>Checkout: usage reserved
    Checkout-->>Buyer: continue agreed-price payment
  else exhausted or stale
    Checkout-->>Buyer: revised quote requires acceptance
  end
```

For a 100-unit base, fixed 10 then 20% gives 72; 20% then fixed 10 gives 70. For 101 minor units at 50%, this guide rounds the discount to 51 and leaves 50. These are explicit policies, not universal commerce laws. Currency scale, caps and rounding must be part of the contract.

**[MUST UNDERSTAND]** eligibility base, calculation base and quota are different concerns. **[SHOULD BE ABLE TO CODE]** the pure bounded adjustment helper. **[OPTIONAL]** general rules engines and refund allocation.

## Exact study order

1. **0–5 minutes:** calculate a 100-unit item with 20% off followed by 10% off.
2. **5–10 minutes:** agree on eligible base, stacking order, exclusions, and rounding.
3. **10–18 minutes:** draw cart, pricing rule, quote, and redemption service.
4. **18–25 minutes:** trace quote creation separately from checkout redemption.
5. **25–32 minutes:** implement one bounded, rounded percentage adjustment.
6. **32–40 minutes:** rehearse stale quotes, exhausted coupons, and pattern tradeoffs.

## Requirements, assumptions, and invariants

Read [Complete worked interview lesson](#complete-worked-interview-lesson) for the full pricing, rounding and redemption walkthrough.

- A cart holds product IDs, quantities, and price snapshots in one currency.
- Support percentage and fixed-amount coupons with eligibility predicates and explicit priority.
- Two percentage discounts compose multiplicatively: 100 → 80 → 72, not a 30% total discount.
- Fixed and percentage discounts may produce different results when their order changes.
- Prices and discounts use integer minor units or exact decimal arithmetic; never binary floating-point money.
- Round each adjustment once with a documented currency rounding mode; never allow a negative subtotal.
- A quote contains line totals, applied rule IDs/versions, adjustment amounts, and expiry time.
- Eligibility evaluation is pure; computing a quote must not consume a limited-use coupon.
- At checkout, atomically validate and reserve redemption quota; repeated checkout IDs consume it at most once.
- Tax, shipping, refunds, and multi-currency conversion are outside the first pricing exercise.

## Minimal class diagram

```mermaid
classDiagram
  class Cart {
    -List lines
    +subtotal() Money
  }
  class CouponRule {
    +String id
    +int priority
    +eligible(context) boolean
    +discount(base) Money
  }
  class PricingService {
    -List rules
    +quote(cart, context) Quote
  }
  class Quote {
    +Money total
    +List adjustments
    +Instant expiresAt
  }
  class RedemptionService {
    +reserveOnce(checkoutId, couponId)
  }
  PricingService --> Cart
  PricingService --> CouponRule
  PricingService --> Quote
  RedemptionService --> CouponRule
```

## Incremental DRAW / SAY

1. **DRAW:** 100 → 80 → 72. **SAY:** “The next percentage applies to the already-discounted base.”
2. **DRAW:** eligibility before each adjustment. **SAY:** “We must define whether thresholds use original or current subtotal.”
3. **DRAW:** an ordered rule list and a quote ledger. **SAY:** “Users should see exactly which rule changed the price.”
4. **DRAW:** redemption outside quote calculation. **SAY:** “Refreshing a cart cannot consume a coupon.”
5. **DRAW:** checkout ID beside quota reservation. **SAY:** “Two concurrent checkouts must not overspend the final redemption.”

## Main method-call runtime

This original teaching flow separates policy and quota handling beyond the reviewed decorator example.

1. `main()` builds a cart and a stable priority-ordered set of coupon rules.
2. `PricingService.quote()` snapshots prices and evaluates eligibility against the documented original subtotal.
3. Apply eligible rules sequentially to the remaining eligible base, capping each adjustment at that base.
4. Store rule versions and adjustment amounts in an immutable quote without consuming redemption quota.
5. `checkout(quoteId)` revalidates expiry, cart identity, and rule versions before reserving coupon usage.
6. Payment/order completion commits redemption; a definite failed checkout releases its reservation.

**Failure flow:** a limited coupon has one use left and two buyers hold valid-looking quotes.
Only one atomic redemption reservation succeeds. The other receives a revised quote and must accept the changed price before payment.
An unknown payment outcome retains the usage reservation until reconciliation; blindly releasing it could permit excess redemptions.

## Visual invariant: one quote fixes one pricing decision

```mermaid
flowchart LR
  Snapshot["Snapshot item prices and quantities"] --> Eligible["Evaluate coupon eligibility"]
  Eligible --> Order["Apply declared stacking order and rounding"]
  Order --> Bound["Validate nonnegative final total"]
  Bound --> Quote["Return immutable quote with applied rules"]
```

Pricing should be explainable from a fixed input snapshot and ordered policy. For a 100-unit subtotal, applying 20% off then 10 units off yields 70; reversing the order yields 72. Thus coupon ordering is business behavior, not an incidental collection iteration order.

**Checkpoint:** recalculating a quote must not mutate the cart or consume a limited coupon twice. Coupon redemption at checkout requires its own atomic ownership/idempotency rule beyond a pure price calculation.

## Original Java critical method

Original pure helper using `BigDecimal` and `RoundingMode`; `basisPoints=2000` means 20%.
The caller supplies the currently eligible minor-unit base; rule ordering and quota handling are separate responsibilities.

```java
long afterPercentage(long baseMinor, int basisPoints) {
    if (baseMinor < 0 || basisPoints < 0 || basisPoints > 10_000) {
        throw new IllegalArgumentException("Invalid price or rate");
    }
    long discount = BigDecimal.valueOf(baseMinor)
        .multiply(BigDecimal.valueOf(basisPoints))
        .divide(BigDecimal.valueOf(10_000), 0, RoundingMode.HALF_UP)
        .longValueExact();
    return baseMinor - discount;
}
```

For 101 minor units at 50%, the adjustment is 51 and the remaining amount is 50 under this chosen policy.
Rounding the remaining price instead would produce a different tie result; publish the adjustment-rounding rule and test it.
Use the returned difference to record the applied discount; do not recompute it later with a different rounding path.

## Pattern decision and tradeoffs

- **Primary:** Decorator is useful when each price wrapper preserves the same pricing interface and simple ordered composition is enough.
- **Optional:** an explicit Strategy/rule pipeline when eligibility, exclusions, priorities, and explanation records become central.
- **Avoid:** deep opaque wrapper chains that hide applied rule IDs, mutable product prices, or side-effecting quote reads.
- Decorators make small compositions elegant; a rule list is easier to inspect, reorder, and serialize as an audit trail.
- Product-level and cart-level coupons need separate eligible bases; applying a cart threshold independently to each line changes semantics.
- Immutable quotes improve reproducibility but need expiry and revalidation when prices or coupon availability change.
- Percentage-only discounts commute before rounding, but mixed fixed discounts, caps, and rounding make order observable.

## Ready-to-speak interview presentation

> “I first define eligible bases, stacking order, and rounding, because patterns do not decide those business rules. Pricing is a pure ordered transformation that returns an auditable quote. Decorator fits simple nested adjustments; an explicit rule pipeline is clearer once exclusions and priorities matter. Coupon quota is reserved only at checkout with an idempotency key. A stale or exhausted coupon produces a new quote, never a silently changed charge.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Calculate two percentages and compare fixed-before-percent with percent-before-fixed.
- [ ] Draw quote calculation separately from redemption.
- [ ] State the threshold base and rounding policy explicitly.

### Round 2 — implementation, 25 minutes
- [ ] Test zero/full discount, half-cent rounding, and invalid rates.
- [ ] Test category exclusions, capped discounts, and deterministic rule order.
- [ ] Race two checkouts against one remaining redemption and replay the winner's request.

### Round 3 — interview, 10 minutes
- [ ] Compare Decorator with an explicit rule pipeline.
- [ ] Explain why product price should not be permanently mutated by a quote.
- [ ] Handle a stale quote without charging an unapproved amount.

## Sources and reviewed scope

- Reviewed [ShoppingCart](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/couponappln/ShoppingCart.java) and [PercentageCouponDecorator](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/couponappln/coupons/PercentageCouponDecorator.java) locally at the pinned commit.
- Observed: the cart wraps products in percentage then type decorators and sums decorated prices; the percentage decorator calculates a discount using double arithmetic.
- The type decorator was not reviewed here, so its eligibility behavior is not verified. Exact rounding, quote expiry, and redemption quotas above are original extensions; Java was not executed.

## Answered follow-ups and test oracles

1. **Can we add percentage rates together?** Not for sequential reductions on the remaining base. Use the agreed composition rule and show the arithmetic explicitly.
2. **When do two percentage coupons commute?** Before rounding and without caps/exclusions, multiplication commutes. Intermediate rounding or different eligible bases can make order observable.
3. **How are fixed discounts capped?** Limit the adjustment to the current eligible base so the subtotal cannot become negative. Record the actual applied amount, not just the advertised value.
4. **What if a cart changes after quoting?** Compare its version/fingerprint and reprice. A quote for different quantities is not automatically valid for the new cart.
5. **Why keep rule versions?** A later rule edit must not make historical quotes impossible to explain. Store the rule identity/version and applied adjustment amounts.
6. **What if payment outcome is unknown?** Retain the redemption reservation until reconciled under a declared timeout policy. Releasing it prematurely can exceed usage limits if payment later succeeds.
7. **How do product and cart coupons differ?** They operate on different eligible bases. A cart minimum cannot be evaluated independently on each line without changing its meaning.
8. **What is the simplest acceptable design?** A pure pricing function with a fixed ordered list can be sufficient. Introduce Decorator or Strategy when it makes actual variability clearer.

**Test oracles:** zero discount preserves total; full discount produces zero; 101 at 50% produces 50 under this policy; fixed/percentage order yields the declared results; repeated quote leaves quota untouched; only one checkout claims the final use; stale quote never silently increases the charge.

**Final rehearsal:** start with numbers, explain the adjustment record, distinguish quote from redemption, then justify a pattern using the requirements you already stated.

## Complete worked interview lesson

### 1. Start with the price the customer can explain

A customer adds products, applies coupons, sees a total and chooses whether to pay. The important output is not only a number: it is a reproducible explanation of which items and rules produced that number.

Refreshing the cart should not consume another use of a limited coupon. Therefore quote calculation and redemption are different operations. The first is a pure calculation over a snapshot; the second claims a scarce entitlement at checkout.

**Opening script:** “I will define eligible amounts, coupon order and rounding before choosing Decorator or Strategy. Then I will separate an explainable price quote from the atomic quota reservation used at checkout.”

### 2. Ask the pricing questions first

| Question | Baseline rule in this lesson | Why it affects the result |
|---|---|---|
| Are percentages combined or sequential? | Sequential on remaining eligible base | 20% then 10% is not 30% off |
| What determines order? | Stable priority plus a deterministic tie-break | Collection iteration must not decide the price |
| What base determines eligibility thresholds? | Original subtotal in this guide | A previous discount does not silently change threshold eligibility |
| What amount is rounded? | Each adjustment, HALF_UP to a minor unit | Rounding remaining price can differ on ties |
| Can total become negative? | No | Fixed adjustments are capped at eligible remaining value |
| Are tax and shipping included? | Outside the first exercise | Do not imply a merchandise quote is a complete invoice |

If a real product uses different threshold or stacking rules, change the contract explicitly. The pattern implementation cannot choose these business meanings for you.

### 3. Explain the small object model

Cart contains line quantities and price snapshots in one currency. PricingService receives a fixed cart/context and an ordered list of rules. CouponRule decides eligibility and computes a proposed adjustment. Quote records the final total, each applied adjustment, rule versions and expiry. RedemptionService owns limited-use claims.

The original product price must not be permanently changed by reading a quote. Otherwise a second render may apply the discount to an already modified price and reduce the total again. Immutable input snapshots make repeated calculation predictable.

An applied-adjustment record should contain the rule identity, its version, eligible base and actual discount amount. Recording only “20% coupon applied” is insufficient to explain a later dispute when the cart, cap or rule version changes.

### 4. Work the numbers before drawing wrappers

Using whole currency units only for this simple arithmetic exercise, start at 100. Applying 20% then 10% gives 100 -> 80 -> 72. The combined reduction is 28, not 30.

Now combine 20% off with a fixed 10-unit discount. Percentage first gives 100 -> 80 -> 70. Fixed first gives 100 -> 90 -> 72. The order is observable, so it belongs in the business contract.

| Case | Adjustment calculation | Remaining amount |
|---|---|---:|
| 100, 20% then 10% | 20, then 8 | 72 |
| 100, 20% then fixed 10 | 20, then 10 | 70 |
| 100, fixed 10 then 20% | 10, then 18 | 72 |
| 7, fixed 10 | Cap adjustment at 7 | 0 |
| 101 minor units, 50% | Round discount 50.5 to 51 | 50 minor units |

The last row uses minor units deliberately. Under this policy the rounded value is the adjustment, not the remaining price. Rounding the remaining 50.5 instead would produce 51, a different result. State the policy and keep one path for both calculation and display.

### 5. Draw the quote and checkout paths separately

Draw Cart flowing through ordered CouponRules into Quote. Put no database mutation arrow on this path. Say: “The same snapshot can be evaluated repeatedly without consuming quota or mutating products.”

Then draw Checkout below Quote, with RedemptionService and Payment as later collaborators. Say: “A quote expresses a proposed price. Checkout verifies that this quote is still acceptable and reserves any limited coupon use.”

For a simple pattern demonstration, show nested Decorators that preserve the same price interface. Then point out what happens when eligibility, explanations, exclusions and caps grow: an explicit ordered rule pipeline may be easier to inspect than a deeply nested wrapper chain. Both must obey the same pricing contract.

### 6. Explain the percentage helper precisely

`baseMinor` is the current eligible amount, not necessarily the whole cart. Validate it is nonnegative. `basisPoints` is an integer scale from zero to 10,000, so 2000 means 20% and 10,000 means 100%.

Constructing `BigDecimal` from the integer values avoids binary floating-point approximation. Multiplying and dividing in decimal arithmetic avoids an overflowing intermediate `long` multiplication of base by rate. `longValueExact` refuses a result that cannot fit exactly.

Rounding uses scale zero because the base is already measured in minor units. The returned remaining amount is `base - roundedDiscount`. The caller records that exact difference as the adjustment and passes the remainder to the next rule.

This helper does not determine eligibility, ordering, quota or quote expiry. Keeping that boundary narrow allows focused tests for zero rate, full rate, half-unit ties and invalid values. It is illustrative Java and was not executed in this writing pass.

### 7. Treat eligible bases and caps as first-class data

Suppose a cart contains 800 minor units of eligible merchandise and 200 of excluded merchandise. A 25% category coupon should discount 200 from the eligible 800, leaving a cart total of 800. Applying 25% to the whole 1000 would incorrectly discount excluded products.

If the coupon has a 150-unit maximum discount, record an actual adjustment of 150 instead. The advertised percentage remains 25%, but the amount applied is capped. A quote should explain both the eligible base and the cap outcome.

Cart-level thresholds must be evaluated at the documented scope. A minimum cart total of 1000 is not equivalent to requiring every individual line to cost 1000. When multiple rules target overlapping item sets, track remaining eligible line values instead of subtracting arbitrary amounts from one global scalar.

### 8. Trace the last available redemption

A limited coupon has one remaining use. A and B can both calculate a valid quote while that use appears available. A's checkout atomically reserves it first. B's checkout then fails the quota check and must offer a new quote for approval, not charge a higher amount silently.

Refreshing A's quote does not consume another use. Replaying A's checkout identity returns the same reservation. Reusing that identity for a different cart or customer is a conflict at the trusted service boundary.

If payment outcome is unknown, do not free the quota automatically: the charge may later succeed. Reconcile payment and order state, then commit or release redemption according to the confirmed result. Coupon expiry and redemption-reservation expiry are separate policy choices and must not be conflated.

### 9. Handle stale quotes without surprising the customer

A quote binds cart version/fingerprint, currency, item prices, applied rule versions and expiry. If quantities change after quoting, the old result is no longer approval for the new cart. Recalculate and obtain acceptance where the price changes.

A server should validate a quote's identity and contents rather than trust a client-supplied total. This does not require inventing a full security protocol in the interview, but it does require stating that the browser cannot authorize an arbitrary one-unit charge for a large cart.

Price guarantees are a product decision. Some systems honor an accepted quote until expiry even when catalogue prices change; others require revalidation. State which contract the implementation follows and snapshot enough data to explain it later.

### 10. Rehearse tests and close

Assert that two identical quote calls return the same result and leave cart, product prices and quota unchanged. Check 101 at 50% returns 50 under adjustment rounding. Verify a fixed discount never goes below zero and a category coupon leaves excluded lines untouched.

Then race two checkouts for one use and replay the winner. The quota should be reserved once. Finally change the cart version or expire the quote and verify checkout requires a new accepted price rather than quietly charging a different amount.

**Closing script:** “I made pricing rules explicit before selecting a pattern. An immutable quote explains ordered, bounded, rounded adjustments without consuming anything. Checkout separately claims coupon quota with an operation identity and verifies the approved snapshot. Decorator is useful for simple composition; an auditable rule pipeline is clearer when business rules become richer.”

**Ready to move on:** calculate both fixed/percentage orders, explain the 101-unit tie, and say why a valid-looking quote cannot guarantee the final redemption is still available. The source review remains limited to the files listed earlier; no new PDF review is implied.