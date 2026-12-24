// Each request adds 1 unit of water. Water leaks out at a fixed rate.
// If there is no room, the request is rejected.
function leakyBucket(state, now, limit, windowSec) {
  let { water, last } = state || { water: 0, last: now };

  const leakRate = limit / windowSec; // units per second
  water = Math.max(0, water - (now - last) * leakRate);

  const allowed = water + 1 <= limit;
  if (allowed) water += 1;

  return {
    allowed,
    remaining: Math.floor(limit - water),
    state: { water, last: now },
  };
}

module.exports = leakyBucket;
