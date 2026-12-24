// Allow at most `limit` requests in the last `windowSec` seconds.
function slidingWindow(state, now, limit, windowSec) {
  const old = state ? state.times : [];

  // forget requests that are outside the window
  const times = old.filter((t) => t > now - windowSec);

  const allowed = times.length < limit;
  if (allowed) times.push(now); // blocked requests are not counted

  return { allowed, remaining: limit - times.length, state: { times } };
}

module.exports = slidingWindow;
