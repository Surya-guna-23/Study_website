---
title: Chess
description: Separate geometric piece movement from legal game moves and king-safety validation.
---

# Chess

A piece's movement shape is only one part of a legal move; a move must also respect turn, occupancy, and king safety.
**Model provenance:** the diagram and excerpt are original pedagogical models, not exact repository UML. They deliberately do not reproduce the reviewed source's king-capture win rule.

## BEGINNER START HERE

**Start with:** [Problem and source boundary](#problem-and-source-boundary). **Full script:** [Exactly how to present this](#exactly-how-to-present-this).

| Stage | Read | Learn / checkpoint |
|---|---|---|
| 1. Problem | [Problem and source boundary](#problem-and-source-boundary) | Explain geometric versus legal movement |
| 2. Requirements | [Requirements, assumptions, and invariants](#requirements-assumptions-and-invariants) | State the restricted rule set |
| 3. Objects | [Objects and drawing order](#objects-and-drawing-order) | Separate piece rules from game legality |
| 4. Diagram | [Minimal class diagram](#minimal-class-diagram) | Draw four boxes with clear ownership |
| 5. Whiteboard | [Objects and drawing order](#objects-and-drawing-order) | Draw candidate and live board separately |
| 6. Speaking | [Exactly how to present this](#exactly-how-to-present-this) | Present one legal and one rejected move |
| 7. Runtime | [Worked runtime and failure](#worked-runtime-and-failure) | Trace the pinned-rook example |
| 8. Java | [Original Java critical method](#original-java-critical-method) | Explain the commit point |
| 9. Patterns | [Pattern decision and tradeoffs](#pattern-decision-and-tradeoffs) | Choose composition or inheritance deliberately |
| 10. Rehearsal | [Answered follow-ups and test oracles](#answered-follow-ups-and-test-oracles) | Defend attack detection and rollback |

Stages 1–8 are **MUST LEARN FIRST**. Special moves, repetition rules and search optimization are **LEARN AFTER THE BASICS**. For an actual playable chess application, use a proven rules library rather than treating this excerpt as a complete engine.

## Problem and source boundary

A rook may geometrically move sideways while still being forbidden to do so because it exposes its own king. This is the simplest example demonstrating why piece subclasses alone cannot decide all legality.

No Chess PDF was supplied. The pinned Game review below observed king capture as a winning condition and no king-safety simulation in that path. Our candidate-board design corrects those teaching limitations but remains restricted: omitted special moves and draw rules mean this is not a complete chess engine. Individual external piece implementations were not audited.

**[SAY THIS]** “I separate pseudo-legal movement from legal game moves. I will implement ordinary moves first and explicitly defer castling, en passant, promotion and history-based draws rather than claim complete chess.”

## Objects and drawing order

The minimal diagram below is the **[RECOMMENDED] FIRST DIAGRAM**. A full inheritance tree of six pieces can be added later; it does not replace king-safety validation.

| Step | DRAW / WRITE INSIDE | SAY THIS | WHY / CHECKPOINT / NEXT |
|---|---|---|---|
| 1 | Move: from, to | “This is a request, not authority to change a square.” | Immutable input visible; add board |
| 2 | Board: cells, copy, apply, kingAttacked | “Board answers occupancy and attack queries for a position.” | Position owner visible; add behavior |
| 3 | Piece: colour, pseudoLegal, attacks | “Movement geometry and attack geometry are related but distinct.” | Pawn distinction possible; add coordinator |
| 4 | Game: turn, status, history, play | “Game decides ownership, turn order and whether a candidate may commit.” | Full legality owner visible; add temporary state |
| 5 | Candidate Board beside live Board | “A rejected simulation never changes live history or turn.” | Rollback strategy visible; trace pin |

## Exactly how to present this

| Stage | DO / DRAW | EXACTLY WHAT I SHOULD SAY | WHY / NEXT |
|---|---|---|---|
| Open | Board and two players | “I will design the rules boundary for alternating legal moves, not a search AI.” | Scope; clarify completeness |
| Clarify | List omitted special moves | “For this first exercise I support ordinary moves and captures. The full engine needs additional position state.” | Avoid false completeness; identify objects |
| Model | Game, Board, Piece, Move | “Piece knows its geometric rule; Game knows whose turn it is and whether the king remains safe.” | Separate responsibilities; success trace |
| Validate | from/to, ownership, friendly destination, blockers | “I reject bad input before simulating. A valid geometric path is still only pseudo-legal.” | Layer validation; simulate |
| Failure | Rook shielding king | “Moving the shield sideways exposes check. I discard the candidate, leaving board, turn and history unchanged.” | Show the essential invariant; code |
| Code | copy → apply → attacked? → evaluate → commit | “I compute the next status before committing the candidate so evaluation failure cannot partially advance the game.” | Explicit commit boundary; adjudicate |
| Defend | Check/no-check versus legal response | “Checkmate is in check with no legal response. Stalemate is no legal response without check. Capturing a king is not legal chess.” | Correct termination; close |
| Close | Optional undo state | “Copies simplify correctness on 64 squares. Make/unmake is an optimization requiring restoration of every position field.” | Trade-off before optimization; questions |

## Worked runtime and failure

```mermaid
sequenceDiagram
  actor Player
  participant Game
  participant Piece
  participant CandidateBoard
  Player->>Game: play(move)
  Game->>Game: validate turn and occupancy
  Game->>Piece: pseudoLegal(board, move)
  Game->>CandidateBoard: copy live board and apply move
  Game->>CandidateBoard: kingAttacked(mover)
  alt own king exposed
    Game-->>Player: reject with live state unchanged
  else safe candidate
    Game->>Game: evaluate next player and commit candidate
    Game-->>Player: accepted move and new status
  end
```

Example position: White king e1, White rook e2, Black rook e8, Black king a8, with other squares empty. White's e2→f2 move has valid rook geometry, but removing the e-file shield exposes e1 to the black rook. Reject it. Use a properly validated fixture and do not introduce omitted special-move rights into the test.

| Next player in check? | Has a legal response? | Status under supported rules |
|---|---|---|
| No | Yes | Active |
| Yes | Yes | Check, game continues |
| Yes | No | Checkmate |
| No | No | Stalemate |

**[MUST UNDERSTAND]** attack queries must not recursively depend on full legal-move generation. **[SHOULD BE ABLE TO CODE]** validate/simulate/check/commit. **[OPTIONAL]** search AI and move-generation optimizations.

## Exact study order

1. **0–5 minutes:** define the difference between pseudo-legal movement and a legal move.
2. **5–10 minutes:** agree which special moves the first exercise omits.
3. **10–18 minutes:** draw game, board, piece behavior, and move value object.
4. **18–25 minutes:** trace one blocked rook move and one move exposing the king.
5. **25–32 minutes:** implement copy-apply-check-commit for ordinary moves.
6. **32–40 minutes:** explain checkmate, stalemate, and later special-rule extensions.

## Requirements, assumptions, and invariants

- Two players, an 8×8 board, white first, and alternating successful moves.
- Start with ordinary moves and captures; castling, en passant, and promotion are explicitly later work.
- This restricted learning version is not a complete rules-compliant chess engine.
- A square has at most one piece; a player moves only their own piece and cannot capture a friendly piece.
- Sliding pieces cannot jump blockers; a knight has a different movement rule.
- Reject a move that leaves the mover's king attacked; kings are not captured to end a legal chess game.
- Checkmate means in check with no legal response; stalemate means not in check with no legal response.
- Attack-square calculation must not recursively call full legal-move generation; pawn attacks differ from pawn forward movement.
- Rejected moves preserve board, side to move, history, and status.
- Special-move omissions also limit which positions the restricted mate detector can adjudicate correctly.

## Minimal class diagram

```mermaid
classDiagram
  class Game {
    -Colour turn
    -Status status
    -List history
    +play(move)
  }
  class Board {
    -Piece[][] cells
    +copy() Board
    +apply(move)
    +kingAttacked(colour) boolean
  }
  class Piece {
    -Colour colour
    +pseudoLegal(board, move) boolean
    +attacks(board, square) boolean
  }
  class Move {
    +Position from
    +Position to
  }
  Game "1" *-- "1" Board
  Board "1" *-- "0..32" Piece
  Game --> Move
```

## Incremental DRAW / SAY

1. **DRAW:** board and two coordinates. **SAY:** “Move is a value object, not permission to mutate immediately.”
2. **DRAW:** `Piece.pseudoLegal()`. **SAY:** “Piece behavior handles shape; the board supplies blockers.”
3. **DRAW:** a temporary board beside the live board. **SAY:** “I simulate before committing to protect king safety.”
4. **DRAW:** `kingAttacked()` as a separate query. **SAY:** “Attack detection is not the same as generating legal moves.”
5. **DRAW:** check/no-check against has/no legal response. **SAY:** “This distinguishes checkmate from stalemate.”

## Main method-call runtime

This original teaching flow corrects and extends the limited behavior seen in the reviewed class.

1. `main()` creates a board position and `Game` with white to move.
2. `Game.play(move)` validates bounds, active status, ownership, and destination occupancy.
3. `Piece.pseudoLegal(board, move)` checks movement shape and intervening blockers.
4. The game copies the board, applies the move there, and calls `kingAttacked(turn)`.
5. Only a safe candidate replaces the current board; history and side-to-move then update.
6. `evaluate(nextColour)` searches legal responses and distinguishes active, checkmate, and stalemate.

**Failure flow:** a white rook shields its king from a black rook. Moving that shield sideways is geometrically valid but exposes check.
The candidate board is discarded; live board, history, and turn remain unchanged.
Capturing an opposing king is rejected by basic validation rather than interpreted as checkmate.

## Visual invariant: legal move is more than piece movement

![A black rook on e8 is blocked by a white rook on e2 in front of the white king on e1. Moving the white rook to f2 exposes its king and must be rejected.](/img/concepts/chess-pinned-rook.svg)

The white rook's move from e2 to f2 passes its movement-shape test: one horizontal square, with no intervening blocker. It fails the separate king-safety test because the e-file becomes open. The right board is only a speculative copy; rejecting it must not alter the position on the left. Other pieces are omitted to isolate this rule, not to depict a complete legal game setup.

```mermaid
flowchart LR
  Move["Proposed move for active side"] --> Shape["Validate piece movement, path and occupancy"]
  Shape --> Simulate["Apply candidate to temporary position"]
  Simulate --> King{"Own king remains safe?"}
  King -->|No| Reject["Discard candidate; preserve position and turn"]
  King -->|Yes| Commit["Commit move and update game status"]
```

A piece can have a valid movement shape while the move illegally exposes its king. King capture is not the normal legal-chess termination rule; checkmate means check with no legal escape. This conceptual pipeline exceeds a movement-only teaching excerpt and is not a claim of a complete chess engine.

**Checkpoint:** moving a pinned piece can fail after geometric validation. Castling, en passant, promotion, repetition and draw rules need explicit state; a production application should rely on a tested rules engine.

## Original Java critical method

Excerpt inside `Game`; `validateBasic()` includes bounds, turn, friendly occupancy, and king-capture rejection.
`Board.copy()` deep-copies mutable board state; `evaluate()` is pure and scoped to the supported move rules.

```java
void play(Move move) {
    validateBasic(move);
    Piece piece = board.at(move.from());
    if (!piece.pseudoLegal(board, move)) throw new IllegalArgumentException("Shape");
    Board candidate = board.copy();
    candidate.apply(move);
    if (candidate.kingAttacked(turn)) throw new IllegalArgumentException("King exposed");
    Colour next = turn.opposite();
    Status nextStatus = evaluate(candidate, next);
    board = candidate;
    history.add(move);
    turn = next;
    status = nextStatus;
}
```

Computing the next status before committing avoids a partial update if evaluation rejects an unsupported position.
When special moves are added, candidate state must include castling rights, en-passant target, and promotion choice, not just cell contents.

## Pattern decision and tradeoffs

- **Primary:** polymorphic movement rules, using piece subclasses or composed movement Strategies.
- **Optional:** Command for undo/replay, storing captured pieces and special-state changes with each move.
- **Avoid:** a giant game method with duplicated movement logic or treating king capture as full chess adjudication.
- Board copies simplify rollback; make/unmake is faster for search but requires meticulous restoration of every field.
- Legal-move generation is more expensive than shape validation; correctness is the first goal for an interview engine.
- Draw by repetition and move-count rules need position history and are separate extensions beyond stalemate.

## Ready-to-speak interview presentation

> “I separate piece geometry from game legality. Game checks turn and occupancy, asks the piece for a pseudo-legal move, then applies it on a temporary board to ensure the king remains safe. Only then do I commit and switch turns. Checkmate is check with no legal response, never king capture. I will implement ordinary moves first and explicitly name the special moves and draw rules that remain outside this learning version.”

## Three practice rounds

### Round 1 — guided, 15 minutes
- [ ] Draw a blocked rook, a knight jump, and a pinned piece.
- [ ] Explain pseudo-legal versus legal in one sentence.
- [ ] Fill the check/checkmate/stalemate decision table.

### Round 2 — implementation, 25 minutes
- [ ] Test wrong turn, friendly capture, blocked path, and exposed king.
- [ ] Assert history and board are unchanged on rejection.
- [ ] Use restricted-rule positions to test mate and stalemate without omitted special moves.

### Round 3 — interview, 10 minutes
- [ ] Explain deep copy versus make/unmake.
- [ ] Describe extra state required for castling and en passant.
- [ ] State precisely why the reviewed sample is not a complete chess rules engine.

## Sources and reviewed scope

- Reviewed [ChessDemo](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/chess/ChessDemo.java) and [Game](https://gitlab.com/shrayansh8/lld-lowleveldesign/-/blob/5afdde64cd138ed7a8e273870598b41d63914e91/src/main/java/com/conceptcoding/interviewquestions/chess/Game.java) locally at the pinned commit.
- Observed: Game delegates to piece validation, mutates cells, records history, and declares a win on capturing a King. Its reviewed move path does not check the supplied player against currentTurn or perform a king-safety simulation.
- Individual piece implementations were not reviewed here; no broad claim about their correctness is made. The corrected teaching protocol above is original; Java was not executed.

## Answered follow-ups and test oracles

1. **Why separate attacks from movement?** Pawns attack diagonally but ordinarily move forward. King safety also needs attack information without mutually recursive legal-move checks.
2. **Can a pinned piece attack a square?** Attack-map semantics used for king safety must follow the rules of chess, including attacks by constrained pieces. Do not derive them merely by enumerating fully legal opponent moves.
3. **What state does castling add?** Castling rights and checks for occupied path, starting check and attacked transit/destination squares. “King and rook are on original squares” is insufficient after either has moved.
4. **Why is en passant tricky?** The captured pawn is removed from a different square, potentially exposing a rook or bishop attack. The candidate must apply the entire move, not just relocate one piece.
5. **What does promotion change?** The move includes a valid promotion choice and creates the resulting piece before attack/status evaluation. It is not merely a UI label change.
6. **What must undo restore?** Captures, board cells, side to move, status, castling rights, en-passant target and counters/history needed by supported draw rules. The Move coordinates alone are insufficient.
7. **Does Board.copy need deep copies?** All mutable position state must be isolated. Immutable piece values can be shared, but shared mutable fields must not leak candidate changes into the live position.
8. **What about complete product implementation?** Delegate rules to a tested chess library and wrap its API for UI, history and persistence. This guide teaches ownership and interview reasoning, not a replacement production engine.

**Test oracles:** blocked rook, friendly capture, wrong turn and exposed king all preserve the complete position and history. A legal move changes turn exactly once. Restricted mate/stalemate fixtures must not rely on omitted promotion, castling or en-passant responses.

**Final rehearsal:** explain the pinned-rook position, draw candidate versus live state, write the four-case status table, then state completeness limits before discussing piece polymorphism.