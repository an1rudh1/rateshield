const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const db = require("../config/db");
const redis = require("../config/redis");

const load = (file) =>
  fs.readFileSync(path.join(__dirname, "../lua", file), "utf8");

const scripts = {
  token_bucket: load("tokenBucket.lua"),
  sliding_window: load("slidingWindow.lua"),
  leaky_bucket: load("leakyBucket.lua"),
};

// longest matching prefix wins. /users matches /users/5 but not /usersAdmin
async function findRoute(method, urlPath) {
  const result = await db.query(
    `SELECT id, target_url FROM routes
     WHERE enabled AND http_method = $1
       AND ($2 = path_prefix OR starts_with($2, rtrim(path_prefix, '/') || '/'))
     ORDER BY length(path_prefix) DESC
     LIMIT 1`,
    [method, urlPath],
  );
  return result.rows[0];
}

async function findLimit(clientId, routeId) {
  const result = await db.query(
    `SELECT algorithm, max_requests, window_seconds FROM rate_limits
     WHERE client_id = $1 AND route_id = $2`,
    [clientId, routeId],
  );
  return result.rows[0];
}

async function rateLimit(req, res, next) {
  // stops tricks like /users/../secret reaching a different backend path
  if (new URL("http://x" + req.originalUrl).pathname !== req.path) {
    return res.status(400).json({ error: "Bad path" });
  }

  const route = await findRoute(req.method, req.path);
  if (!route) {
    return res.status(404).json({ error: "Route not found" });
  }

  const limit = await findLimit(req.customer.id, route.id);
  if (!limit) {
    return res.status(403).json({ error: "No access to this route" });
  }

  const key = `limit:${limit.algorithm}:${req.customer.id}:${route.id}`;

  try {
    const start = performance.now();
    const [allowed, remaining] = await redis.eval(scripts[limit.algorithm], {
      keys: [key],
      arguments: [
        String(limit.max_requests),
        String(limit.window_seconds),
        crypto.randomUUID(),
      ],
    });

    res.locals.checkMs = performance.now() - start;
    res.set("X-RateLimit-Remaining", String(remaining));

    if (!allowed) {
      return res.status(429).json({ error: "Too many requests" });
    }
  } catch (err) {
    console.log("Redis error:", err.message);
    return res.status(503).json({ error: "Service unavailable" });
  }

  req.apiRoute = route; // the gateway needs target_url
  next();
}

module.exports = rateLimit;
