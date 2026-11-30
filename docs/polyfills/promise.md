---
sidebar_position: 2
title: Promise
---

# Promise Polyfill

A promise records an eventual outcome. Its executor runs immediately, but `.then()` handlers run in microtasks after the current stack. Every `.then()` returns a **new promise**, so returned values and thrown errors become the next computation's outcome.

This original learning implementation covers settlement, multiple subscribers, chaining, thenable adoption and errors. It is not a complete native replacement: static combinators, species/subclass semantics and host unhandled-rejection tracking are omitted. Use native Promise in application code.

## State and execution order

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Fulfilled: resolve ordinary value
    Pending --> Rejected: reject or executor throws
    Pending --> Adopting: resolve thenable
    Adopting --> Fulfilled: adopted value fulfills
    Adopting --> Rejected: adopted value rejects
```

Adopting is an explanatory phase, not an extra settled state. Resolving with a pending thenable locks the resolution decision even before its outcome is known. A later rejection cannot override it.

```mermaid
sequenceDiagram
    participant Stack
    participant Parent
    participant Microtasks
    participant Child
    Stack->>Parent: executor runs now
    Stack->>Parent: then returns a new child
    Parent->>Microtasks: queue reactions after settlement
    Note over Stack: current stack finishes
    Microtasks->>Child: adopt handler return value
    Note over Child: handler throws means child rejects
```

## Implementation

```js
class mypromise {
    #state = 'pending';
    #value;
    #handlers = [];

    constructor(executor) {
        if (typeof executor !== 'function') throw new TypeError('Executor required');
        let locked = false;
        const resolve = (value) => {
            if (locked) return;
            locked = true;
            this.#adopt(value);
        };
        const reject = (reason) => {
            if (locked) return;
            locked = true;
            this.#settle('rejected', reason);
        };
        try { executor(resolve, reject); } catch (error) { reject(error); }
    }

    #adopt(value) {
        if (value === this) {
            this.#settle('rejected', new TypeError('Promise cannot resolve to itself'));
            return;
        }
        if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
            let then;
            try { then = value.then; } catch (error) {
                this.#settle('rejected', error);
                return;
            }
            if (typeof then === 'function') {
                let called = false;
                queueMicrotask(() => {
                    try {
                        then.call(value, (next) => {
                            if (called) return;
                            called = true;
                            this.#adopt(next);
                        }, (reason) => {
                            if (called) return;
                            called = true;
                            this.#settle('rejected', reason);
                        });
                    } catch (error) {
                        if (!called) {
                            called = true;
                            this.#settle('rejected', error);
                        }
                    }
                });
                return;
            }
        }
        this.#settle('fulfilled', value);
    }

    #settle(state, value) {
        if (this.#state !== 'pending') return;
        this.#state = state;
        this.#value = value;
        for (const handler of this.#handlers) this.#enqueue(handler);
        this.#handlers = [];
    }

    #enqueue(handler) {
        queueMicrotask(() => {
            const callback = this.#state === 'fulfilled' ? handler.onFulfilled : handler.onRejected;
            try {
                if (typeof callback === 'function') handler.resolve(callback(this.#value));
                else if (this.#state === 'fulfilled') handler.resolve(this.#value);
                else handler.reject(this.#value);
            } catch (error) { handler.reject(error); }
        });
    }

    then(onFulfilled, onRejected) {
        return new mypromise((resolve, reject) => {
            const handler = {onFulfilled, onRejected, resolve, reject};
            if (this.#state === 'pending') this.#handlers.push(handler);
            else this.#enqueue(handler);
        });
    }

    catch(onRejected) { return this.then(undefined, onRejected); }
}
```

## Usage

```js
const example = new mypromise((resolve, reject) => {
    setTimeout(() => { resolve(3) }, 1000);
});

example.then((res) => console.log(res)); // 3
```

## Key Points

| Decision | Why it matters | Test |
|---|---|---|
| One resolution lock | First resolve/reject wins even during adoption | Resolve a pending thenable, then reject |
| Handler list | Multiple subscribers independently observe one result | Register two `.then()` handlers |
| New child per `.then()` | Returned values and errors belong to a new computation | Return 6, then throw in the next callback |
| Microtask reactions | Handlers never run inline with `.then()` | Synchronous log precedes handler log |
| Read `then` once | A getter may throw or change between reads | A throwing `then` getter rejects |
| Thenable callback guard | Untrusted thenables may invoke both callbacks | Fulfill, reject, then throw |

**Worked order:** the executor logs `executor`, resolves 3, and a handler is registered; the current stack logs `stack`; the handler later receives 3. `example.then(value => value * 2)` returns a child fulfilled with 6, leaving the parent at 3.

**Practice:** test missing handlers, two subscribers, executor errors, returned native promises and self-resolution. The examples are checked by `npm run test:polyfills`; focused tests are not full standards-conformance certification.
