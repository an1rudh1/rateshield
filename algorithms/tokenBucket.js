// Each request takes 1 token. Tokens come back slowly over time.
// now is in seconds
function tokenBucket(state, now, limit, windowSec) {
  // a new client starts with a full bucket
  let { tokens, last } = state || { tokens: limit, last: now };

  const refillRate = limit / windowSec; // tokens per second
  tokens = Math.min(limit, tokens + (now - last) * refillRate);

  const allowed = tokens >= 1;
  if (allowed) tokens -= 1;

  return {
    allowed,
    remaining: Math.floor(tokens),
    state: { tokens, last: now },
  };
}

module.exports = tokenBucket;
