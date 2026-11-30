---
title: Snake and Ladder
description: Learn turn sequencing, jump resolution, deterministic randomness, and finish rules.
---

# Snake and Ladder

**Long-form study:** [Complete worked interview lesson](#complete-worked-interview-lesson), including a deterministic match trace and the distinction between movement and turn policy.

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

## Complete worked interview lesson

### 1. Tell the story before drawing a grid

A player rolls a die, moves forward by that value, and may then jump to a different square. The game records the final position and chooses the next player. The display may arrange numbers in a serpentine grid, but the movement rule is arithmetic on a number, not walking through neighboring screen coordinates.

The supplied PDF uses 0-99 numbering in its overview and later names cell 100 as the finish. Those cannot both be literal indices of the same 100-cell array. This guide resolves the ambiguity explicitly: 0 is off-board, playable squares are 1-100, and exactly 100 wins. Do not mix this model with a zero-based array without a deliberate coordinate conversion.

**Opening script:** “I will model turn order, dice results and a jump map. Before coding, I will fix the finish and overshoot rules because two common variants produce different answers for the same roll.”

### 2. Write the rule contract

| Decision | Chosen rule | Concrete example |
|---|---|---|
| Start | Off-board 0 | First roll 4 lands on 4 |
| Finish | Exactly 100 | 98 plus 2 wins |
| Overshoot | Stay, but consume the turn | 98 plus 3 stays at 98; next player acts |
| Jump resolution | At most one jump | 4 to 18 stops at 18 even if 18 starts another jump |
| Six | Ordinary roll | Six does not grant an extra turn |
| Shared squares | Allowed | A and B can both stand on 18 |
| Invalid die output | Dependency error, no committed turn | Roll 0 changes no player or turn state |

“Two players occupy the same cell” is not an inventory conflict. Parking spots are exclusive resources; board positions in this game are not. This is why copying a generic reservation design into every LLD problem makes the model worse.

### 3. Explain ownership and non-responsibilities

**Board** owns immutable finish and jump configuration. Its `destination` function calculates a result without changing the player. It neither rolls dice nor rotates turns.

**Dice** provides a value. Production can use a random implementation; a test can supply a known sequence. A random implementation still has a contract and must never return 0 or 7 for a six-sided die.

**Player** owns identity and current position in this teaching model. Position changes only through Game's accepted-turn path. Exposing unrestricted setters would let a caller teleport to the finish.

**Game** owns ordered players, turn index and winner. It coordinates the dependency call, calculation, position update and terminal decision. A faulty dice must not make Game advance to the next player.

The PDF's pages 2-4 describe a Cell matrix and Jump objects. The simpler number-to-number map here preserves one-jump behavior without requiring a Cell instance for every square. A renderer can build a grid from the same immutable configuration.

### 4. Draw and speak in order

Start with a number line containing 0, 4, 18 and 100. Draw `4 -> 18` in a different colour. Say: “The die produces a landing; the board produces the final destination.” Add a snake `26 -> 9` and explain that both directions share the same lookup operation.

Next draw Game, Player, Board and Dice using the existing class diagram. Put `destination` in Board and `playTurn` in Game. Say: “The function that calculates movement is pure with respect to player state. The coordinator decides when a result becomes a completed turn.”

Finally write three branches beside Game: accepted ordinary/jump, accepted overshoot, and invalid die result. Ask the interviewer to distinguish which branches rotate the turn. This proves the diagram explains behavior instead of merely listing nouns.

### 5. Work a deterministic sequence

Use players A and B, both on 0, with jumps `4 -> 18` and `26 -> 9`. Supply dice values 4, 3, 6, 1, 2 in that order. The die belongs to the game, so its sequence is shared across turns, not restarted for each player.

| Turn | Player / before | Roll | Landing | Final position | Next player |
|---:|---|---:|---:|---:|---|
| 1 | A at 0 | 4 | 4 | 18 after ladder | B |
| 2 | B at 0 | 3 | 3 | 3 | A |
| 3 | A at 18 | 6 | 24 | 24 | B |
| 4 | B at 3 | 1 | 4 | 18 after ladder | A |
| 5 | A at 24 | 2 | 26 | 9 after snake | B |

There is no special case for “already visited ladder.” A jump is evaluated when a move lands on its start. Conversely, a player starting a later turn at a jump endpoint does not automatically resolve that square again before rolling.

Use separate boundary fixtures: A at 98 with roll 3 stays at 98 and yields the turn; A at 98 with roll 2 wins and no next player is scheduled. A fixture with die result 0 should leave A active and unchanged. These are different test cases, not three outcomes of one sequential match.

### 6. Read the critical movement code slowly

`position < 0 || position >= finish` rejects impossible active positions. A player at the finish should already have ended the game; allowing another movement calculation from there hides a lifecycle bug.

`roll < 1 || roll > 6` validates the dependency result. Do not silently clamp 0 to 1, because that fabricates a different game event and makes replay unreliable.

`roll > finish - position` implements exact finish without adding first. For position 98, the remaining distance is 2; a roll of 3 therefore returns 98. Returning the same position is a valid result, not an exception.

`landed == finish` returns victory before jump lookup. Construction already forbids jumps at the finish, but keeping the rule explicit makes the method easier to explain.

`getOrDefault(landed, landed)` applies exactly one jump. A recursive call would silently introduce a different rule and could loop on a cycle.

### 7. Put the calculation inside the turn boundary

This original excerpt is inside the earlier Game model. It assumes a fixed nonempty list of players, immutable validated Board, an injected Dice, and exclusively owned Player state. It is not a complete executable program, and Java has not been run.

```java
synchronized int playTurn() {
  if (winner != null) throw new IllegalStateException("Finished");
  Player current = players.get(turn);
  int roll = dice.roll();
  int destination = board.destination(current.position(), roll);
  current.moveTo(destination);
  if (destination == board.finish()) winner = current;
  else turn = (turn + 1) % players.size();
  return destination;
}
```

The validation and calculation happen before `moveTo`. The Player update is a nonthrowing in-memory assignment for a validated destination; no persistence or callback is hidden inside it. The modulo handles more than two players. The terminal branch deliberately does not rotate, while an overshoot reaches the ordinary rotation branch.

The game monitor serializes concurrent calls only in one process; it does not authenticate the caller or deduplicate an online retry. An online command needs player identity, game version and a recorded roll/result. A retry must not roll again after the first turn already committed.

### 8. Validate configuration once

Reject duplicate jump starts before inserting them into the map. Otherwise the second insertion overwrites the first and the requested number of snakes or ladders silently changes. Check every start and end is in 1-99 and that they differ.

For the baseline one-jump rule, a cycle in the map does not cause an infinite resolution loop because only one edge is followed. If the requirement changes to chained jumps, detect cycles when loading the board or define a bounded resolution policy. Merely changing a loop from `if` to `while` changes both semantics and termination risk.

Random board generation is a separate feature. It should produce candidate configurations and validate them before exposing a playable board. Do not generate a new board on every `destination` call or mutate jumps midway through a recorded game.

### 9. Defend choices and rehearse failures

**“Why an interface for Dice?”** “Because randomness is a real dependency. A scripted implementation makes the same scenario reproducible without relying on statistical luck.” A seed alone is less durable than a log of actual accepted roll values when generator code or call order changes.

**“How would you add an extra turn on six?”** Change the Game turn policy after a validated, nonterminal roll. Board should still calculate the same destination. Decide explicitly what happens when a six overshoots.

**“How would you draw 18 on screen?”** Convert its one-based position to a row and column using the display's chosen bottom-up orientation. Keep that conversion out of the domain movement function; it should not change who wins.

**Failure exercise:** make the scripted Dice run out of values. It should throw a clear dependency error, preserving all game-owned state. The dice's own queue may have been consumed by earlier calls; “game unchanged” does not mean rewinding every external dependency automatically.

**Closing script:** “I separated random input, deterministic movement and turn ownership. The most important requirements are exact finish, one jump and which outcomes consume a turn. My tests assert both position and next player. Extensions such as chained jumps, extra turns and replay have explicit owners and do not require turning every square into a behavior-heavy object.”

**Ready to move on:** reproduce the five-turn table, explain 98 plus 3 versus invalid roll 0, and implement a deterministic dice fixture before adding randomness.