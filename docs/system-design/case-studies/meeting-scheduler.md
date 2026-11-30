---
title: Meeting Scheduler
description: Reserve room intervals atomically and separate room ownership, invitations, and notifications.
---

# Meeting Scheduler

The core operation is claiming a room interval; finding a free room and sending invitations are separate steps.
**Model provenance:** the diagram, interval protocol, and Java excerpt are original pedagogical models, not exact repository UML.

## BEGINNER START HERE

**First reading:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Separate room claim, attendee response and notification |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Define time, capacity and conflict policy |
| 3. Objects | [Objects and drawing order](#objects-and-drawing-order) | Identify the calendar's atomic boundary |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw scheduler, calendar, meeting and notifier |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Narrate touching versus overlapping intervals |
| 6. Presentation | [Exactly how to present this](#exactly-how-to-present-this) | Give the full scheduling script |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace conflict and post-commit mail failure |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain overlap, capacity and replay checks |
| 9. Decisions | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Defend a simple calendar before optimization |
| 10. Practice | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Handle cancellation, reschedule and local time |

Stages 1–8 are **MUST LEARN FIRST**. Recurring series, hard participant conflicts and cross-calendar transactions are **LEARN AFTER THE BASICS**.

## Problem and source boundary

Finding an empty room is a query; reserving it is an atomic change. An attendee declining is a response; it is not a cancellation of the organizer's room booking. Sending an invitation is delivery of information; it is not the booking's commit point.

No Meeting Scheduler PDF was supplied. The narrow pinned review below covered scheduling orchestration and a map-based Calendar, not the underlying interval comparison classes. UTC normalization, no-overlap atomicity and reliable notification delivery here are original improvements, not verified source guarantees.

**[SAY THIS]** “I will design one non-recurring meeting, with room availability enforced and participant conflicts treated as warnings. If participants must also be exclusively reserved, that widens the transaction.”

## Objects and drawing order

The existing four-box diagram is the **[RECOMMENDED] FIRST DIAGRAM**. Add participant calendars only after deciding whether conflicts are warnings or hard constraints.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Meeting: ID, start/end, organizer, responses | “The meeting is the shared event; each attendee has an independent response.” | Event versus response visible; add room |
| 2 | RoomCalendar: capacity, activeMeetings, book/release | “The room calendar owns its no-overlap invariant.” | Atomic resource owner; add coordinator |
| 3 | Scheduler: schedule, cancel | “The scheduler finds candidates, validates permissions and asks a calendar to claim one.” | Search versus reservation; add notifier |
| 4 | NotificationPort: invite/cancel with event IDs | “Delivery is retried independently after the meeting is committed.” | Side effects isolated; add timeline |
| 5 | [10,11) and [11,12), plus crossing interval | “Strict overlap comparisons allow adjacency under the declared policy.” | Predicate visible; trace failure |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Organizer → time → room → invitations | “I support scheduling, responses and cancellation for a non-recurring meeting.” | Scope; clarify |
| Clarify | UTC interval, display zone, headcount | “I count distinct physical attendees including the organizer once. Participant clashes are warnings in this version.” | Define conflict boundary; model |
| Identify | Scheduler, RoomCalendar, Meeting | “The calendar owns availability changes; scheduler orchestrates but cannot promise a room from search alone.” | Owner before pattern; success |
| Trace | candidate → book → commit → notify | “I recheck overlap and insert atomically, then send invitations after persistence.” | Prevent race and premature mail; failure |
| Failure | Two organizers choose one room | “Only one booking commits. The loser can try another candidate without sending an invitation for the rejected room.” | Explain contention; delivery |
| Delivery | Mail failure after booking | “The booking remains active with pending delivery. A mail retry must not create a second meeting.” | Separate state from notification; code |
| Code | Strict interval comparisons and sameRequest | “Adjacent endpoints are allowed. Same-ID retries return the recorded result only when the entire scheduling payload matches.” | Precise semantics; defend |
| Close | New interval and old interval in one transaction | “A failed reschedule preserves the old room. Recurrence is deferred because local-zone rules and exceptions need their own model.” | Preserve resource ownership; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor OrganizerA
  actor OrganizerB
  participant Scheduler
  participant RoomCalendar
  participant Notifications
  OrganizerA->>Scheduler: schedule 10:00 to 11:00
  Scheduler->>RoomCalendar: atomic check and book M1
  RoomCalendar-->>Scheduler: committed M1
  Scheduler->>Notifications: invite for M1 after commit
  Notifications-->>Scheduler: delivery failed, retry pending
  OrganizerB->>Scheduler: schedule same interval
  Scheduler->>RoomCalendar: recheck availability
  RoomCalendar-->>OrganizerB: conflict, no invitation
  OrganizerA->>Scheduler: attendee declines
  Scheduler->>Scheduler: update response, retain room claim
```

For an existing [10:00,11:00) meeting, [11:00,12:00) is allowed, [10:30,11:30) conflicts, and [09:00,12:00) conflicts by containment. If the organizer is already among four distinct physical attendees, capacity required is four, not five. A declared cleaning buffer would change the effective blocked interval and its tests.

**[MUST UNDERSTAND]** response, booking status and notification status differ. **[SHOULD BE ABLE TO CODE]** validated atomic check-and-insert. **[OPTIONAL]** interval indexes, series expansion and multi-calendar conflict enforcement.

## Exact study order

1. **0–5 minutes:** narrate organizer → time → participants → room → invitations.
2. **5–10 minutes:** choose interval boundaries, capacity counting, and participant conflict policy.
3. **10–18 minutes:** draw scheduler, room calendar, meeting, and notification port.
4. **18–25 minutes:** trace competing bookings and an adjacent meeting.
5. **25–32 minutes:** implement atomic room-calendar conflict detection and insertion.
6. **32–40 minutes:** rehearse time zones, cancellation, rescheduling, and notification retries.

## Requirements, assumptions, and invariants

Read [Complete worked interview lesson](#complete-worked-interview-lesson) for the longer room, participant and notification walkthrough.

- Schedule one non-recurring meeting with an organizer, distinct attendees, room, and interval.
- Convert user-local date/time plus zone to UTC instants; reject nonexistent or unresolved ambiguous local times.
- Store the presentation zone separately so invitations display the intended local time.
- Use half-open intervals `[start, end)` with start before end; back-to-back meetings are allowed.
- Count distinct physical attendees including the organizer exactly once when checking room capacity.
- No active meetings in one room may overlap; availability search alone does not reserve anything.
- In this initial policy, participant calendar conflicts are warnings, not room-booking rejection conditions.
- Invitation responses (`PENDING`, `ACCEPTED`, `DECLINED`) are distinct from meeting status (`ACTIVE`, `CANCELLED`).
- A declined invitation does not automatically cancel the organizer's meeting or release its room.
- Cancellation is idempotent and removes/marks the meeting across room and participant views, regardless of acceptance.

## Minimal class diagram

```mermaid
classDiagram
  class Scheduler {
    -List rooms
    +schedule(request) Meeting
    +cancel(meetingId)
  }
  class RoomCalendar {
    -int capacity
    -List activeMeetings
    +book(meeting)
    +release(meetingId)
  }
  class Meeting {
    +String id
    +Instant start
    +Instant end
    +Status status
    +Map responses
  }
  class NotificationPort {
    +invite(eventId, meeting)
    +cancel(eventId, meetingId)
  }
  Scheduler --> RoomCalendar
  RoomCalendar "1" *-- "*" Meeting
  Scheduler --> NotificationPort
```

## Incremental DRAW / SAY

1. **DRAW:** room timeline with 10:00–11:00 and 11:00–12:00. **SAY:** “Touching endpoints are not overlap under this policy.”
2. **DRAW:** attendee set plus organizer. **SAY:** “Capacity uses distinct people, not a blindly incremented list size.”
3. **DRAW:** `RoomCalendar.book()` around check-and-insert. **SAY:** “The calendar owns the no-overlap invariant.”
4. **DRAW:** responses beside, not inside, room occupancy. **SAY:** “Declining an invitation does not unbook the room.”
5. **DRAW:** notifications after commit. **SAY:** “A mail failure retries delivery; it does not erase the reservation.”

## Main method-call runtime

This original teaching flow makes persistence and notification ordering explicit beyond the reviewed sample.

1. `main()` creates rooms and calls `Scheduler.schedule()` with a normalized interval and attendee IDs.
2. The scheduler validates membership, organizer permissions, interval, and distinct physical headcount.
3. `findCandidates()` filters capacity and current availability, producing advisory candidates.
4. `RoomCalendar.book()` atomically rechecks overlap and records an active meeting on one candidate.
5. Persist the meeting, participant-view updates, and an invitation outbox record in the transaction boundary.
6. A dispatcher calls `NotificationPort.invite()`; each delivery uses a stable event ID for retry handling.
7. `respond(meetingId, userId, ACCEPTED)` updates only that participant's response.

**Failure flow:** two organizers select the same room and interval from a stale availability result.
Only one atomic booking succeeds. The other retries a different candidate or reports no availability without sending invitations.
If email fails after commit, keep the room booking and retry notification; show pending delivery rather than claiming the meeting failed.
Cancellation commits a status change and release once, then notifies all invitees, including those still pending or declined.

## Visual invariant: availability is not a booking

![Time-axis comparison of adjacent and overlapping bookings for one room, with included starts and excluded ends.](/img/concepts/half-open-bookings.svg)

The picture concerns one room and compares alternative requests against the same existing booking. A room can be reused at the exact previous end time under the half-open contract. If setup time is required, include that time in the reserved interval. The picture establishes the predicate; only an atomic check-and-insert establishes the booking under concurrency.

```mermaid
flowchart LR
  Search["Two callers see the same free room interval"] --> First["Caller A atomically checks and books"]
  First --> Second["Caller B rechecks at commit"]
  Second --> Reject["Overlap now exists: B is rejected"]
  First --> Notify["Deliver invitations after committed booking"]
```

The authoritative overlap decision and insertion must share one protected boundary for the room. Invitations are downstream effects: notification failure does not mean the room was never booked. Half-open intervals permit a new meeting to start exactly when the previous one ends.

**Checkpoint:** concurrent overlapping requests produce at most one successful booking. A repeated request should reuse its booking identity rather than allocate a second room reservation or resend uncontrolled duplicate invitations.

## Original Java critical method

Excerpt inside one `RoomCalendar`; meeting IDs and intervals are immutable, and every calendar mutation uses this monitor.
`sameRequest()` compares the full scheduling payload so same-ID conflicting retries cannot silently succeed.

```java
synchronized void book(Meeting meeting) {
    if (!meeting.start().isBefore(meeting.end())
            || meeting.headcount() > capacity || meeting.headcount() <= 0) {
        throw new IllegalArgumentException("Invalid interval or capacity");
    }
    Meeting prior = byId.get(meeting.id());
    if (prior != null) {
        if (!prior.sameRequest(meeting)) throw new IllegalArgumentException("ID conflict");
        return;
    }
    boolean overlap = activeMeetings.stream().anyMatch(existing ->
        meeting.start().isBefore(existing.end())
            && existing.start().isBefore(meeting.end()));
    if (overlap) throw new IllegalStateException("Room unavailable");
    byId.put(meeting.id(), meeting);
    activeMeetings.add(meeting);
}
```

Retain terminal IDs in `byId` for replay detection; cancellation removes only the active occupancy and records canceled status.
A database version requires transactional interval exclusion or serialized room writes; JVM synchronization cannot coordinate independent instances.

## Pattern decision and tradeoffs

- **Primary:** encapsulated calendar aggregate with a repository transaction boundary; no behavioral pattern is required for basic overlap detection.
- **Optional:** Strategy for room selection and Observer/outbox delivery for invitations and updates.
- **Avoid:** Singleton calendars, sending invitations before reservation succeeds, or storing only local wall-clock times.
- A linear scan is sufficient for a small calendar; ordered indexes or interval trees help larger workloads but do not replace write atomicity.
- Treat participant conflicts as a configurable policy; hard conflicts require atomic checks across several calendars and a deadlock-safe locking order.
- Rescheduling should reserve the new slot and release the old within one transaction when possible; a failed move must preserve the old booking.
- Recurrence is a series with exceptions and time-zone rules, not merely copying one UTC interval every 24 hours.

## Ready-to-speak interview presentation

> “I separate finding a room from claiming its interval. The room calendar atomically checks half-open overlap and inserts a meeting, counting the organizer among distinct attendees. Participant responses do not control room ownership. Invitations are emitted after commit and can retry independently. Cancellation releases once and updates every invitee view. I store instants plus the intended zone, and I explicitly defer recurring-series rules until the basic lifecycle is correct.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw adjacent, nested, and partially overlapping meetings.
- [ ] Count an organizer who is already in the attendee list exactly once.
- [ ] Explain why a decline does not release the room.

### Round 2 — implementation, 25 minutes
- [ ] Test invalid intervals, insufficient capacity, and concurrent identical-slot requests.
- [ ] Test duplicate scheduling IDs, repeated cancellation, and notification failure.
- [ ] Test ambiguous/nonexistent local times at daylight-saving boundaries with an explicit resolution policy.

### Round 3 — interview, 10 minutes
- [ ] Explain a reschedule that fails without losing the original room.
- [ ] Compare soft participant warnings with hard calendar constraints.
- [ ] Describe why recurrence needs local-zone semantics and exception records.

## Sources and reviewed scope

- Reviewed [MeetingScheduler](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/meetingscheduler/MeetingScheduler.java) and [Calendar](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/meetingscheduler/Calendar.java) locally at the pinned commit.
- Observed: the scheduler finds a room, creates a meeting, updates calendars, sends notifications, and simulates accepted responses; Calendar stores meetings in a map keyed by TimeInterval.
- MeetingRoom and TimeInterval implementations were not reviewed here, so their overlap/equality semantics are not verified. Atomicity, time-zone handling, and outbox delivery above are original extensions; Java was not executed.

## Answered follow-ups and test oracles

1. **Why half-open intervals?** They allow back-to-back bookings with a precise overlap predicate. If setup time is required, reserve an explicit buffer instead of quietly changing comparisons.
2. **Why retain a presentation zone with instants?** The instant orders events globally, while the zone records the intended local presentation and is essential for later recurrence semantics.
3. **What if a local time occurs twice or not at all?** Validate against the zone rules. Require a disambiguating offset/choice for repeated times and reject or explicitly resolve nonexistent times; do not silently guess.
4. **How do hard attendee conflicts change the design?** Room plus participant calendars become a wider atomic claim. Acquire shared resources in stable order or use a transaction that validates all constraints together.
5. **How do you reschedule safely?** Validate and claim the new slot while preserving the old booking until the change commits. Within the same room, exclude the meeting's own old interval when checking the proposed replacement.
6. **Can any attendee cancel the room?** No. Check organizer/delegate authorization. A decline changes only that attendee's response unless an explicit product rule says otherwise.
7. **Who receives cancellation?** All original invitees, not only those who accepted. Pending or declined calendars and notifications still need the canceled status.
8. **Why not repeat a UTC interval every week?** A recurring 9 AM local meeting can change UTC offset across daylight-saving transitions. Store a series rule in its local zone with exceptions.

**Test oracles:** adjacency succeeds, containment conflicts, organizer is counted once, simultaneous claims cannot overlap, identical retries do not reinvite as a new meeting, mail failure preserves the booking, failed reschedule retains the original slot, and decline does not release the room.

**Final rehearsal:** draw the two timelines, separate the three statuses, trace one race and one mail failure, then discuss recurrence only as an explicit extension.

## Complete worked interview lesson

### 1. Understand the three different outcomes

An organizer requests a room and invites people. The room can be booked even while nobody has responded. An attendee can decline without cancelling the meeting. An email can fail even though the room booking succeeded. These are three independent facts: meeting lifecycle, participant response and notification delivery.

If you place them all into one status field, a failed email may accidentally look like a failed reservation or an attendee decline may free a room still needed by everyone else. The first design task is separating these meanings.

**Opening script:** “I will reserve one room for a valid time interval, then deliver invitations. Participant acceptance is separate from room ownership. I will show how a booking survives a notification failure.”

### 2. Clarify scope and time semantics

| Question | Baseline | Consequence |
|---|---|---|
| Are participant conflicts hard errors? | Warnings initially | Only the room is atomically claimed |
| Does capacity include the organizer? | Yes, once | Deduplicate physical attendee IDs before counting |
| Are intervals adjacent or overlapping at equal endpoints? | Adjacent | Use half-open intervals |
| Who can cancel? | Organizer or authorized delegate | Response permission is not cancellation permission |
| What time does the user submit? | Local time with zone, normalized to an instant | Resolve ambiguity before scheduling |
| Are recurring meetings in the first version? | No | Add series and exception semantics separately |

For example, with organizer A and attendee list `[A, B, B, C]`, the physical headcount is three, not five. A room of capacity three is sufficient under this exercise's all-in-person assumption. Mixed remote/in-person attendance needs an explicit attendance-mode field rather than counting every invitee as a seat.

### 3. Make responsibility boundaries visible

Scheduler validates the request, authorization and candidate selection. RoomCalendar owns the active room intervals and the check-and-insert boundary. Meeting owns identity, planned interval, status and participant responses. NotificationPort sends committed event messages but cannot grant room ownership.

The scheduler's room search is a convenience, not a reservation. It can return several candidates ordered by capacity or location. Each candidate must still accept an authoritative booking attempt because other organizers may have booked since the search.

The existing source section reports a bounded static review of Scheduler and Calendar. No supplied Meeting Scheduler PDF exists in the catalog. The timezone, replay and outbox protocol here is an original teaching extension, not an invented PDF requirement.

### 4. Draw while telling the story

Draw RoomCalendar with an existing 10:00-11:00 interval. Add a proposed 11:00-12:00 interval touching its end. Say: “There is no shared instant under half-open boundaries.” Then draw 10:30-11:30 across it and say: “Both strict start-before-other-end comparisons are true.”

Add Meeting beside the timeline, with separate `status` and `responses`. Connect Scheduler to the calendar, then add NotificationPort after a labelled commit point. Say: “The invitation is a consequence of a booked meeting, not proof that a room was acquired.”

Stop here for the first diagram. An enterprise directory, external email gateway, video-conference platform and recurrence engine can be added later when their responsibilities become requirements.

### 5. Trace a booking and its race

At 08:00, organizers A and B both search for room R for 10:00-11:00. A's `book` call enters the room boundary first and creates M1. B's call must check the now-current intervals, see M1, and reject or try another room. B must not send invitations for a room it did not acquire.

After M1 commits, its invitation event is delivered. If the email provider times out, M1 remains ACTIVE and the room stays reserved. Delivery status becomes pending or unknown and is retried using the event identity. The user should see the persisted meeting rather than be encouraged to schedule a duplicate.

Later C declines. Update C's response only. If A cancels, transition M1 to CANCELLED, release its active room interval once, retain its identity for replay, and notify all original invitees, including pending or declined participants.

### 6. Read the Java method in order

The service normalizes time, validates required fields and computes distinct headcount before the excerpt. `book` then rejects invalid interval order, nonpositive headcount or headcount above capacity. Equality with capacity is valid.

Look up `byId` before creating anything new. An existing ID with the same immutable scheduling payload is a replay. An existing ID with different room, time or participant data is a conflict, not an update request.

The overlap scan and insertion share the same room monitor. Replacing `HashMap` with `ConcurrentHashMap` alone would not protect the compound scan-and-insert operation. Every cancellation and reschedule writer must use the same room ownership boundary.

`byId` is the identity/history index; `activeMeetings` is the capacity index. Cancellation removes active occupancy but retains the terminal identity. This is why replaying a cancelled booking ID must not resurrect the room claim. The caller should return the existing cancelled outcome, not describe the void replay return as a new successful booking.

The two collection writes are a simplified in-memory operation with no external callbacks. Durable storage must commit identity, occupancy and notification intent together or provide explicit recovery. The monitor is not a disk transaction, and the example has not been compiled or executed.

### 7. Handle rescheduling without losing the original

Suppose M1 owns 10:00-11:00 and the organizer requests 11:00-12:00. A naive implementation cancels M1 first and then attempts the new booking. If another meeting already owns the new slot, the organizer loses both the desired slot and the original one.

Instead, validate the replacement while preserving the old claim. In the same room, exclude only M1's own old interval when checking its proposed replacement; other meetings still conflict normally. Publish the replacement and corresponding update event atomically. If validation fails, M1 remains unchanged.

Across rooms, the operation owns two resources. Use one database transaction or a consistent resource ordering with a well-defined rollback/recovery contract. Taking room locks in caller-specified order invites deadlock when another request moves in the opposite direction.

### 8. Make timezone questions concrete

An instant establishes ordering. A zone records the user's intended wall-clock context. A local time can be nonexistent during a daylight-saving jump or ambiguous when clocks move back. Require explicit disambiguation or a documented resolution policy rather than silently accepting whichever offset a library chooses by default.

Recurrence adds a different rule: “every Monday at 09:00 in this zone” does not always mean adding exactly 168 hours to a UTC timestamp. A series needs local schedule rules, zone, end conditions and exception records. This is why recurrence is not a for-loop that copies the first interval forever.

### 9. Practice failures and finish the presentation

| Test | Expected result |
|---|---|
| Room capacity three; physical IDs A, A, B, C | Three people, booking permitted if time is free |
| Existing 10:00-11:00; request 11:00-12:00 | Allowed |
| Existing 10:00-11:00; request 09:00-12:00 | Rejected as enclosing overlap |
| Same ID and same payload retries | Existing outcome, not a second meeting |
| Same ID with changed interval | Explicit conflict |
| Attendee declines | Room remains booked |
| Invitation fails | Meeting remains committed; delivery retries |
| Reschedule cannot claim new interval | Old booking remains intact |

**“Why not Observer alone?”** “Observer separates listeners, but an in-memory callback can be lost during a crash. If delivery must survive restart, persist event intent and retry it. The pattern name does not supply durability.”

**“How do hard attendee conflicts change the design?”** “Then the claim spans room and participant calendars. I must validate and commit them together, with a deadlock-safe ordering or transaction. That is a wider invariant than the baseline room-only booking.”

**Closing script:** “I separate room capacity from participant acceptance and delivery state. The room calendar atomically checks half-open overlap; scheduling identities make retries meaningful; notifications follow commit. Cancellation and rescheduling preserve ownership rules, and time normalization happens before comparison. I would add recurrence only after these basic operations are reliable.”

**Ready to move on:** count the deduplicated attendee example, derive overlap, and explain why a cancelled request ID cannot create a new booking on replay.