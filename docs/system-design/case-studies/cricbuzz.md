---
title: Cricbuzz
description: Model ordered delivery events, score projections, extras, and replayable corrections.
---

# Cricbuzz

Build a live score model where one accepted delivery updates a consistent score and can notify several views.
**Model provenance:** the diagram, ingestion protocol, and excerpt are original pedagogical models, not exact repository UML. They extend beyond the reviewed random-delivery demonstration.

## BEGINNER START HERE

**Read first:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Separate scoring from publishing |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Distinguish events, legal balls and runs |
| 3. Objects | [Objects and drawing order](#objects-and-drawing-order) | Give one owner authority to score |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw scorer, event, score and observer |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Show acceptance before fan-out |
| 6. Script | [Exactly how to present this](#exactly-how-to-present-this) | Present one over with an extra |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Handle duplicates and sequence gaps |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain identity then order then reduce |
| 9. Decisions | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Keep Observer out of authoritative mutation |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend corrections and resynchronization |

Stages 1–8 are **MUST LEARN FIRST**. Tournament rules, rain adjustments, durable event sourcing and advanced correction policy are **LEARN AFTER THE BASICS**.

## Problem and source boundary

A live score is not a number that every subscriber increments independently. It is an authoritative state produced by accepting valid scoring events in order, then publishing the result. A scoreboard refresh failure must not lose a wicket or score a ball twice.

No Cricbuzz PDF was supplied. The narrow pinned review below observed a random-delivery example notifying batting/bowling observers. This original deterministic ingestion model adds event identity, order, extras and correction reasoning; it does not claim those mechanisms exist in the reviewed sample.

**[SAY THIS]** “I will first model one limited-overs innings with trusted scoring input. Delivery count, legal-ball count, batter runs and team runs are different values, so I will not store an over as a decimal number.”

## Objects and drawing order

Use the **[RECOMMENDED] FIRST DIAGRAM** below. Add Match/Team/Player entities after the authoritative scoring path, not instead of it.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | DeliveryEvent: ID, sequence, runs, extras, legal | “This is immutable scoring input, not just a random run value.” | Input facts visible; add score |
| 2 | Scorecard: team runs, wickets, legal balls | “The reducer produces a consistent snapshot of all derived values.” | Projection visible; add acceptance |
| 3 | Scorer: nextSequence, accepted, accept | “One owner validates identity and ordering before applying an event.” | Mutation boundary visible; add observers |
| 4 | ScoreObserver: onScore(version, snapshot) | “Views receive committed versions; they cannot each redefine the official score.” | Fan-out separated; trace failures |
| 5 | Correction revision back to ordered event history | “Corrections replay dependent state rather than adjusting one total blindly.” | Audit and dependency visible; rehearse |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | One innings and scoreboard | “I will accept authoritative delivery events and publish a consistent live score.” | Scope; clarify cricket rules |
| Clarify | Wide, legal balls and team/batter totals | “A wide adds a team extra but does not advance the legal-ball count. Over notation is quotient and remainder, not decimal arithmetic.” | Make domain model correct; identify |
| Model | Event → Scorer → Scorecard → observers | “Only the scorer accepts events; observers display committed state.” | Single authority; trace |
| Success | E1 accepted at sequence 1 | “I validate the event, reduce it into the next snapshot, record it, then notify after commit.” | Correct ordering; retry |
| Duplicate | Same ID versus same sequence | “ID tells me whether this exact event already ran. Sequence tells me whether it is the next event. I need both.” | Different concerns; failure |
| Failure | E3 before E2 | “I reject or buffer the gap outside the reducer. Scoring ahead changes strike and later interpretation.” | Preserve ordered meaning; code |
| Code | identity → sequence → validate → reduce → save | “The reducer is pure, and replay returns the historical recorded result, not necessarily today's latest score.” | Explain API semantics; defend |
| Close | Observer error and revision arrow | “A subscriber failure does not undo scoring. A correction creates a revision and recomputes all dependent projections.” | Observer versus accounting authority; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  participant Feed
  participant Scorer
  participant Scorecard
  participant Observer
  Feed->>Scorer: E1 sequence 1
  Scorer->>Scorer: validate identity, order and delivery
  Scorer->>Scorecard: pure reduction
  Scorecard-->>Scorer: next snapshot
  Scorer->>Scorer: commit event and version
  Scorer-->>Observer: versioned snapshot after commit
  Feed->>Scorer: duplicate E1
  Scorer-->>Feed: saved result without rescoring
  Feed->>Scorer: E3 before E2
  Scorer-->>Feed: sequence gap without mutation
```

Example events: legal dot, wide worth one extra, legal four, legal single, legal dot, legal two, legal dot. Seven events yield six legal balls, team total 8, aggregate batter runs 7 and extras 1. Display the completed over as `1.0`; the innings reducer separately handles strike and player assignment under the agreed rules.

**[MUST UNDERSTAND]** identity and sequence solve different problems. **[SHOULD BE ABLE TO CODE]** atomic acceptance and pure reduction boundary. **[OPTIONAL]** checkpoints and distributed subscriber recovery.

## Exact study order

1. **0–5 minutes:** score an over with ordinary runs, a wide, and a wicket by hand.
2. **5–10 minutes:** distinguish delivery-event count, legal-ball count, batter runs, and team runs.
3. **10–18 minutes:** draw scorer, event, scorecard, and observer.
4. **18–25 minutes:** trace an accepted event, a duplicate, and an out-of-order arrival.
5. **25–32 minutes:** implement atomic event acceptance and score reduction.
6. **32–40 minutes:** rehearse correction replay and notification failure.

## Requirements, assumptions, and invariants

For the complete scoring and interview walkthrough, see [Complete worked interview lesson](#complete-worked-interview-lesson).

- Start with one limited-overs innings, two teams, and an authoritative scoring input.
- Each delivery has an immutable event ID, innings sequence, batter runs, extras, legality, and optional wicket details.
- Team runs equal batter runs plus extras; a wide/no-ball does not increment legal-ball count.
- Six legal balls complete an over; seven or more delivery events may occur within that over.
- Display 14 legal balls as `2.2` overs, not decimal 2.333 or 2.2 arithmetic.
- Wicket metadata records dismissal type and bowler credit; not every dismissal counts as a bowler wicket.
- Process one innings in sequence; duplicate IDs with identical payloads have no second effect.
- Same ID with different payload is a conflict; a correction is a new revision, not a disguised duplicate.
- Strike rotation and innings termination are explicit rules; follow-on, rain rules, and full tournament management are excluded.

## Minimal class diagram

```mermaid
classDiagram
  class Scorer {
    -long nextSequence
    -Map accepted
    +accept(event) Scorecard
  }
  class DeliveryEvent {
    +String id
    +long sequence
    +int batterRuns
    +int extras
    +boolean legal
  }
  class Scorecard {
    -int teamRuns
    -int legalBalls
    -int wickets
    +apply(event) Scorecard
  }
  class ScoreObserver {
    +onScore(version, score)
  }
  Scorer --> DeliveryEvent
  Scorer "1" *-- "1" Scorecard
  Scorer --> ScoreObserver
```

## Incremental DRAW / SAY

1. **DRAW:** one event with separate bat runs and extras. **SAY:** “The team total and batter total are not identical projections.”
2. **DRAW:** legal-ball counter next to an event counter. **SAY:** “A wide is recorded but does not advance the over.”
3. **DRAW:** event IDs and sequence numbers. **SAY:** “Identity prevents duplicates; sequence preserves order.”
4. **DRAW:** a reducer producing a new scorecard. **SAY:** “Apply the accepted event atomically before notifying views.”
5. **DRAW:** commentary and scoreboard observers. **SAY:** “Observer failure must not undo the authoritative score.”

## Main method-call runtime

The original teaching driver accepts explicit events instead of randomly simulating match outcomes.

1. `main()` constructs an innings scorer with an empty immutable scorecard and sequence 1.
2. `Scorer.accept(E1)` validates the event, checks identity, and requires sequence 1.
3. `Scorecard.apply(E1)` produces a new score, including team runs, legal balls, and relevant player statistics.
4. The scorer records E1 and its resulting score together, then advances the expected sequence.
5. After commit, a notification dispatcher calls `ScoreObserver.onScore(version, snapshot)`.
6. A subscriber records its last version and ignores repeated notifications or requests a fresh snapshot after a gap.

**Failure flow:** E3 arrives before E2. Reject it as a sequence gap or buffer it outside the authoritative reducer; never score it ahead of E2.
When E1 is replayed with identical content, return its recorded result without changing current totals.
For a corrected wicket, retain the original audit record and replay the ordered stream with a superseding revision; do not subtract a guessed run total alone.

## Visual invariant: one delivery event updates one score state

```mermaid
flowchart LR
  Event["Delivery with match ID, event ID and sequence"] --> Validate["Validate order and deduplicate"]
  Validate --> Reduce["Apply scoring rules to authoritative state"]
  Reduce --> Commit["Commit new score and accepted event position"]
  Commit --> Publish["Publish versioned score snapshot to observers"]
```

The reducer owns scoring rules; observers display committed results. A duplicate delivery must not add runs or a legal ball again. Runs and legal-ball count are separate facts: a wide can change score without advancing the over's legal-ball count.

**Checkpoint:** two callbacks carrying the same event ID cause one score update. An out-of-order event needs a declared buffering/rejection policy, while a correction should reference prior history and be replayable rather than editing unrelated counters ad hoc.

## Original Java critical method

Excerpt inside a single-innings `Scorer`; `Saved` holds the immutable event and result, and `reduce()` is pure.
Notifications happen outside this method after commit; the example is an in-memory boundary, not crash-safe storage.

```java
synchronized Scorecard accept(DeliveryEvent event) {
    Saved prior = accepted.get(event.id());
    if (prior != null) {
        if (!prior.event().equals(event)) throw new IllegalArgumentException("ID conflict");
        return prior.result();
    }
    if (event.sequence() != nextSequence) throw new IllegalStateException("Sequence gap");
    validateDelivery(event);
    Scorecard next = reduce(score, event);
    accepted.put(event.id(), new Saved(event, next));
    score = next;
    nextSequence++;
    return next;
}
```

The replay result is the historical result for that event, not necessarily the latest score; offer a separate `currentScore()` query.
For durability, persist the event, projection version, and notification outbox in one transaction.

## Pattern decision and tradeoffs

- **Primary:** Observer for multiple score consumers, with the authoritative reducer independent of notifications.
- **Optional:** Strategy for match-format limits and event sourcing when corrections/replay are requirements.
- **Avoid:** letting several observers independently mutate shared authoritative totals with no transaction boundary.
- A single scorer per innings simplifies order; partitioning one innings across writers requires a sequencing protocol.
- Immutable snapshots cost allocations but make observer inputs stable and easier to retry.
- Full replay simplifies corrections for a small match; checkpoints improve speed but require revision-aware invalidation.

## Ready-to-speak interview presentation

> “I model each delivery as an immutable ordered event. The scorer deduplicates by ID, checks sequence, and reduces it into an authoritative score before publishing updates. Legal-ball count is separate from delivery count, and team runs are separate from batter runs. Observers receive versioned snapshots and cannot corrupt scoring. Corrections are revisions followed by replay, because wickets, strike, and player statistics cannot safely be fixed by adjusting only a total.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Score six legal balls plus a wide and show the correct over notation.
- [ ] Separate batter runs, extras, and team runs on paper.
- [ ] Draw one scorer with two observers.

### Round 2 — implementation, 25 minutes
- [ ] Test identical replay, conflicting duplicate, and a sequence gap.
- [ ] Test legal-ball accounting for wides/no-balls and a non-bowler wicket.
- [ ] Replay a corrected event and assert all affected score projections.

### Round 3 — interview, 10 minutes
- [ ] Explain why an observer exception must not roll back an accepted score.
- [ ] Compare event replay with direct total mutation.
- [ ] Explain notification version gaps and resynchronization.

## Sources and reviewed scope

- Reviewed [BallDetails](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/cricbuzz/Inning/BallDetails.java) and [BattingScoreUpdater](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/cricbuzz/ScoreUpdater/BattingScoreUpdater.java) locally at the pinned commit.
- Observed: BallDetails creates batting/bowling observers, simulates normal deliveries with random runs/wickets, and notifies them; the batting observer updates player totals and ball count.
- Other match and bowling implementations were not reviewed here. Extras, deduplication, correction replay, and durable ingestion above are original extensions; Java was not executed.

## Answered follow-ups and test oracles

1. **Why not `overs += 0.1`?** Cricket's over display is base-six notation. Store legal balls as an integer, display `balls / 6` and `balls % 6`, and never use the display value in arithmetic.
2. **Does every dismissal credit the bowler?** No. Run-outs are a simple counterexample. Store dismissal type and explicit scoring rules instead of incrementing every wicket counter together.
3. **Can a duplicate with new content be a correction?** Not implicitly. Reject identity conflicts and require a new revision linked to the original event with authorization and audit history.
4. **Why replay a corrected wicket?** It can change who bats next, strike, individual statistics and termination. Adjusting only the team total leaves dependent state inconsistent.
5. **What if a correction makes later events invalid?** Surface the conflict for authoritative correction. Replay must validate downstream events, not manufacture replacement batters or pretend all later inputs remain legal.
6. **What if an observer fails?** Retry delivery or allow snapshot resynchronization. Keep the committed authoritative score intact and version notifications.
7. **Does Observer mean asynchronous delivery?** No. It describes notification relationships. Queueing, retries and durability are separate implementation decisions.
8. **How do clients handle a version gap?** Fetch a current authoritative snapshot or a supported delta range, then resume. Guessing missing increments can double count corrected events.

**Test oracles:** seven events with one wide yield six legal balls; identical retry does not advance sequence; conflicting duplicate changes nothing; E3 before E2 is not scored; observer failure leaves the accepted version intact; correction replay updates every affected projection or reports an invalid downstream event.

**Final rehearsal:** score the seven-event over by hand, draw one authority with two observers, then explain a duplicate, a gap and a correction as three different operations.

## Complete worked interview lesson

### 1. Begin with the scorekeeper, not the scoreboard

A scorer records a delivery. The application updates team score, relevant batter/bowler statistics, legal-ball count and match state, then publishes a scorecard to several consumers. A screen is a consumer of the result, not an independent authority permitted to add runs again.

A delivery event and a legal ball are not the same unit. A wide is an event worth recording, but it does not use one of the six legal balls in an over. Likewise, a team run is not always a batter run because extras contribute to the team.

**Opening script:** “I will accept ordered, uniquely identified scoring events, reduce each accepted event into one authoritative scorecard, and notify observers only after that result is committed.”

### 2. State the supported cricket rules

| Question | Teaching boundary | Why it matters |
|---|---|---|
| Who supplies the event? | An authorized scoring source | Random simulated results are not authoritative match data |
| Which match format? | One limited-overs innings initially | Format limits should be explicit configuration |
| Are extras represented? | Separately from batter runs | Team and player totals diverge |
| Does every dismissal credit the bowler? | No | Dismissal type affects the projection |
| Are corrections permitted? | Yes, with new revision identity | A conflicting duplicate is not silently accepted |
| Are all cricket laws implemented here? | No | Complex dismissal, strike and competition rules need an explicit rules specification |

The existing source audit covers only the named delivery and batting-update files. This original event protocol is more detailed than that random demonstration and does not claim a complete cricket rules engine or fresh review of uninspected files.

### 3. Give identity, sequence and version different meanings

**Event ID** answers whether this business fact has already been accepted. It detects replay. **Sequence** answers where the event belongs within the innings. It prevents E3 being applied before E2. **Score version** identifies the published projection a consumer is viewing.

These values can coincide in a simple append-only example, but they need not remain interchangeable after revisions or checkpoint rebuilds. State their scopes, including match and innings, so identical local IDs from two innings cannot collide.

The payload must carry enough information for supported rules: batter runs, extras category/amount, legality and dismissal metadata where applicable. Validate contradictory combinations rather than accepting any arbitrary `legal` boolean as trustworthy scoring evidence.

### 4. Draw one writer and several readers

Draw DeliveryEvent entering Scorer. Put accepted IDs and expected sequence inside Scorer. Draw a pure `reduce(oldScore, event)` operation that produces a new Scorecard. Connect Scorer to two observers such as a live scoreboard and commentary feed.

Say: “Both observers receive the same committed version. Neither observer updates the authoritative score.” Add an outbox or delivery queue only if restart-safe publication is required; Observer alone can be synchronous and non-durable.

This diagram shows the primary ownership rule. Giving the batting observer and bowling observer independent authority to mutate a shared score would make an exception halfway through notification leave inconsistent totals.

### 5. Score seven events by hand

Assume no wickets and ordinary legal deliveries except the one stated wide. The wide has one extra and no additional running. Keep these assumptions narrow so the arithmetic is not confused with more complex strike laws.

| Event | Bat runs | Extras | Legal ball? | Team total | Legal balls | Overs display |
|---|---:|---:|---|---:|---:|---|
| E1 | 1 | 0 | Yes | 1 | 1 | 0.1 |
| E2 | 0 | 1 wide | No | 2 | 1 | 0.1 |
| E3 | 0 | 0 | Yes | 2 | 2 | 0.2 |
| E4 | 4 | 0 | Yes | 6 | 3 | 0.3 |
| E5 | 2 | 0 | Yes | 8 | 4 | 0.4 |
| E6 | 0 | 0 | Yes | 8 | 5 | 0.5 |
| E7 | 1 | 0 | Yes | 9 | 6 | 1.0 |

The result is nine team runs, eight batter runs, one extra, six legal balls and seven delivery events. Store legal balls as an integer. Fourteen legal balls display as `2.2`, meaning two overs and two balls, not the decimal number 2.2 used in arithmetic.

If explaining strike, separate ordinary odd-run swaps from the end-of-over swap. On the final ordinary one-run delivery, those two swaps can cancel each other. Do not generalize “odd total runs always swaps strike” to wides, dismissals or all exceptional deliveries without the appropriate rules.

### 6. Read `accept` in its actual order

The first lookup is by event identity. If an identical event was accepted earlier, return its recorded historical result. Looking at sequence first would incorrectly reject legitimate replays merely because the current expected sequence has advanced.

If the ID exists with a different payload, reject it. A scorer who changes a wicket needs a correction operation, not an exception to duplicate handling.

For a new event, require the expected sequence, validate delivery semantics and run the pure reducer. A reducer exception must leave current score and next sequence unchanged. Only a validated new score is committed with accepted-event metadata.

The method's monitor provides one in-process innings boundary. Durable ingestion must save event, projection version and publication intent transactionally. Notifications occur outside the critical mutation path so a slow subscriber does not become the scoring transaction.

The replay result may be older than `currentScore()`. Document that distinction in the API rather than returning historical E1's result under a label claiming it is the current E7 score. The shown Java is illustrative and unexecuted.

### 7. Treat replay, gaps and correction differently

| Input situation | Correct action | Incorrect shortcut |
|---|---|---|
| E2 arrives twice with the same payload | Return E2's recorded result; no new run or ball | Increment counters twice |
| E3 arrives before E2 | Reject or buffer outside the reducer | Score E3 now and hope E2 can be added later |
| E2's payload changes under the same ID | Conflict | Treat changed content as an ordinary retry |
| Authorized revision replaces E2 | Record revision and rebuild affected state | Adjust only the displayed team total |
| Observer missed versions | Fetch snapshot or supported deltas | Guess the missing increments |

A wicket correction can change which player was on strike, who came in next, and whether the innings had ended. Replaying later events may reveal that they no longer make sense. Surface that conflict to the authoritative scorer rather than inventing replacement batters or silently discarding evidence.

### 8. Explain projection recovery and performance

For a small innings, rebuilding from accepted events is straightforward. Larger histories can use checkpoints, but a correction before a checkpoint invalidates projections derived from that old history. A checkpoint must identify the event/revision state it represents.

Immutable Scorecards make observer inputs stable. A consumer that stores the greatest accepted version can ignore repeated delivery of the same snapshot. If corrections can rebuild a score, publish a new monotonic projection version rather than asking clients to guess whether a smaller run total is stale.

Use bounded queues or backpressure for slow consumers. Keeping one authoritative score does not mean storing an unbounded notification backlog in memory. Persistence and retention are explicit operational concerns, not features supplied by the Observer name.

### 9. Practice and close

Start with the seven-event table, then replay E2: the answer must remain nine runs and six legal balls after all events. Deliver E3 first to an empty scorer: sequence remains 1. Throw from an observer after E7: the committed score remains nine.

For dismissal tests, record one supported run-out case and verify it does not blindly add a bowler wicket. Keep complex dismissal law and strike handling within the declared supported subset; the small event class alone does not make those rules correct.

**Closing script:** “I separated event identity, innings ordering and score publication. The legal-ball counter explains why seven events can make one over. The scorer is the only writer, observers consume committed versions, and corrections replay dependent state rather than patch one counter. I would test duplicates, gaps and revisions as distinct operations before adding match-format extensions.”

**Ready to move on:** derive the nine-run score without decimal-over arithmetic, and explain why a corrected wicket may invalidate later events rather than merely change one number.