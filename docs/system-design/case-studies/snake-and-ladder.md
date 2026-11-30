---
title: Snake and Ladder
description: Learn turn sequencing, jump resolution, deterministic randomness, and finish rules.
---

# Snake and Ladder

Start with a deterministic turn engine; randomness should be an input you can replace in tests.
**Model provenance:** the diagram and Java excerpt are original pedagogical models, not exact repository UML. This guide deliberately chooses an exact-finish rule different from the reviewed game.

## BEGINNER START HERE

**Read first:** [Problem and source interpretation](#problem-and-source-interpretation). **Full presentation:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Exact section to read | Learn / exit checkpoint |
|---|---|---|
| 1. Understand | [Problem and source interpretation](#problem-and-source-interpretation) | Explain position, roll and jump in one turn |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | State numbering and overshoot policy |
| 3. Responsibilities | [Objects and drawing order](#objects-and-drawing-order) | Distinguish game decisions from board arithmetic |
| 4. Minimum diagram | [Minimal class diagram](#minimal-class-diagram) | Redraw the four boxes |
| 5. Draw progressively | [Objects and drawing order](#objects-and-drawing-order) | Speak while adding each responsibility |
| 6. Present | [Exactly how to present this](#exactly-how-to-present-this) | Present the whole flow without definitions |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Contrast overshoot with invalid roll |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Implement destination without mutation |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Explain why a jump need not be a subclass |
| 10. Practice | [Answered follow-ups](#answered-follow-ups) | Answer without changing the agreed rules |

Stages 1–8 are **MUST LEARN FIRST**; stages 9–10 are **LEARN AFTER THE BASICS**. Use a ten-square example before drawing 100 cells.

## Problem and source interpretation

The game is a turn coordinator over a fixed board. The interesting design decision is not drawing a snake: it is deciding which rules belong to movement, which belong to turn order, and which inputs must be repeatable in tests.

**PDF text review, 2026-11-30:** all five pages read from the cached download. Pages 1–2 describe dice, configurable players and jumps; pages 3–4 describe Player, Board, Dice, Jump, Cell and Game. Images were not visually verified. Existing Java review scope remains listed below.

**Important ambiguity:** page 1 describes 100 cells indexed 0–99, while page 2 refers to reaching cell 100. Do not copy both into one implementation. Our teaching model uses off-board start 0, playable squares 1–100, exact finish, and no jump at 100. The inspected Game snapshot uses reach-or-pass of its final index. These are deliberately different rule sets.

**[SAY THIS]** “Before I code, I want to settle whether the finish is square 99 or 100 and whether overshooting wins. I will use a numbered 1–100 board and require exact finish unless you prefer another rule.”

## Objects and drawing order

The existing minimal diagram is the **[RECOMMENDED] FIRST DIAGRAM**. A 2D Cell matrix is an optional representation, not a requirement for movement arithmetic.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Player: ID and position | “A player stores its location, not the next roll.” | Identity and state visible; add movement rules |
| 2 | Board: finish, jumps, destination | “Board calculates where a legal roll lands and applies at most one jump.” | Pure calculation boundary; add randomness |
| 3 | Dice: roll | “I can inject scripted rolls without changing the game.” | Repeatable input visible; add orchestration |
| 4 | Game: players, turn, winner, playTurn | “Game commits the destination, decides victory and changes the player.” | One full turn owner; add relationships |
| 5 | Game references Board/Dice and ordered players | “Board does not call the dice or rotate players.” | No circular coordination; trace failure |

Use a map from jump start to endpoint when all jumps have the same operation. Introduce distinct jump types only for real differences such as an effect that skips turns. That new effect changes the contract, not merely the class name.

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Draw two tokens on a number line | “Players take turns rolling, moving and applying a jump. The first exact finish ends the game.” | State the objective; clarify rules |
| Clarify | Write start=0, finish=100 | “Does six grant another turn? Do jumps chain? I assume no to both, and an overshoot consumes a turn without moving.” | Make hidden rules testable; name state owners |
| Identify | Add the four boxes above | “Game owns turns, Board owns movement rules, Player owns position and Dice supplies input.” | Explain division of responsibility; connect calls |
| Trace | Number roll → destination → move → winner/next | “A roll of four from zero lands on four. If four maps to eighteen, Board returns eighteen and Game commits it once.” | Prove the design runs; contrast failure |
| Reject | Show roll zero returning before moveTo | “Zero means the dice dependency violated its contract. I reject without rotating. A legal overshoot is a completed turn and does rotate.” | Distinguish errors from rules; code |
| Code | Underline guards and subtraction check | “I compare the roll against finish minus position before adding. Then I apply one map lookup.” | Explain boundary correctness; justify abstractions |
| Defend | Draw optional MovementRule outside baseline | “Dice injection makes testing deterministic. A strategy for finish rules is useful only if both variants must coexist.” | Avoid decorative patterns; close |
| Close | Point to unchanged board and current player | “Every accepted turn has one result. Invalid inputs leave state unchanged; terminal games reject further turns.” | State invariant; invite follow-ups |

## Worked runtime and failure

```mermaid
sequenceDiagram
  participant Game
  participant Dice
  participant Board
  participant Player
  Game->>Dice: roll()
  Dice-->>Game: value
  Game->>Board: destination(position, value)
  alt invalid roll
    Board-->>Game: reject
    Note over Game,Player: Position and turn unchanged
  else legal roll
    Board-->>Game: final position after at most one jump
    Game->>Player: moveTo(position)
    Game->>Game: record winner or rotate
  end
```

On a ten-square practice board, define 2→7 and 8→3. A rolls 2 and moves 0→7. B rolls 4 and moves 0→4. A rolls 1 and moves 7→8→3. B rolls 6 and wins at 10. This entire scenario must run with a scripted dice, no waiting for random outcomes.

| Boundary | Position | Turn | Result |
|---|---:|---|---|
| At 98, roll 2 | 100 | No new turn | Winner |
| At 98, roll 3 | 98 | Advances | Legal overshoot |
| At 98, roll 0 | 98 | Unchanged | Dependency rejection |
| Roll after winner | Unchanged | Unchanged | Terminal rejection |

**[MUST UNDERSTAND]** `destination` is a calculation, not a commit. **[SHOULD BE ABLE TO CODE]** guard, overshoot, one jump. **[OPTIONAL]** board generation and replay storage.

## Exact study order

1. **0–5 minutes:** manually play two turns on a ten-square board.
2. **5–10 minutes:** choose start, finish, overshoot, and jump-chaining rules.
3. **10–18 minutes:** draw game, board, player, and dice.
4. **18–25 minutes:** trace a ladder, snake, ordinary move, and overshoot.
5. **25–32 minutes:** implement `destination()` and inject a scripted dice sequence.
6. **32–40 minutes:** rehearse the presentation and test termination boundaries.

## Requirements, assumptions, and invariants

- Players start at square 0; playable squares are 1–100, and exactly 100 wins.
- One six-sided die; every completed roll consumes a turn, including an overshoot.
- No extra turn on six and no multiple dice in the first version.
- A destination beyond 100 leaves the player at the previous position.
- Apply at most one jump per turn; do not recursively follow jump endpoints.
- Every jump starts and ends within 1–99, with different endpoints and unique start positions.
- A ladder points forward; a snake points backward. The finish cannot be a jump start or end in this model.
- Reject malformed board configuration at construction and reject rolls outside 1–6 before moving.
- After a winner is recorded, no further turn may modify player positions.

## Minimal class diagram

```mermaid
classDiagram
  class Game {
    -int turn
    -Player winner
    +playTurn() int
  }
  class Board {
    -int finish
    -Map jumps
    +destination(position, roll) int
  }
  class Dice {
    +roll() int
  }
  class Player {
    +String id
    -int position
    +moveTo(square)
  }
  Game "1" *-- "1" Board
  Game --> Dice
  Game "1" --> "2..*" Player
```

## Incremental DRAW / SAY

1. **DRAW:** a number line with 0 and 100. **SAY:** “Movement is arithmetic; a visual grid is only presentation.”
2. **DRAW:** an arrow 4→18 and another 26→9. **SAY:** “One jump map represents both snakes and ladders.”
3. **DRAW:** `Game → Dice`. **SAY:** “Tests supply rolls instead of depending on luck.”
4. **DRAW:** players in a ring. **SAY:** “Turn rotation occurs after every completed roll unless someone wins.”
5. **DRAW:** 98 + 5 → 98. **SAY:** “Overshoot consumes a turn but does not change position.”

## Main method-call runtime

The original teaching driver uses these calls rather than reproducing repository method names.

1. `main()` validates a fixed board and constructs `Game(players, board, dice)`.
2. `Game.playTurn()` rejects calls after a winner exists and selects the current player.
3. `Dice.roll()` produces 4 for a player currently on 0.
4. `Board.destination(0, 4)` finds jump 4→18 and returns 18.
5. `Player.moveTo(18)` commits the result; `Game` checks finish and rotates the turn.
6. A later roll from 98 with value 2 lands on 100; the game stores that player as winner.

**Failure flow:** a test dice returns 0. `destination()` rejects the roll before any player mutation.
Do not rotate the turn for a malformed roll; surface a faulty dependency rather than silently treating it as a valid turn.
A legal roll that overshoots is different: keep the position but advance to the next player.

## Visual invariant: one legal roll consumes one turn

![Serpentine board excerpt showing a roll from 0 to square 4 and one ladder to 18; exact-finish overshoot and invalid-roll outcomes are contrasted separately.](/img/concepts/snake-ladder-landing.svg)

The board picture makes **landing square** and **committed destination** distinct. The roll chooses 4; the map chooses 18. The visual layout can snake left and right without changing the arithmetic. Under this guide's one-jump policy, even a second jump starting at 18 would wait for a later landing there, not be followed immediately.

```mermaid
flowchart LR
  Roll["Position 97, roll 4"] --> Overshoot["Candidate 101 exceeds final cell 100"]
  Overshoot --> Stay["Remain at 97; advance turn"]
  Valid["Position 97, roll 3"] --> Finish["Reach 100 exactly; game ends"]
```

The chosen model starts off-board at 0, uses playable cells 1 through 100, and requires an exact finish. An overshooting legal roll is a consumed turn, not invalid input. Apply at most one configured snake or ladder at a legal landing according to this guide's stated policy.

**Checkpoint:** distinguish an invalid dice result, which is rejected, from a valid overshoot. Do not chain jumps or grant an extra turn for six unless those variants are explicitly added to the rules.

## Original Java critical method

Excerpt inside immutable `Board`; `jumps` maps validated integer starts to integer endpoints.
The caller enforces game status and turn ownership; this method only calculates movement.

```java
int destination(int position, int roll) {
    if (position < 0 || position >= finish) {
        throw new IllegalArgumentException("Not a playable position");
    }
    if (roll < 1 || roll > 6) throw new IllegalArgumentException("Invalid roll");
    if (roll > finish - position) return position;
    int landed = position + roll;
    if (landed == finish) return finish;
    return jumps.getOrDefault(landed, landed);
}
```

The subtraction-based overshoot check avoids adding before checking the limit.
To support chained jumps later, add cycle detection and a bounded resolution rule; do not simply insert a recursive call.

## Pattern decision and tradeoffs

- **Primary:** dependency inversion through `Dice`, a small Strategy seam for random versus scripted rolls.
- **Optional:** a movement-rule Strategy if exact-finish and reach-or-pass variants must coexist.
- **Avoid:** separate Snake and Ladder subclasses when both only map one square to another.
- A map uses space proportional to jumps; an array provides simple constant-time lookup for a small fixed board.
- Fixed board construction makes tests repeatable; random board generation needs validation and may create pathological layouts.
- A move log aids replay, but recording the actual roll is more reliable than storing only a random seed across implementations.

## Ready-to-speak interview presentation

> “I model the board as positions and a jump map rather than a matrix of behavior-heavy cells. The game owns player order and the winner; an injected dice supplies rolls. I explicitly choose exact finish, one jump per turn, and no extra turn on six. Invalid rolls change nothing, while legal overshoots still consume the turn. This lets me test ladders, snakes, and boundaries with a short scripted sequence.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Trace ordinary movement, one ladder, and one snake by hand.
- [ ] State the difference between invalid roll and legal overshoot.
- [ ] Draw only the four classes shown above.

### Round 2 — implementation, 25 minutes
- [ ] Test 98+2 wins and 98+3 stays at 98.
- [ ] Test duplicate jump starts, invalid endpoints, and post-win calls.
- [ ] Use a scripted dice and assert both positions and next-player order.

### Round 3 — interview, 10 minutes
- [ ] Explain the deliberate finish-rule difference from the reviewed source.
- [ ] Add a six-gives-another-turn variant without touching board lookup.
- [ ] Explain why chained jumps require cycle handling.

## Sources and reviewed scope

- Reviewed [SnakeNLadderDemo](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/snakeNladder/SnakeNLadderDemo.java) and [Game](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/snakeNladder/Game.java) locally at the pinned commit.
- Observed: the entry constructs and starts a game; Game rotates a deque, rolls dice, resolves one jump, and wins on reaching or passing its final index.
- Board generation and dice implementation were not reviewed here; the exact-finish model is original and Java was not executed.
- [Supplied PDF](https://drive.google.com/file/d/1cGyGGWOrp_b4Jm2xHFlI_FitPivDHgiN/view?usp=drive_link): full five-page extracted text reviewed on 2026-11-30; diagram images not visually verified.

## Answered follow-ups

1. **Why not move by row and column?** The rules advance a numbered position. Convert that position to display coordinates separately; a visual zigzag must not change arithmetic.
2. **Can two players share a square?** Yes under our rules. A cell is not an exclusively allocated resource as in Parking Lot. Ask before introducing capture or collision rules.
3. **What if one jump ends at another jump's start?** Apply only one jump in this baseline. If chaining is requested, detect cycles and define whether a cycle rejects configuration or stops resolution.
4. **What if random board generation creates duplicate starts?** Validate before play. Silently replacing a map entry may alter the intended snake/ladder count.
5. **Does a seed guarantee replay forever?** Not across changed random algorithms or call ordering. Record accepted roll values and the board version for reliable replay.
6. **What is the complexity?** Expected O(1) jump lookup with a hash map and O(J + P) model storage for J jumps and P players. A full Cell matrix instead needs O(N²) cells.
7. **Where does an extra turn on six belong?** In Game's turn policy after a successful roll, not Board's destination calculation. Decide separately whether a winning six ends play immediately.
8. **Which tests prove the design?** Assert both destination and next player for ordinary moves, each jump direction, overshoot, invalid rolls and terminal calls. Checking only positions misses turn bugs.

**Final rehearsal:** explain the numbering choice, draw four boxes, act out a jump and overshoot, then justify injection without insisting every helper is a Strategy class.