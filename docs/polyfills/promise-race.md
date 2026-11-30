---
sidebar_position: 4
title: Promise.race
---

# Promise.race Polyfill

A custom implementation of `Promise.race` that resolves or rejects as soon as the **first** promise settles.

More precisely, the first processed settlement reaction wins. Already-settled inputs queue reactions in iteration order. This helper uses native promises and does not implement native static-method subclass behavior.

## Visual model

![Two microtask queues compare direct rejection handling with an extra catch hop: rejected input A wins correctly only when both handlers attach in the same then call.](/img/concepts/race-microtask-order.svg)

Both inputs are already settled when iteration attaches reactions, so A's reaction is queued before B's. In the incorrect lower row, A's first job only forwards rejection to an intermediate promise; the actual `reject` callback waits behind B. This concrete queue explains why an apparently equivalent refactor changes the winner.

```mermaid
sequenceDiagram
    participant Inputs
    participant Microtasks
    participant Result
    Inputs->>Microtasks: attach fulfillment and rejection directly
    Microtasks->>Result: first processed reaction settles race
    Microtasks->>Result: later settlement attempt
    Note over Result: later attempts have no effect
```

Do not attach rejection on a separate `.catch()` after `.then()`: that adds an extra microtask hop. An already fulfilled second input can then incorrectly beat an already rejected first input.

## Implementation

```js
function Promiserace(promises) {
    return new Promise((resolve, reject) => {
        for (const promise of promises) {
            Promise.resolve(promise).then(resolve, reject);
        }
    });
}
```

## Usage

```js
const p1 = Promise.resolve(10);
const p2 = new Promise(res => setTimeout(() => res(20), 1000));
const p3 = 30; // non-promise value

Promiserace([p1, p2, p3])
    .then(console.log)
    .catch(console.error);
```

## Key Points

- The first promise to settle (resolve or reject) wins
- Subsequent settlements are ignored because a `Promise` can only settle once
- Non-promise values are adopted with `Promise.resolve()`; the race's reaction still runs in a microtask, not inline

## Boundaries to test

| Input | Expected outcome |
|---|---|
| `[]` | Pending forever: no input can win |
| `[Promise.reject('no'), Promise.resolve('yes')]` | Reject with `'no'` |
| `[Promise.resolve('yes'), Promise.reject('no')]` | Fulfill with `'yes'` |
| `[42]` | Fulfill with 42 asynchronously |
| Non-iterable object | Reject with TypeError |

**Timeout is not cancellation.** If a timer wins against fetch, the request continues unless an AbortSignal requests cancellation. Clear obsolete timers separately. Race waits for first settlement; `Promise.any` instead seeks the first fulfillment.
