const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function example(file, symbol) {
  const text = fs.readFileSync(path.join(__dirname, '../docs/polyfills', file), 'utf8');
  const code = text.match(/```js\r?\n([\s\S]*?)```/)[1];
  return vm.runInNewContext(`${code}\n${symbol}`, {Promise, queueMicrotask, TypeError, DOMException, AbortController});
}
const MyPromise = example('promise.md', 'mypromise');
const all = example('promise-all.md', 'Promiseall');
const race = example('promise-race.md', 'Promiserace');
const cancellable = example('cancellable-promise.md', 'cancellablePromise');

test('promise reactions are asynchronous, independent and chainable', async () => {
  const order = [];
  const promise = new MyPromise((resolve) => { order.push('executor'); resolve(3); });
  const first = promise.then((value) => { order.push('handler'); return value * 2; });
  const second = promise.then((value) => value + 1);
  order.push('stack');
  assert.deepEqual(order, ['executor', 'stack']);
  assert.equal(await first, 6);
  assert.equal(await second, 4);
  assert.notEqual(first, promise);
});
test('promise adopts thenables and locks the first resolution', async () => {
  const promise = new MyPromise((resolve, reject) => {
    resolve({then(done, fail) { done(7); fail('late'); throw Error('late'); }});
    reject('ignored');
  });
  assert.equal(await promise, 7);
  assert.equal(await new MyPromise((resolve) => resolve(Promise.resolve(9))), 9);
});
test('promise propagates executor, handler and then-getter errors', async () => {
  await assert.rejects(Promise.resolve(new MyPromise(() => { throw Error('executor'); })), /executor/);
  await assert.rejects(Promise.resolve(new MyPromise((resolve) => resolve(1)).then(() => { throw Error('handler'); })), /handler/);
  await assert.rejects(Promise.resolve(new MyPromise((resolve) => resolve({get then() { throw Error('getter'); }}))), /getter/);
  assert.equal(await new MyPromise((resolve) => resolve(5)).then(), 5);
  assert.equal(await new MyPromise((resolve, reject) => reject('reason')).catch((reason) => reason), 'reason');
});
test('self-resolution rejects rather than recursing', async () => {
  const parent = new MyPromise((resolve) => resolve(1));
  let child;
  child = parent.then(() => child);
  await assert.rejects(Promise.resolve(child), TypeError);
});
test('all accepts iterables, holes, empty input and preserves input order', async () => {
  assert.deepEqual(Array.from(await all([])), []);
  assert.deepEqual(Array.from(await all(new Array(2))), [undefined, undefined]);
  assert.deepEqual(Array.from(await all(new Set([1, 2]))), [1, 2]);
  let finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  const aggregate = all([pending, 2]);
  finish(1);
  assert.deepEqual(Array.from(await aggregate), [1, 2]);
  await assert.rejects(all({}), {name: 'TypeError'});
  await assert.rejects(all([Promise.reject(Error('no'))]), /no/);
});
test('race preserves rejection order and empty race stays pending', async () => {
  await assert.rejects(race([Promise.reject(Error('first')), Promise.resolve('later')]), /first/);
  assert.equal(await race([Promise.resolve('first'), Promise.reject(Error('later'))]), 'first');
  assert.equal(await race([42]), 42);
  await assert.rejects(race(null), {name: 'TypeError'});
  let settled = false;
  race([]).then(() => { settled = true; }, () => { settled = true; });
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(settled, false);
});
test('cancellation rejects once and requests cleanup', async () => {
  let cleaned = 0;
  const task = cancellable((resolve, reject, signal) => {
    signal.addEventListener('abort', () => { cleaned++; });
  });
  const result = assert.rejects(task.promise, {name: 'AbortError'});
  task.cancel();
  task.cancel();
  await result;
  assert.equal(cleaned, 1);
});
test('cancellation cannot replace resolution or executor failure', async () => {
  const task = cancellable((resolve) => resolve(4));
  task.cancel();
  assert.equal(await task.promise, 4);
  const failed = cancellable(() => { throw Error('executor'); });
  await assert.rejects(failed.promise, /executor/);
});