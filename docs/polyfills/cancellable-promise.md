---
sidebar_position: 5
title: Cancellable Promise
---

# Cancellable Promise

A promise has no native `cancel()` operation. Cancellation must settle what the caller awaits **and** ask the underlying work to stop. Ignoring resolve/reject calls leaves awaiters pending forever and does not stop a timer or request.

This wrapper rejects cancellation with AbortError and passes an AbortSignal to its executor for cooperative cleanup. It cannot undo effects already performed by work that ignores the signal.

## State and resource model

```mermaid
flowchart TD
    Start["Create promise and AbortController"] --> Pending["Operation pending"]
    Pending -->|Resolve or reject| Locked["First outcome locked"]
    Pending -->|Cancel| Reject["Lock AbortError rejection"]
    Reject --> Abort["Signal notifies operation"]
    Abort --> Cleanup["Operation clears timer or aborts request"]
    Locked -->|Later cancel| Noop["No change"]
```

## Implementation

```js
function cancellablePromise(executor) {
    const controller = new AbortController();
    let locked = false;
    let rejectPending;
    const promise = new Promise((resolve, reject) => {
        rejectPending = reject;
        const resolveOnce = (value) => {
            if (locked) return;
            locked = true;
            resolve(value);
        };
        const rejectOnce = (reason) => {
            if (locked) return;
            locked = true;
            reject(reason);
        };
        try { executor(resolveOnce, rejectOnce, controller.signal); }
        catch (error) { rejectOnce(error); }
    });

    return {
        promise,
        cancel() {
            if (locked) return;
            locked = true;
            const reason = new DOMException('Operation cancelled', 'AbortError');
            rejectPending(reason);
            controller.abort(reason);
        }
    };
}
```

## Usage

```js
const { promise, cancel } = cancellablePromise((resolve, reject, signal) => {
    const onAbort = () => clearTimeout(timer);
    const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve('Done');
    }, 2000);
    signal.addEventListener('abort', onAbort, {once: true});
});

promise.catch((error) => console.log(error.name));
cancel(); // AbortError; the timer is cleared
```

## Key Points

| Event | Caller outcome | Underlying work |
|---|---|---|
| Cancel before resolution | Reject once with AbortError | Receives an abort signal |
| Cancel twice | Same rejection | No second abort effect |
| Resolve, then cancel | First resolution remains | No abort requested |
| Executor throws | Reject with its error | Executor must clean partial setup if necessary |
| Work ignores signal | Caller sees cancellation | Work may continue |

For fetch, pass the provided signal to `fetch(url, {signal})`. Attach rejection handling before canceling. Resolving with a pending thenable locks this wrapper to adoption; cancellation after that is deliberately a no-op even if the thenable has not settled. Allowing cancellation during adoption requires a different explicitly chosen contract.

**Practice:** verify the rejection name and cleanup-call count, test cancel after fulfillment, and prove cooperative timer cleanup prevents the callback from running. Do not equate abandoning a promise with stopping network work.
