const redis = require("../config/redis");

// runs after the response is sent, so the client doesn't wait for it
function logger(req, res, next) {
  const start = performance.now();

  res.on("finish", () => {
    const totalMs = performance.now() - start;
    console.log(
      `${req.method} ${req.path} ${res.statusCode} ${totalMs.toFixed(1)}ms`,
    );

    const { checkMs } = res.locals;
    // checkMs is missing if the request never reached the limit check
    if (checkMs === undefined) return;

    const result = res.statusCode === 429 ? "blocked" : "allowed";

    redis
      .multi()
      .hIncrBy("stats", result, 1)
      .lPush("latency:total", totalMs.toFixed(2))
      .lTrim("latency:total", 0, 999) // keep only the last 1000
      .lPush("latency:check", checkMs.toFixed(2))
      .lTrim("latency:check", 0, 999)
      .exec()
      .catch((err) => console.log("Stats error:", err.message));
  });

  next();
}

module.exports = logger;
