---
sidebar_position: 1
title: Introduction
---

# JavaScript Polyfills

Welcome to the Polyfills section! Here you'll re-implement core JavaScript features **from scratch** to understand how they work under the hood — exactly the kind of question that shows up in frontend interviews.

## What's covered

- **Promise** — build the Promise class with `then`, `catch`, and state transitions
- **Promise.all** — resolve an array of promises, failing fast on the first rejection
- **Promise.race** — settle as soon as the first promise settles
- **Cancellable Promise** — add cancellation semantics on top of a promise

Each page includes the problem, a clean implementation, an explanation of the tricky parts, and usage examples.

## Choose the right operation

```mermaid
flowchart TD
	Need["What must the caller wait for?"] --> One["One eventual value: Promise"]
	Need --> Every["Every input succeeds: Promise.all"]
	Need --> First["First settlement: Promise.race"]
	Need --> Stop["Stop work: AbortSignal and explicit rejection"]
```

Read [Promise](promise.md) for settlement and microtasks, [all](promise-all.md) for ordered aggregation, [race](promise-race.md) for competing outcomes, then [cancellation](cancellable-promise.md) for resource cleanup. Settling a promise and stopping work are different actions.

These original learning examples are not certified native replacements. The constructor is from scratch; the combinators and cancellation wrapper use native Promise. The displayed JavaScript is checked by `npm run test:polyfills`.
