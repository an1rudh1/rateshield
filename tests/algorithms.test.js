const test = require("node:test");
const assert = require("node:assert");
const tokenBucket = require("../algorithms/tokenBucket");
const slidingWindow = require("../algorithms/slidingWindow");
const leakyBucket = require("../algorithms/leakyBucket");

// send one request at each time, return true/false for each
// limit is 5 requests per 10 seconds
function run(algorithm, times) {
  let state;
  return times.map((now) => {
    const result = algorithm(state, now, 5, 10);
    state = result.state;
    return result.allowed;
  });
}

const burst = [0, 0, 0, 0, 0, 0];
const fiveThenBlock = [true, true, true, true, true, false];

for (const algorithm of [tokenBucket, slidingWindow, leakyBucket]) {
  test(`${algorithm.name}: allows 5, blocks the 6th`, () => {
    assert.deepStrictEqual(run(algorithm, burst), fiveThenBlock);
  });

  test(`${algorithm.name}: allows again after a full window`, () => {
    assert.strictEqual(run(algorithm, [...burst, 10]).at(-1), true);
  });
}

test("after 2 seconds the two buckets allow one more, sliding window does not", () => {
  const times = [...burst, 2];
  assert.strictEqual(run(tokenBucket, times).at(-1), true);
  assert.strictEqual(run(leakyBucket, times).at(-1), true);
  assert.strictEqual(run(slidingWindow, times).at(-1), false);
});
