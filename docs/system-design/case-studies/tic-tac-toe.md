---
title: Tic Tac Toe
description: A beginner guide to turns, move validation, and terminal game states.
---

# Tic Tac Toe

**Long-form study:** [Complete worked interview lesson](#complete-worked-interview-lesson). Follow the roadmap first, then use this explanation to rehearse the diagram and code together.

Build a two-player game where an invalid move never consumes a turn.
**Model provenance:** the diagram, API, and Java excerpt below are original pedagogical models, not exact repository UML or copied implementations.

## BEGINNER START HERE

**Read first:** [Problem and interview opening](#problem-and-interview-opening). **Complete speaking script:** [Exactly how to present this](#exactly-how-to-present-this). The interactive slides above are for rehearsal; the sections below explain the reasoning in depth.

| Stage | Read | Learn | Ready to continue when |
|---|---|---|---|
| 1. Understand the problem | [Problem and interview opening](#problem-and-interview-opening) | A legal move changes one cell and possibly ends the game | Explain one turn in three sentences |
| 2. Requirements and assumptions | [Requirements](#requirements-assumptions-and-invariants) | Bounds, turn ownership, terminal states | State four rejection cases |
| 3. Classes and responsibilities | [Responsibility boundaries](#responsibility-boundaries) | State owner versus coordinator | Explain why Board does not switch turns |
| 4. Minimum diagram | [Minimal class diagram](#minimal-class-diagram) | Game, Board, Player | Draw three boxes from memory |
| 5. Drawing step by step | [Whiteboard rehearsal](#whiteboard-rehearsal) | Add one responsibility at a time | Narrate each arrow |
| 6. Exact speaking script | [Exactly how to present this](#exactly-how-to-present-this) | A complete presentation order | Present without reading definitions |
| 7. Runtime sequence | [Runtime and failure sequence](#runtime-and-failure-sequence) | Validate before placing | Trace a rejected move without mutation |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Ordered guards and terminal evaluation | Code the critical method |
| 9. Patterns and trade-offs | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Why no named pattern is mandatory | Defend a simpler model |
| 10. Follow-up practice | [Answered follow-ups](#answered-follow-ups) | Extensions and failure boundaries | Complete the three practice rounds |

**[MUST LEARN] Stages 1–8: MUST LEARN FIRST.** Stages 9–10 are **LEARN AFTER THE BASICS**. Do not begin with inheritance or an AI opponent.

## Problem and interview opening

Think of a single game as a state machine: board contents, current player, and status move forward together. A request is not a completed turn until it passes validation. The last free square can complete a winning line, so checking draw first would produce the wrong result.

**[SAY THIS]** “I will design a local two-player game. I will clarify the rules, identify who owns cells and turns, and implement one move that either changes the game consistently or rejects without changing anything.”

## Source review and teaching choices

**Reviewed on 2026-11-30:** full extracted text of the supplied five-page PDF and the cached `TicTacToeGame.java` at the pinned commit linked below. PDF images were not visually inspected; Java was not executed. This is the saved source snapshot, not a claim that current upstream `main` is unchanged.

| Evidence | What it establishes | What this guide changes |
|---|---|---|
| PDF pages 1–2 | Two players, 3×3 board, wins, draws, invalid moves rejected | Makes coordinate and failure contracts explicit |
| PDF pages 3–4 | PieceType, piece subclasses, Board, Player, game orchestration | Uses a mark value when X/O have no different behavior |
| `startGame()` | Removes a player from a deque; restores it to the front when placement returns false | Exposes a command method instead of mixing input parsing with game mutation |
| `checkForWinner()` | Checks row, column, and both diagonals in the game class | Teaching API delegates line evaluation to Board |
| Input parsing in `startGame()` | Parses comma-separated integers without a local malformed-input handler | Treats input parsing errors separately from domain rejection |

The PDF's Board description mentions win detection, while the inspected implementation puts `checkForWinner()` on the game. Both responsibility assignments can work; **do not claim the teaching diagram is generated from the repository**.

## Responsibility boundaries

| Object | Owns | Does not own | Interview explanation |
|---|---|---|---|
| Game | Current player, status, atomic move ordering | Console parsing | “Game decides whether a command may advance this game.” |
| Board | Cells, bounds, occupancy, line evaluation | Player rotation | “Board answers questions about spatial state.” |
| Player | Stable ID and assigned mark | Mutating arbitrary cells | “Identity is not permission to bypass the game.” |
| UI boundary | Parse and display | Win rules | “A web UI or console can use the same move contract.” |

The minimum diagram below is the **[RECOMMENDED] FIRST DIAGRAM**. Piece subclasses, computer-player strategies, persistence and network sessions are optional extensions, not prerequisites.

## Exactly how to present this

| Stage | WHAT I SHOULD DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / WHAT THE INTERVIEWER SHOULD UNDERSTAND / NEXT |
|---|---|---|---|
| Open | Keep the board empty | “Two players alternate placing marks. A line wins; a full board without a line draws.” | Establish the use case; next clarify variants |
| Clarify | Write 3×3, X first, no undo | “Are coordinates zero-based, and should invalid input retain the same player's turn? I will assume yes and reject moves after completion.” | Establish a testable contract; next state invariants |
| Model | Draw Game, Board, Player | “Game owns turn and terminal state; Board owns cells; Player owns identity and mark.” | Explain every box; next connect them |
| Connect | Game owns one Board and references two Players | “Players do not write cells directly. All moves pass through Game so turn and board cannot disagree.” | One mutation boundary; next trace a turn |
| Trace | Number validate → place → win → draw → next | “I validate first, place once, then check win before draw. Only a valid nonterminal move changes the turn.” | Show executable ordering; next trace rejection |
| Failure | Cross out the place arrow for an occupied cell | “If O chooses X's square, I return an error with O still current and every cell unchanged.” | Rejection preserves state; next code |
| Code | Underline guards in `move` | “Each guard protects a rule before mutation. The terminal checks are ordered because the ninth move can win.” | Code corresponds to the diagram; next justify patterns |
| Defend and close | Write optional WinRule interface off to the side | “No pattern is required for fixed rules. Strategy becomes useful for a real rule variant. My main guarantee is that rejected moves never advance the game.” | Abstractions follow requirements; next invite follow-ups |

## Whiteboard rehearsal

| Step | DRAW / WRITE INSIDE THE BOX | SAY TO THE INTERVIEWER | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Board: `cells`, `place`, `winsAt`, `full` | “This is the spatial state, independent of input devices.” | One state owner visible; add player identity |
| 2 | Player: `id`, `mark`; draw two references | “X and O are data because placement behavior is identical.” | Two distinct players visible; add coordinator |
| 3 | Game: `turn`, `status`, `move` | “Game owns the order in which valid moves occur.” | Minimum design complete; draw the runtime |
| 4 | Add rejected arrow returning to same player | “The retry belongs to the current player, not the next one.” | Failure preserves turn; add terminal branch |
| 5 | WON and DRAW beside Game, arrows only from ACTIVE | “Once terminal, the command rejects even an empty square.” | No post-game mutation; move to code |

## Runtime and failure sequence

```mermaid
sequenceDiagram
  actor Player
  participant Game
  participant Board
  Player->>Game: move(playerId, row, col)
  Game->>Game: validate ACTIVE and current identity
  Game->>Board: inBounds and empty
  alt legal request
    Game->>Board: place(row, col, mark)
    Game->>Board: winsAt then full
    Board-->>Game: outcome
    Game->>Game: terminal status or switch turn
    Game-->>Player: updated status
  else invalid request
    Game-->>Player: rejection
    Note over Game,Board: No place call and no turn change
  end
```

**Worked trace:** X plays `(0,0)`, O plays `(1,0)`, X plays `(0,1)`, O attempts `(0,0)` and is rejected. O still moves next and can choose `(1,1)`. X then plays `(0,2)` and wins. Used-cell counts are 1, 2, 3, 3, 4, 5. Asking for a move afterward must fail before checking the selected square.

## Exact study order

1. **0–5 minutes:** write a three-move example and identify whose turn comes next.
2. **5–10 minutes:** agree on board size, coordinates, and win conditions.
3. **10–18 minutes:** draw `Game`, `Board`, and `Player` in that order.
4. **18–25 minutes:** trace one valid move, one occupied-cell rejection, and one win.
5. **25–32 minutes:** implement the validation-before-mutation boundary below.
6. **32–40 minutes:** rehearse the presentation and complete round one before generalizing.

## Requirements, assumptions, and invariants

- Two local players alternate X and O on a 3×3 board; X begins.
- Coordinates are zero-based. A row, column, or either full diagonal wins.
- A full board with no winner is a draw; a final-cell win takes precedence over a draw.
- No network sessions, AI, undo, or persistence in the initial scope.
- Every cell is empty or contains exactly one mark; marks cannot be overwritten.
- Only the current player can move while status is `ACTIVE`.
- Rejected input changes neither board, move count, status, nor turn.
- A successful nonterminal move changes the current player exactly once.

## Minimal class diagram

```mermaid
classDiagram
  class Game {
    -int turn
    -Status status
    +move(playerId, row, col) Status
  }
  class Board {
    -char[][] cells
    -int used
    +place(row, col, mark)
    +winsAt(row, col) boolean
    +full() boolean
  }
  class Player {
    +String id
    +char mark
  }
  Game "1" *-- "1" Board
  Game "1" --> "2" Player
```

## Incremental DRAW / SAY

1. **DRAW:** a board with `(0,0)` labelled. **SAY:** “Board owns occupancy, not whose turn it is.”
2. **DRAW:** two players beside the game. **SAY:** “Game coordinates turns; players carry identity and mark.”
3. **DRAW:** `ACTIVE → WON / DRAW` beside `Game`. **SAY:** “Terminal states reject every later move.”
4. **DRAW:** `move → validate → place → evaluate`. **SAY:** “All rejection checks precede mutation.”
5. **DRAW:** an arrow back to the same player on rejection. **SAY:** “Bad input is not a completed turn.”

## Main method-call runtime

The following is the original model's driver flow, not a literal repository call listing.

1. `main()` constructs two players, a board, and `Game` with turn index zero.
2. UI parsing converts a coordinate string to integers; malformed input stops at the UI boundary.
3. `Game.move("A", 0, 0)` verifies status, identity, bounds, and vacancy.
4. `Board.place()` writes X and increments the occupied-cell count.
5. `Board.winsAt()` inspects the affected row/column and relevant diagonals.
6. If neither win nor draw applies, `Game` switches the turn to B and returns `ACTIVE`.

**Failure flow:** B selects `(0,0)` next. Vacancy validation throws before `place()`.
The UI shows the error and asks B again; the turn remains B and the used count remains one.
After a winning move, even a vacant-cell request is rejected because the game is terminal.

## Visual invariant: a move commits once

![Before and after the ninth move: X fills the last cell and completes the main diagonal, so the full board is a win, not a draw.](/img/concepts/tic-tac-toe-last-move.svg)

The left board has four marks from each player and no winning line. X's move at `(2, 2)` simultaneously fills the board and completes the diagonal. Both predicates become true, so their evaluation order changes the result. This is a reachable game position, not just a hypothetical branch in a flowchart.

```mermaid
flowchart TD
  Move["Player proposes a cell"] --> Valid{"Correct turn, empty cell, game active?"}
  Valid -->|No| Reject["Reject without changing board or turn"]
  Valid -->|Yes| Place["Place one mark"]
  Place --> Win{"Winning line completed?"}
  Win -->|Yes| Won["Terminal win; no further moves"]
  Win -->|No| Full{"Board full?"}
  Full -->|Yes| Draw["Terminal draw"]
  Full -->|No| Next["Advance exactly one turn"]
```

Check a win before a full-board draw: the final empty cell can complete a winning line. Rejected moves do not consume turns. These are conceptual validation boundaries, not additional classes to memorize.

**Checkpoint:** attempt an occupied cell and verify both board and current player remain unchanged; then finish a win on the last cell and verify it is not reported as a draw.

## Original Java critical method

Excerpt inside `Game`; `board`, `players`, `turn`, and `status` are surrounding fields.
`Board.place()` has no external side effects; the input checks are repeated here to make the boundary visible.
`Status` contains `ACTIVE`, `WON`, and `DRAW`; this is not a standalone program.

```java
Status move(String playerId, int row, int col) {
    if (status != Status.ACTIVE) throw new IllegalStateException("Finished");
    Player current = players.get(turn);
    if (!current.id().equals(playerId)) throw new IllegalArgumentException("Turn");
    if (!board.inBounds(row, col) || !board.empty(row, col)) {
        throw new IllegalArgumentException("Invalid cell");
    }
    board.place(row, col, current.mark());
    if (board.winsAt(row, col)) status = Status.WON;
    else if (board.full()) status = Status.DRAW;
    else turn = 1 - turn;
    return status;
}
```

Check why the win test occurs before `full()`: the ninth move can simultaneously fill the board and win.
For concurrent clients, serialize commands per game; an unsynchronized method alone does not prevent simultaneous moves.

## Pattern decision and tradeoffs

- **Primary:** plain aggregate encapsulation. A game is one consistency boundary; no named pattern is mandatory.
- **Optional:** Strategy for genuinely different win rules or computer move selection.
- **Avoid:** a class per square, Singleton games, or State subclasses for three trivial status values.
- Scanning a row is linear in board width and easy to explain; counters reduce work but increase update invariants.
- Separating input parsing from domain logic makes scripted tests possible without console input.
- Persisting a move log enables replay, but is unnecessary for the first in-memory version.

## Ready-to-speak interview presentation

> “I will support two local players on a three-by-three board. Game owns turn and terminal status; Board owns cells. A move validates identity, bounds, and vacancy before writing anything. I check victory before draw, then advance the turn only for a valid nonterminal move. I start with simple row scans and introduce a rule strategy only if the requirements vary. The key test is that an invalid move preserves every part of game state.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw the three classes without adding UI or persistence classes.
- [ ] Trace X at `(0,0)`, O at `(1,0)`, and an occupied-cell retry.
- [ ] State all four rejection checks in order.

### Round 2 — implementation, 25 minutes
- [ ] Test every row, column, and diagonal win plus a full-board draw.
- [ ] Test a ninth-move win and a move after termination.
- [ ] Assert board and turn are unchanged after invalid coordinates.

### Round 3 — interview, 10 minutes
- [ ] Give the presentation without reading it.
- [ ] Explain an N×N extension and its scan complexity.
- [ ] Describe how per-game serialization changes a networked version.

## Sources and reviewed scope

- Reviewed [PlayGame entry point](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/tictactoe/PlayGame.java) and [TicTacToeGame](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/tictactoe/TicTacToeGame.java) locally at the pinned commit.
- Observed: the entry initializes and starts the game; the game rotates a deque, restores the player to the front after a rejected placement, and scans lines for wins.
- Review is limited to those two files; Java was not executed and no claim is made about complete input safety.
- [Supplied PDF](https://drive.google.com/file/d/1JgTipI2hutFrd3YxDpE8L2KukIr0VC7H/view?usp=drive_link): all five pages of extracted text read on 2026-11-30. Embedded diagrams were not visually verified or reproduced.

## Answered follow-ups

1. **Why not a State class for every status?** Three status values and one command need only guarded transitions. State objects become useful when many operations have different behavior in each state.
2. **How does N×N change complexity?** Board storage is O(N²); scanning the affected row, column and diagonals is O(N) per move. A fixed 3×3 board has a small constant cost. General K-in-a-row is a different rule, not simply changing array size.
3. **Can counters make wins O(1)?** For full-line, two-mark rules, row/column/diagonal counts can help. They add invariants for undo, reset and replay; do not introduce them before a measured need.
4. **How would undo work?** Record accepted moves, including previous turn/status, and define whether undo after a win is allowed. Undo must restore cells, used count and status together, not just erase a mark.
5. **How do network duplicates work?** Serialize commands per game and attach a command ID plus expected version. Matching retries return the stored outcome; stale or conflicting requests do not write again. The displayed local Java method does not implement that protocol.
6. **What if the renderer fails after a legal move?** The domain move remains accepted. Re-render its latest snapshot; do not play it again to repair the UI.
7. **What do you code first?** Guards, placement, win-before-draw and turn advancement. Then implement/test the Board predicates, including boundaries and both diagonals.
8. **Which implementation details are verified?** The cited snapshot's deque rotation and line scans were read. The command API, explicit terminal guard and network protocol here are teaching choices, not claims about the source.

## Final revision and test oracles

**[MUST UNDERSTAND]** one accepted move = one placement; **[SHOULD BE ABLE TO CODE]** validate-before-mutate; **[OPTIONAL]** undo, AI and distributed sessions.

| Test | Exact expected result |
|---|---|
| Wrong player, occupied square, negative/out-of-range coordinate | Same board, current player, used count and status |
| Three marks in any complete line | WON, even if that move fills the board |
| Full board without line | DRAW, no next turn |
| Any move after WON/DRAW | Rejected without consulting mutable UI state |
| Two requests for the same turn | Only one accepted under a serialized per-game boundary |

**Five-minute rehearsal:** 45 seconds of rules, 90 seconds of three boxes, 90 seconds of success/rejection traces, then 75 seconds of code ordering and optional extensions. Return to the first failed checkpoint rather than memorizing the entire source.

## Complete worked interview lesson

### 1. Start with a real interaction

Two people choose X and O. X selects the top-left cell. The screen shows X there and asks O to move. O accidentally chooses that same cell. The game should explain the rejection and ask O again; it should not overwrite X or skip O. This small interaction gives you the most important invariant before you draw a class: an invalid request is not a completed turn.

The application has input, game rules and presentation. Input converts text or clicks into coordinates. The domain accepts or rejects a move. Presentation displays the resulting snapshot. A renderer failure does not mean the accepted move should be submitted a second time.

**Opening script:** “I will support two players on a three-by-three board. I will first show how we accept one valid move and reject one invalid move without changing the game. Then I will explain winning, drawing and future variations.”

### 2. Ask questions that affect the code

| Clarification | Our answer | What changes if the answer changes? |
|---|---|---|
| Who moves first? | X, assigned to the first player | Random selection becomes a setup policy, not a special rule in `Board.place` |
| Is the board fixed? | 3 by 3 | Full-line N-by-N needs different scan lengths; K-in-a-row needs different win rules |
| Does a bad input use a turn? | No | The UI retries the same player |
| Can marks be moved or overwritten? | No | Undo needs an explicit reverse operation, not ordinary placement |
| What happens after a win? | Game is terminal | Starting again constructs or explicitly resets a game |
| Do we need multiplayer networking? | Not initially | Add authenticated commands and per-game serialization later |

The two player IDs must be distinct, and their assigned marks must differ. Validate setup once so every move can rely on those facts. A `turn` index is meaningful only while the player collection retains a fixed order.

### 3. Object responsibilities without jargon

**Player answers “who?”** It holds identity and mark. It does not read console input, decide whose turn it is, or declare itself the winner.

**Board answers “what is on the grid?”** It owns cells and the used-cell count. It exposes queries such as bounds, vacancy, full and completed line. It must not hand out its mutable array for arbitrary callers to modify.

**Game answers “may this action happen now?”** It owns player order, turn and terminal status. It checks the current player and coordinates the Board calls. The invariant spans both objects, so separate classes do not imply separate independent transactions.

The PDF's extracted pages 2-4 discuss piece symbols, playing pieces, Board, Player and game orchestration. This guide deliberately represents two fixed marks simply instead of requiring subclasses whose only distinction is X versus O. That is a simpler teaching model, not an exact reproduction of the PDF diagram.

### 4. Build the whiteboard while speaking

1. Draw nine cells and label `(0,0)`. Say: “This is zero-based input; row and column range from zero through two.”
2. Draw Board around the cells, with `place`, `winsAt` and `full`. Say: “Board owns occupancy and the queries derived from occupancy.”
3. Draw two Player boxes with IDs A/B and marks X/O. Say: “A caller supplies identity, not an arbitrary mark that can impersonate the other player.”
4. Draw Game above them with `turn` and `status`. Say: “This object decides whether a placement is allowed at this point in the match.”
5. Write `guards -> place -> win -> draw -> next`. Say: “The order is part of correctness. If I rotate early, a rejected input can skip a player.”

At this point the first class diagram is complete. Add a UI box only to show that parsing happens outside the domain. Do not make the diagram larger merely to use a named design pattern.

### 5. Trace the whole match state

| Request | Result | Used cells | Next player / status |
|---|---|---:|---|
| A: `(0,0)` | Place X | 1 | B, ACTIVE |
| B: `(1,0)` | Place O | 2 | A, ACTIVE |
| A: `(0,1)` | Place X | 3 | B, ACTIVE |
| B: `(0,0)` | Occupied; reject | 3 | B, ACTIVE |
| B: `(1,1)` | Place O | 4 | A, ACTIVE |
| A: `(0,2)` | Complete top row | 5 | WON; no next turn |
| B: `(2,2)` | Reject terminal game | 5 | WON remains |

Read every row aloud as a method trace: `Game.move` checks status, player, bounds and vacancy; `Board.place` changes occupancy; `winsAt` and `full` evaluate; only a nonterminal accepted move changes turn. This is more convincing than saying “the Game class manages everything.”

For a true draw, use the accepted sequence X `(0,0)`, O `(0,1)`, X `(0,2)`, O `(1,1)`, X `(1,0)`, O `(1,2)`, X `(2,1)`, O `(2,0)`, X `(2,2)`. The final rows are `X O X`, `X O O`, `O X X`; there is no complete line. Contrast this with the earlier ninth-move-win picture, where both `winsAt` and `full` are true.

### 6. Understand the Board algorithm

Only a line through the newly placed mark can become a new winning line. Any line that does not include that cell was unchanged by the move. Therefore scan its row, its column, and a diagonal only when the cell belongs to that diagonal.

This original method belongs inside the earlier Board model. `cells` is a square `char[][]`, an empty cell is `\0`, and the caller supplies an in-bounds occupied coordinate after a successful placement. It is illustrative Java, not a separately compiled implementation.

```java
boolean winsAt(int row, int col) {
  char mark = cells[row][col];
  if (mark == '\0') return false;
  int size = cells.length;
  boolean rowComplete = true;
  boolean columnComplete = true;
  boolean mainComplete = row == col;
  boolean otherComplete = row + col == size - 1;
  for (int offset = 0; offset < size; offset++) {
    rowComplete &= cells[row][offset] == mark;
    columnComplete &= cells[offset][col] == mark;
    mainComplete &= cells[offset][offset] == mark;
    otherComplete &= cells[offset][size - 1 - offset] == mark;
  }
  return rowComplete || columnComplete || mainComplete || otherComplete;
}
```

`rowComplete` and `columnComplete` begin true and become false when any cell differs. A diagonal flag begins false when the placed cell is not on that diagonal; later checks cannot make it true again. `otherComplete` uses `size - 1 - offset` to walk the opposite diagonal. The loop examines O(N) cells for an N-by-N board, while storage remains O(N²).

Now revisit `Game.move`: `place` must increment `used` exactly once, and `full` should compare it with the board capacity. If external code can erase or overwrite cells without updating `used`, the draw detector becomes wrong. Encapsulation protects an actual invariant here; it is not just making fields private for style.

### 7. Explain failure and concurrency honestly

The baseline expects Board operations to be deterministic in-memory operations after validation. It does not call payment services, write files or invoke user callbacks halfway through placement. If arbitrary failures can occur during evaluation, prepare a candidate board and publish after evaluation as in Chess, or explicitly roll back every mutated field.

Two network requests can both observe “A to move” if the check and write are unprotected. Serialize the complete command per Game, including status, turn, vacancy, placement and evaluation. Locking only `Board.place` is insufficient because turn ownership lives in Game.

For network retries, record request ID, expected game version and result. A retry of the same accepted command should return its original result, not fail with “occupied” and leave the client unsure whether its first move succeeded. This is an optional online protocol, not functionality provided by the small local method.

### 8. Defend the small design

**“Where is the design pattern?”** “The primary decision is aggregate ownership. There is no requirement for a pattern per problem. I would extract a win-rule Strategy only when two rule sets actually need to coexist.”

**“Why not counters?”** “For three cells, a scan is easy to verify. Counters can reduce full-line evaluation to constant work but require row, column and diagonal bookkeeping. Undo, replay and reset must update every counter consistently.”

**“Why not a Singleton Game?”** “One match is not the only match in the application. A global Game prevents independent tests and multiple rooms. Construct one aggregate per match.”

### 9. Practice with observable answers

Before checking any return value, capture the board, used count, current player and status. For wrong player, occupied square, `(-1,0)` and `(3,0)`, compare all four after rejection. Testing only an exception misses a method that throws after changing turn.

Then test every row and column, both diagonals, a legal draw, the last-cell win and a post-terminal move. Reset fixtures between tests rather than reusing a half-finished game with an uncertain turn.

**Closing script:** “I chose three small objects and one command boundary. Invalid moves change nothing; accepted moves place exactly once; victory is checked before a draw; turn advancement occurs only if play continues. My design stays simple because the rules are simple, and I can point to the requirement that would justify each extension.”

**Ready to move on:** implement the two critical methods without console input, explain why the last move limits which lines need checking, and reproduce the state table from memory.