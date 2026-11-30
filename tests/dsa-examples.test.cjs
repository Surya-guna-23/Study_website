const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function example(topic, symbol) {
  const source = fs.readFileSync(path.join(__dirname, '../docs/dsa', `${topic}.mdx`), 'utf8');
  const blocks = [...source.matchAll(/```js\r?\n([\s\S]*?)```/g)];
  const block = blocks.find((match) => new RegExp(`(?:var|const|function) ${symbol}\\b`).test(match[1]));
  assert.ok(block, `Missing displayed example: ${symbol}`);
  return vm.runInNewContext(`${block[1]}\n${symbol}`, {});
}

test('climbing stairs variants agree on recurrence and base cases', () => {
  for (const symbol of ['climbStairsRec', 'climbStairsMemo', 'climbStairsTab', 'climbStairs']) {
    const solve = example('dynamic-programming/climbing-stairs', symbol);
    for (const [input, expected] of [[1, 1], [2, 2], [3, 3], [5, 8]]) assert.equal(solve(input), expected, symbol);
  }
});
test('coin change finds nongreedy optimum and unreachable amounts', () => {
  for (const symbol of ['coinChangeMemo', 'coinChange']) {
    const solve = example('dynamic-programming/coin-change', symbol);
    assert.equal(solve([1, 3, 4], 6), 2);
    assert.equal(solve([2], 3), -1);
    assert.equal(solve([2], 0), 0);
  }
});
test('house robber variants preserve adjacency constraints', () => {
  for (const symbol of ['robRec', 'robMemo', 'robTab', 'rob']) {
    const solve = example('dynamic-programming/house-robber', symbol);
    assert.equal(solve([2, 7, 9, 3, 1]), 12);
    assert.equal(solve([5]), 5);
    assert.equal(solve([2, 1, 1, 2]), 4);
  }
});
test('LIS variants agree on strictness and tail replacement', () => {
  for (const symbol of ['lengthOfLIS', 'lengthOfLISFast']) {
    const solve = example('dynamic-programming/longest-increasing-subsequence', symbol);
    assert.equal(solve([2, 2, 2]), 1);
    assert.equal(solve([3, 5, 2, 6]), 3);
    assert.equal(solve([10, 9, 2, 5, 3, 7, 101, 18]), 4);
  }
});
test('group reversal preserves incomplete suffixes without cycles', () => {
  const solve = example('linked-list/reverse-nodes-in-k-group', 'reverseKGroup');
  for (const [size, expected] of [[1, [1, 2, 3, 4, 5]], [2, [2, 1, 4, 3, 5]], [5, [5, 4, 3, 2, 1]]]) {
    const head = [1, 2, 3, 4, 5].reduceRight((next, val) => ({val, next}), null);
    const actual = [];
    const seen = new Set();
    for (let node = solve(head, size); node; node = node.next) {
      assert.ok(!seen.has(node), 'Cycle introduced by reversal');
      seen.add(node);
      actual.push(node.val);
    }
    assert.deepEqual(actual, expected);
  }
});
test('combination sum allows reuse without duplicate permutations', () => {
  const solve = example('backtracking/combination-sum', 'combinationSum');
  assert.deepEqual(JSON.parse(JSON.stringify(solve([2, 3], 7))), [[2, 2, 3]]);
  assert.deepEqual(JSON.parse(JSON.stringify(solve([2], 3))), []);
});

test('spatial illustration answers match the displayed algorithms', () => {
  const median = example('binary-search/median-of-two-sorted-arrays', 'findMedianSortedArrays');
  const water = example('two-pointers/trapping-rain-water', 'trap');
  const lis = example('dynamic-programming/longest-increasing-subsequence', 'lengthOfLISFast');
  assert.equal(median([1, 4, 7], [2, 3, 5, 6]), 4);
  assert.equal(water([3, 0, 2, 0, 4]), 7);
  assert.equal(lis([3, 5, 2]), 2);
});