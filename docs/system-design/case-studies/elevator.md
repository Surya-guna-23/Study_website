---
title: Elevator
description: Separate assignment, stop scheduling, and safe car transitions in an interview simulation.
---

# Elevator

Design a simulation that assigns hall calls to cars and executes each car's stops.
**Model provenance:** this is an original pedagogical model, not exact repository UML and not a production or safety-certified elevator controller.

## BEGINNER START HERE

**Read first:** [Problem and source interpretation](#problem-and-source-interpretation). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / ready to move on |
|---|---|---|
| 1. Problem | [Problem and source interpretation](#problem-and-source-interpretation) | Distinguish calling a lift from choosing a destination |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | Name bounds, doors, faults and duplicate-call rules |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Assign each decision to one owner |
| 4. Minimum diagram | [Minimal class diagram](#minimal-class-diagram) | Draw scheduler, controller, car, policy |
| 5. Drawing | [Objects and drawing order](#objects-and-drawing-order) | Explain hall/internal paths while drawing |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Present assumptions before algorithms |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace assignment and rejected assignment |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain every movement guard |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Separate selection Strategy from stop order |
| 10. Follow-ups | [Answered follow-ups](#answered-follow-ups) | Defend fairness and simulation boundaries |

**MUST LEARN FIRST:** stages 1–8. **LEARN AFTER THE BASICS:** fairness, concurrency across car controllers, hardware faults and stages 9–10.

## Problem and source interpretation

A hall call supplies a floor and desired direction, not a final destination. The scheduler chooses a car. Once the passenger is inside, an internal button chooses a destination for that same car. Its controller chooses when to visit that stop. These are two decisions and two different request paths.

**Full PDF text read on 2026-11-30: 13 pages.** Pages 1–3 establish those paths, idle/wakeup behavior, selection strategies and SCAN versus LOOK. Pages 4–12 include Java text for cars, controllers, scheduler and dispatchers. UML images were not visually verified. Reading printed Java is not compilation or safety certification.

| Source observation | Interview interpretation |
|---|---|
| PDF SCAN reaches the end, LOOK reverses when no work remains in that direction | Draw pending stops, not only a direction arrow |
| Two priority queues order UP ascending and DOWN descending | Queue order alone does not guarantee fairness under ongoing arrivals |
| Printed controller classifies stops against `nextFloorStoppage` | Do not equate this automatically with a complete live LOOK implementation |
| Printed nearest policy uses next stop/direction and falls back to idle, then first car | “Nearest” is the example's heuristic, not a proof of minimum waiting time |
| Printed `InternalDispatcher` is a Singleton | The source uses it, but the interview model can inject the known controller directly |

The PDF car moves through a loop and prints floors. Our one-tick asynchronous simulation is an intentional teaching alternative, with movement-pending and service guards made explicit.

## Objects and drawing order

The four-box diagram below is the **[RECOMMENDED] FIRST DIAGRAM**. Add buttons/dispatchers, Building and Floor only after the two request paths are understood.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Car: floor, doorClosed, inService | “Car represents observed physical state, not the building's assignment algorithm.” | One car visible; add its controller |
| 2 | Controller: stops, direction, submit, tick | “This controller owns this car's requests and movement lifecycle.” | Stop owner visible; add a second car |
| 3 | Scheduler: controllers, assign | “Hall calls need a building-level decision about which car should respond.” | Assignment boundary visible; add policy |
| 4 | SelectionPolicy: choose | “Nearest-compatible and least-busy can vary without changing a movement guard.” | Strategy has a concrete reason; add request arrows |
| 5 | Hall → Scheduler; Internal → known Controller | “An internal passenger cannot be delivered by another car's queue.” | Both paths complete; trace one request |

**Responsibility test:** a policy may rank candidates; it must not open doors. A controller may reject an unsafe command; it must not assume a stale scheduler snapshot is authoritative.

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Show two cars and floors | “I will model a simulation of hall-call assignment and each car's stop execution.” | Bound the task; clarify hardware assumptions |
| Clarify | Note floors 0–9, service status | “Are capacity and faults simulated? I will reject invalid floors and avoid movement with an open door or fault, but this is not production safety software.” | Avoid unsupported guarantees; identify owners |
| Identify | Add Car and Controller pairs | “One controller owns each car's pending stops. It receives internal destinations directly.” | Establish local ownership; add scheduler |
| Select | Add Scheduler and SelectionPolicy | “External calls use a replaceable selection rule. Assignment and stop ordering are independent.” | Justify Strategy; trace runtime |
| Trace | 3 UP → assigned car → pickup → 7 | “The hall call asks for pickup at three. Only after boarding does destination seven enter that car's queue.” | No destination invented at hall call; show guards |
| Failure | Cross out acceptance for a faulted car | “The chosen car may fail before acceptance. I retry an unserved hall call elsewhere, not an onboard passenger's internal request.” | Explain stale decisions; code tick |
| Code | Underline pending movement and door guards | “A command is not arrival. I wait for an acknowledgement before updating floor or issuing another movement step.” | State consistency; discuss algorithms |
| Close | Mark aging on pending calls | “Directional sweeps reduce travel but need fairness limits. I will test request order and guards with deterministic events before optimizing assignment.” | Trade-offs grounded in tests; invite questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Rider
  participant Scheduler
  participant SelectionPolicy
  participant Controller
  participant Car
  Rider->>Scheduler: hall call at 3 going UP
  Scheduler->>SelectionPolicy: choose eligible car
  SelectionPolicy-->>Scheduler: candidate controller
  Scheduler->>Controller: submit(3)
  alt controller accepts
    Controller->>Car: guarded movement command
    Car-->>Controller: arrival acknowledgement
    Controller->>Car: open door at 3
    Rider->>Controller: internal destination 7
  else car no longer available
    Controller-->>Scheduler: rejected assignment
    Scheduler->>SelectionPolicy: choose another eligible car
  end
```

**Ordering example:** a car at floor 2 travels UP with pending stops 3, 6 and a later DOWN-side stop 1. A simple LOOK-style sweep serves 3 then 6, reverses, then serves 1; it does not travel to floor 9 just because 9 exists. If UP requests keep arriving, an aging or bounded-sweep rule must stop floor 1 from waiting indefinitely. This trace explains a policy, not a claim about the exact source loop under every concurrent arrival.

**[MUST UNDERSTAND]** requested target, next commanded step and acknowledged floor are distinct. **[SHOULD BE ABLE TO CODE]** tick guards and event transitions. **[OPTIONAL]** separate threads, detailed dispatchers, predictive ETA.

## Exact study order

1. **0–5 minutes:** distinguish a hall call `(floor, direction)` from an in-car destination.
2. **5–10 minutes:** agree on floor bounds, capacity assumptions, and service status.
3. **10–18 minutes:** draw scheduler, controller, car, and selection policy.
4. **18–25 minutes:** trace a hall call followed by an internal destination.
5. **25–32 minutes:** implement the guarded movement decision and test door-open rejection.
6. **32–40 minutes:** explain fairness, failure reassignments, and the pattern choice.

## Requirements, assumptions, and invariants

Read [Complete worked interview lesson](#complete-worked-interview-lesson) for the full assignment, movement and event-ordering explanation.

- A building has floors 0–9 and two cars; hall calls include UP or DOWN.
- Internal requests belong to the car carrying the passenger; do not reassign them to another car.
- Simulate movement one floor per tick, with arrival acknowledgement separate from command issuance.
- Door, overload, and service-state readings are supplied by a trusted simulation adapter.
- A car must not begin movement with an open door, overload, or out-of-service status.
- Destination floors must be in bounds; duplicate pending stops are coalesced.
- Scheduler chooses a car; each controller chooses its own next stop. These are different decisions.
- Emergency hardware behavior and real-time guarantees are explicitly outside this interview simulation.

## Minimal class diagram

```mermaid
classDiagram
  class Scheduler {
    -List controllers
    +assign(floor, direction)
  }
  class SelectionPolicy {
    +choose(controllers, request) Controller
  }
  class Controller {
    -SortedSet stops
    -Direction direction
    +submit(floor)
    +tick()
  }
  class Car {
    -int floor
    -boolean doorClosed
    -boolean inService
    +commandStep(direction)
  }
  Scheduler --> SelectionPolicy
  Scheduler --> Controller
  Controller "1" *-- "1" Car
```

## Incremental DRAW / SAY

1. **DRAW:** a floor button and two car boxes. **SAY:** “A hall request has no car until assignment.”
2. **DRAW:** `Scheduler → SelectionPolicy`. **SAY:** “Assignment policy can change without altering movement.”
3. **DRAW:** a stop set inside each controller. **SAY:** “Internal calls bypass assignment and enter this queue.”
4. **DRAW:** door and service guards before movement. **SAY:** “Scheduling preference cannot override these guards.”
5. **DRAW:** a direction arrow and waiting-age annotation. **SAY:** “A sweep policy needs a starvation rule.”

## Main method-call runtime

This is the teaching driver's flow; method names below need not match repository APIs.

1. `main()` constructs two `Car` objects, their controllers, and a nearest-compatible selection policy.
2. `HallButton.press(3, UP)` calls `Scheduler.assign()`.
3. `SelectionPolicy.choose()` filters out unavailable cars and picks a candidate using current snapshots.
4. `Controller.submit(3)` validates the floor and inserts a deduplicated stop.
5. `Controller.tick()` chooses a stop, checks guards, and issues one movement command.
6. Arrival acknowledgement updates the floor; at the target, the controller stops and opens the door.
7. `InternalButton.press(7)` submits directly to that same controller.

**Failure flow:** the selected car goes out of service before accepting a hall call.
Its controller rejects the assignment; the scheduler retries another eligible car using the same request ID.
An already-boarded passenger's internal call is not blindly reassigned; the simulation enters an explicit fault state.

## Visual invariant: movement and door state agree

```mermaid
stateDiagram-v2
  [*] --> IdleClosed
  IdleClosed --> Moving: assigned stop and safety interlocks satisfied
  Moving --> StoppedClosed: arrival confirmed
  StoppedClosed --> DoorOpen: open command allowed
  DoorOpen --> IdleClosed: close confirmed
  IdleClosed --> OutOfService: fault
  Moving --> OutOfService: fault handled by safety controller
  DoorOpen --> OutOfService: fault
```

Assignment policy chooses a car; the car controller decides whether an action is currently legal. A software stop queue does not implement real hardware safety. This conceptual state model assumes a separate safety controller and deliberately forbids a direct DoorOpen-to-Moving transition.

**Checkpoint:** a close-door command is not the same event as confirmed door closure. Do not begin motion merely because a command was sent, and define recovery before returning a faulty car to scheduling.

## Original Java critical method

Excerpt inside `Controller`; execute all car events on one event loop so guard reads and command issuance cannot race.
`nextStop()` returns an `OptionalInt`; `commandStep()` issues a command, not an instantaneous arrival.

```java
void tick() {
    if (!car.inService() || !car.doorClosed() || car.overloaded()) return;
    if (car.movementPending()) return;
    OptionalInt target = nextStop();
    if (target.isEmpty()) return;
    int floor = target.getAsInt();
    if (floor == car.floor()) {
        stops.remove(floor);
        car.openDoor();
        return;
    }
    int step = Integer.compare(floor, car.floor());
    car.commandStep(step); // Arrival event updates floor later.
}
```

The simulation adapter marks a movement command pending before returning; a second tick cannot issue another step.
Real equipment requires independent hardware interlocks and a certified control design, not just this Java guard.

## Pattern decision and tradeoffs

- **Primary:** Strategy for car selection; nearest-car and least-busy policies optimize different goals.
- **Optional:** State when door, moving, idle, and fault behavior develops many event-specific transitions.
- **Avoid:** Singleton scheduler or a thread per request; neither expresses ownership or safety.
- Nearest distance is simple but ignores direction and future stops; estimated arrival time costs more to compute.
- Sweeping in one direction reduces travel, but continuous arrivals can starve the opposite queue; cap sweep duration or age requests.
- A single event loop simplifies consistency; separate car loops improve isolation but require snapshot and assignment protocols.

## Ready-to-speak interview presentation

> “I separate which car receives a hall call from which stop that car serves next. The scheduler uses a replaceable selection strategy, while each controller owns a deduplicated stop set and movement lifecycle. A tick cannot move with an open door or fault. I will first implement deterministic simulation events, then add request aging for fairness. This is an interview simulation; production elevator safety is outside the software sketch.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw hall and internal request paths in different colors.
- [ ] Trace floor 3 UP and then destination 7 on the assigned car.
- [ ] Explain why selection and stop ordering are separate decisions.

### Round 2 — implementation, 25 minutes
- [ ] Test duplicate stops, invalid floors, and a request at the current floor.
- [ ] Test open door, overload, and movement-pending guards.
- [ ] Simulate a continuous UP workload and demonstrate a bounded DOWN wait policy.

### Round 3 — interview, 10 minutes
- [ ] Compare nearest and least-busy assignment without claiming either is universally best.
- [ ] Describe a failed assignment and safe reassignment of a hall call.
- [ ] State the simulation's safety and hardware limitations explicitly.

## Sources and reviewed scope

- Reviewed [Demo](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/elevator/Demo.java) and [ElevatorController](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/elevator/ElevatorController.java) locally at the pinned commit.
- Observed: Demo constructs a scheduler with nearest selection and starts controller threads; the controller uses up/down priority queues and monitor wait/notify.
- Only those files were reviewed. The event-loop guards and fairness policy here are original extensions, not verified source behavior; Java was not executed.
- [Supplied PDF](https://drive.google.com/file/d/1MGudMSiJj2JMC75qq3o34gW2Kz-UAYPl/view?usp=drive_link): full 13-page extracted text, including printed Java, read on 2026-11-30. PDF image diagrams were not visually verified.

## Answered follow-ups

1. **Why not one priority queue?** Ascending order cannot simultaneously express descending service and a directional sweep. Separate ordered sets/queues can represent the policy, but direction changes still need explicit logic.
2. **Does a concurrent queue make the controller thread-safe?** It protects queue operations, not coordinated reads of floor, direction, target and service state. Use a defined ownership/event model or synchronize the combined state.
3. **What if the passenger presses their current floor?** Service it as a door/stop event when idle and safe, not a zero-distance movement command. During travel, the acknowledgement state determines what “current” means.
4. **Why is nearest not always fastest?** A closer car may be travelling away, full, faulted or carrying several stops. State the heuristic and use eligibility before ranking.
5. **How do duplicate hall calls work?** Coalesce matching pending floor/direction demand while retaining whether it was actually served. Deduplicating a floor forever loses later passengers.
6. **How do you shut down a worker?** Define cancellation and interruption that leave its loop. A caught interruption that simply resumes indefinite waiting is not graceful shutdown.
7. **Do we need Singleton?** No. A single configured scheduler can be injected. A Singleton does not protect compound state or make hardware safe.
8. **What tests matter most?** Never command motion with a blocked guard; never issue two steps while awaiting arrival; preserve same-car internal requests; verify bounded wait under a declared fairness policy.

**Final practice:** use one minute for hall/internal distinction, two for four boxes and request paths, one for a guarded tick, and one for fairness versus safety. The interviewer should hear why the model works, not only the words SCAN and Strategy.

## Complete worked interview lesson

### 1. Separate two questions that sound similar

A person presses UP on floor 3. The system must choose a car. After that person enters the chosen car and presses 7, the system must serve floor 7 with that same car. Selecting a car and ordering a car's stops are different decisions.

A nearest-car Strategy can choose the best eligible car for a hall call. It does not decide the entire stop order and must not override movement interlocks. A controller may receive a target while its door is still open; that target is work to remember, not immediate permission to move.

**Opening script:** “I will design a deterministic elevator simulation. The scheduler assigns hall calls, each controller owns its car's stops, and acknowledged device events control movement state. This is not production elevator safety software.”

### 2. Establish the simulation contract

| Question | Baseline answer | Consequence |
|---|---|---|
| Which floors exist? | 0 through 9 | Reject -1 and 10 before queueing |
| Can an internal destination move to another car? | No | It stays with the passenger's current controller |
| Does issuing a movement command change floor immediately? | No | Only arrival acknowledgement updates the observed floor |
| Can a car move with open doors or overload? | No | Controller guards use trusted simulation state |
| Are duplicate button presses separate stops? | Not while equivalent demand is pending | Deduplicate pending work, not all future demand forever |
| How is safety enforced in real equipment? | Independent certified controls | The Java guard is not a hardware guarantee |

At the top floor, an UP hall call is meaningless under this building model; similarly DOWN at floor 0. Validate floor/direction combinations, not just floor bounds.

### 3. Explain the class responsibilities

Scheduler owns the set of controllers and an assignment policy. It sees snapshots, filters unavailable cars, ranks candidates and asks one to accept a hall call. Because snapshots age, acceptance can still fail and must be handled.

SelectionPolicy answers which eligible car should receive new hall demand. It cannot mutate a door, report an arrival, or directly clear a stop queue. Nearest and least-busy optimize different quantities; neither is universally optimal.

Controller owns pending stops, direction and the event sequence for one car. Internal buttons call this controller directly. Car exposes observed state and a command adapter; it does not decide business assignment.

The PDF's first three extracted pages explicitly distinguish selection from directional movement and compare SCAN with LOOK. The event-loop ownership, movement-pending guard and fairness discussion here are teaching extensions rather than a claim about every upstream thread interaction.

### 4. Draw the request paths separately

On the left, draw a hall button labelled `(3, UP)` with an arrow to Scheduler, then to SelectionPolicy and the chosen Controller. On the right, draw an internal button labelled `7` with an arrow straight to that Controller.

Inside Controller, write pending stops and direction. Beside Car, write observed floor, door-closed, overloaded, in-service and movement-pending. Say: “Target, command and observation are different facts. The queue says where we want to go; the adapter confirms what happened.”

Add a guard bar before `commandStep`. Say: “A scheduling heuristic cannot bypass a blocked guard. Even the best target waits while the door is open.”

### 5. Trace one pickup with command acknowledgements

Assume car A is idle at 2, eligible and closed, and car B is idle at 8. For this simple distance comparison, a hall call at 3 selects A. The controller records stop 3.

| Event | Observed floor | Pending movement | Meaning |
|---|---:|---|---|
| Submit stop 3 | 2 | No | Work queued, not yet moved |
| Tick issues one upward step | 2 | Yes | Command sent; observed position unchanged |
| Another tick before acknowledgement | 2 | Yes | No second command |
| Arrival event confirms 3 | 3 | No | Observed position advances |
| Tick handles target 3 | 3 | No | Stop is serviced and door opening requested |
| Passenger enters and requests 7 | 3 | No | Same controller records new work |
| Close-door acknowledgement | 3 | No | Movement may proceed on a later guarded tick |

A close-door command is not sufficient; the model needs confirmed closure. Likewise, do not delete a stop because a movement command was issued. It is served at an acknowledged arrival under the controller's policy.

### 6. Explain LOOK without memorizing a name

Take a car moving UP from 2 with stops 3 and 6 ahead and stop 1 waiting in the reverse direction. A LOOK-style sweep serves 3, then 6, then reverses to 1. It does not continue to floor 9 solely because 9 is the building's upper bound. SCAN, in its classical form, travels to the end before reversing.

New requests complicate the story. If UP work keeps arriving, the reverse request may wait indefinitely unless the policy limits extension of the current sweep or ages requests. A fairness claim requires a declared bound or admission rule; “we use LOOK” alone is not a proof of bounded waiting.

The minimal `SortedSet` model coalesces destination floors. To distinguish UP versus DOWN hall demand at the same floor, retain request metadata separately or extend the stop record. Do not tell a waiting DOWN passenger that their request was served merely because the car passed while collecting UP passengers.

### 7. Read the tick method precisely

The first guard checks service, confirmed door closure and load. The next guard checks whether a movement command is already outstanding. Both must be evaluated under the same event-owner model; concurrent field reads from unrelated threads can otherwise observe a combination that never existed.

`nextStop()` is a policy query. An empty result means no movement, not a fabricated destination of zero. If the next stop equals the observed floor, handle a stop/door event rather than a zero-distance motor step.

`Integer.compare(target, current)` yields the step direction. `commandStep` must mark the command pending before control returns, so a repeated tick cannot issue another movement command. An arrival event later validates its correlation and updates the observed floor.

The excerpt assumes the adapter reliably accepts `openDoor` or raises a fault handled by the owning event loop. A fuller asynchronous door protocol needs a pending door command and retry/recovery state; do not claim removing a stop before an unacknowledged door action proves passengers boarded.

These are simulation contracts. Real equipment requires independent interlocks, certified controls and recovery procedures; the guide does not implement them. Java has not been compiled or executed here.

### 8. Handle failure and stale events

| Event | Correct simulation behavior |
|---|---|
| Chosen car becomes unavailable before accepting hall call | Reject assignment and try another eligible car using the same demand identity |
| Internal destination exists when car faults | Preserve passenger-related work and enter fault handling; do not assign it as if the passenger teleported |
| Duplicate arrival acknowledgement | Ignore an already processed command ID; do not increment floor twice |
| Arrival for an old command arrives late | Reject or reconcile against pending command identity |
| Door-open state during tick | No movement command |
| Worker shutdown requested | Exit the loop deliberately, not catch interruption and resume forever |

The short method does not implement all these adapters or request IDs. They are explicit follow-up contracts for extending the simulation, not silently assumed guarantees.

### 9. Choose patterns and present the conclusion

Strategy fits car selection because different ranking algorithms can be tested against the same snapshots. State can organize door, movement and fault behavior when the event table grows. Neither pattern grants thread safety; the event owner or synchronization boundary does that.

A thread per request is a poor starting point because several threads would compete to mutate one car's floor and direction. One event loop per car is easier to reason about; separate loops can later improve isolation, with a deliberate assignment protocol between them.

**Closing script:** “I separated hall assignment from same-car destination routing. I traced a command and its acknowledgement without pretending movement is instantaneous. Controller guards protect the simulation's legal transitions, and the queue policy decides order only within those rules. I would test duplicate events and pending commands before tuning nearest versus least-busy assignment, then make any fairness claim against an explicit workload policy.”

**Ready to move on:** reproduce the pickup table and the 3, 6, 1 sweep, and explain why a pending command must not be mistaken for an observed arrival.