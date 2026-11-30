---
sidebar_position: 3
title: Promise.all
---

# Promise.all Polyfill

A custom implementation of `Promise.all` that resolves when **all** promises resolve, or rejects as soon as **any** one rejects.

This standalone helper uses native promises and accepts an iterable. Result order follows input position, not completion order. Rejecting the aggregate does not cancel the remaining work. Native static-method subclass behavior is outside this example.

## Visual model

```mermaid
flowchart TD
    Input["Slow A, fast B, ordinary C"] --> Adopt["Promise.resolve for each input"]
    Adopt --> A["A completes last: slot 0"]
    Adopt --> B["B completes first: slot 1"]
    Adopt --> C["C reaction: slot 2"]
    A --> Count["Decrease remaining"]
    B --> Count
    C --> Count
    Count --> Ready{"All fulfilled?"}
    Ready -->|Yes| Result["Return A, B, C in input order"]
    Adopt -->|Any rejection| Fail["Reject aggregate, other work continues"]
```

## Implementation

```js
function Promiseall(promises) {
    return new Promise((resolve, reject) => {
        const result = [];
        let remaining = 1;
        let index = 0;
        for (const promise of promises) {
            const position = index++;
            remaining++;
            Promise.resolve(promise).then((value) => {
                result[position] = value;
                remaining--;
                if (remaining === 0) resolve(result);
            }, reject);
        }
        remaining--;
        if (remaining === 0) resolve(result);
    });
}
```

## Usage

```js
const p1 = Promise.resolve(10);
const p2 = new Promise(res => setTimeout(() => res(20), 1000));
const p3 = 30; // non-promise value

Promiseall([p1, p2, p3])
    .then(console.log); // [10, 20, 30]
```

## Key Points

- Wraps each item with `Promise.resolve()` to handle non-promise values
- Uses an index-based approach to maintain the **order** of results
- A `remaining` counter tracks unfinished inputs; the initial sentinel also covers empty iterables
- Rejects immediately on the **first** rejection

## Reasoning and edge cases

`for...of` visits array holes as `undefined`; `forEach` skips them and can leave a length-based counter waiting forever. A thrown iterator error rejects through the native executor's exception handling. The final sentinel decrement lets empty input resolve without special array-only logic.

| Input | Expected outcome |
|---|---|
| Empty array or Set | Fulfill with `[]` |
| Sparse array of length 2 | Fulfill with `[undefined, undefined]` |
| Set containing 1 and 2 | Fulfill with `[1, 2]` in iteration order |
| Rejection plus slow operation | Reject without canceling the slow operation |
| Non-iterable object | Reject with TypeError |

For `[slow(10), fast(20), 30]`, the result is `[10, 20, 30]`. O(n) setup/storage describes bookkeeping, not network duration. An infinite synchronous iterable never finishes enumeration and is not a useful input.
