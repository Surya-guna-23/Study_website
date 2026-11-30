---
title: Build and rehearse an LLD playbook
sidebar_position: 4
description: A reusable source-aware authoring prompt and quality checklist for beginner-first LLD interview guides.
---

# Build and rehearse an LLD playbook

Use [Parking Lot](case-studies/parking-lot.md) as the extended example and [Tic Tac Toe](case-studies/tic-tac-toe.md) as the smaller example. Depth means explaining decisions and failures, not giving every problem the same number of classes or pages.

## Reusable authoring prompt

Replace the bracketed inputs before using this prompt. For an existing site, provide the current guide and its interactive lesson so names and contracts can remain aligned.

```text
Create or improve a beginner-first LLD interview playbook for [PROBLEM].

Inputs:
- Existing guide: [PATH OR CONTENT]
- Existing interactive lesson: [PATH OR NONE]
- Supplied PDFs and notes: [EXACT URLS OR NONE]
- Supplied code: [URL, PINNED COMMIT AND RELEVANT FILES OR NONE]
- Audience: beginner who must understand, draw, speak, code and defend
- Interview duration: [35-45 MINUTES OR OTHER]
- Language and rules scope: [JAVA, REQUIREMENTS, EXCLUSIONS]
- Validation constraints: [COMMANDS, NO NETWORK/SERVER IF REQUIRED]

Review the actual material before making source claims:
1. Reuse verified cached PDFs when available; otherwise access only the
   supplied public URLs. Do not request credentials or bypass restrictions.
2. Distinguish downloaded, extracted, fully text-read, visually inspected,
   statically code-reviewed, compiled and behavior-tested. Report each honestly.
3. Read complete extracted text for relevant case PDFs, not only openings.
   Identify missing/empty extraction and uninspected image diagrams explicitly.
4. Record page numbers and pinned files for source observations. Identify
   contradictory requirements, naming differences and demo shortcuts.
5. If no PDF exists or a source is inaccessible, say so and provide an
   original teaching model without inventing review evidence.
6. Do not republish complete third-party PDFs or implementations. Write
   original explanations and short original examples; retain source links.

Build one coherent teaching model:
- Choose explicit assumptions and one recommended first class diagram.
- Keep names, ownership, states and calls consistent across diagram,
  runtime, Java and script. Explain any simplification or alternate model.
- Separate source facts, teaching choices and production extensions.
- Do not label a local lock as a distributed guarantee, a timeout as a
  definite failure, or a stub as a working integration.
- Use a proven domain library for a complete product engine when appropriate;
  mark restricted interview examples as restricted, not production-ready.

Required guide sections:
1. BEGINNER START HERE: first-read and full-script links; a ten-stage
   roadmap with exact existing section anchors, learning objective and
   ready-to-move-on checkpoint. Mark essentials versus advanced material.
2. Problem opening: actors, complete use case, boundary and exclusions.
3. Requirements and questions: answers to plausible clarifications, states,
   invariants, identity, time/money rules and rejected-input behavior.
4. Source interpretation: scoped evidence and explicit differences from
   the teaching model. Never imply all linked files were reviewed.
5. Responsibilities: each object owns, does not own, and collaborates with.
6. Recommended minimal Mermaid class diagram with relationships.
7. Progressive whiteboard steps: DRAW, WRITE INSIDE, SAY THIS, WHY,
   interviewer checkpoint and what to add next.
8. Complete ready-to-speak presentation: opening, clarification, objects,
   relationships, success, failure, code, patterns, trade-offs and close.
   Supply actual sentences, not merely 'explain the design'.
9. Runtime: numbered method calls plus a Mermaid success/failure sequence;
   use a concrete worked trace with numeric or temporal expected results.
10. Original critical Java method: context, collaborator contracts, guards,
    mutation/commit point, failure behavior, complexity where meaningful,
    and what is deliberately omitted. Explain non-obvious decisions.
11. Patterns: primary, optional and avoid; name the actual variation or
    lifecycle that justifies a pattern and a simpler alternative.
12. At least eight answered problem-specific follow-ups. Include identity,
    concurrency, stale inputs, recovery and domain rules where applicable.
13. Concrete test oracles: input, resulting state, side effects and what
    must stay unchanged. Include rejection, replay and boundary cases.
14. Three practice rounds and a short final rehearsal/revision checklist.

Preserve useful existing material and stable anchors. Do not pad with
generic pattern definitions or copy the same failure story into every case.
Keep advanced material clearly optional so the first study route is usable.

Before claiming completion:
- Manually check worked arithmetic and domain-rule consistency.
- Compile touched Markdown/MDX, check local links and anchors, render Mermaid.
- Run the project's production build and relevant scoped checks.
- Do not start a server if the constraints prohibit ports; use offline checks.
- Report exactly what ran, what passed and what remains unverified.
- Do not claim Java execution unless it actually occurred.
- Give short factual milestones while working, not background-progress claims.
```

## Quality gate

| Gate | A useful question | Failing example |
|---|---|---|
| Evidence | Can I locate the source of this claim? | “The PDF handles retries” after reading only its title |
| Scope | Which rules are deliberately omitted? | A restricted chess model called a complete engine |
| Ownership | Who can mutate the invariant? | Two services directly editing the same stock counters |
| Consistency | Does the method shown match the diagram's contract? | A selector described as an atomic reservation |
| Runtime | Can I trace concrete state through each call? | A class list without an executable flow |
| Failure | What definitely happened, and what remains unknown? | Refunding automatically after uncertain physical delivery |
| Pattern | What variation justifies the abstraction? | Singleton added because only one instance is needed |
| Teaching | Can I speak while adding the next box? | A finished giant UML with no drawing order |
| Testing | What exact result must the test observe? | “Test concurrency” without a count or ownership oracle |

## Rehearsal prompt

```text
Act as an interviewer for [PROBLEM] using [GUIDE]. Ask one question at a
time and wait for my answer. Start with requirements, then ask me to draw
the minimum classes, trace success and rejection, explain the critical
method, and defend one design decision. Do not reveal the guide's answer
before I attempt it. When I finish, identify concrete gaps in ownership,
invariants, source claims and failure handling. Give one corrective exercise
with an expected result. Do not score me on memorizing class names verbatim.
```

## Validation boundaries

Compiling a document checks its syntax; rendering a diagram checks its notation. Neither proves that the Java snippet compiles or that a payment, device or concurrent protocol is correct. The case guides' example tests are exercises and expected results unless an execution report explicitly states otherwise.