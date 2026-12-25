const express = require("express");
const crypto = require("crypto");
const db = require("../config/db");
const redis = require("../config/redis");

const router = express.Router();

//admin can use these api
// only for admin access

router.use((req, res, next) => {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get("x-admin-key") !== key) {
    return res.status(401).json({ error: "Wrong admin key" });
  }
  next();
});

router.use(express.json());

router.get("/clients", async (req, res) => {
  const result = await db.query(
    "SELECT id, name, status FROM clients ORDER BY id",
  );
  res.json(result.rows);
});

router.post("/clients", async (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: "Name is required" });

  const apiKey = crypto.randomBytes(24).toString("hex");
  const hash = crypto.createHash("sha256").update(apiKey).digest("hex");

  const result = await db.query(
    "INSERT INTO clients (name, api_key_hash) VALUES ($1, $2) RETURNING id, name",
    [name, hash],
  );

  // the real key is shown only this once
  res.status(201).json({ ...result.rows[0], apiKey });
});

router.get("/routes", async (req, res) => {
  const result = await db.query(
    "SELECT id, path_prefix, http_method, target_url FROM routes ORDER BY id",
  );
  res.json(result.rows);
});

router.post("/routes", async (req, res) => {
  const { path_prefix, http_method, target_url } = req.body || {};

  if (!path_prefix || !target_url || !/^https?:\/\//.test(target_url)) {
    return res.status(400).json({ error: "Give a path and a full target URL" });
  }
  if (/^\/(admin|health|dashboard)(\/|$)/.test(path_prefix)) {
    return res.status(400).json({ error: "This path is reserved" });
  }

  const result = await db.query(
    `INSERT INTO routes (path_prefix, http_method, target_url)
     VALUES ($1, $2, $3) RETURNING *`,
    [path_prefix, http_method, target_url.replace(/\/+$/, "")],
  );
  res.status(201).json(result.rows[0]);
});

router.get("/limits", async (req, res) => {
  const result = await db.query(
    `SELECT c.name AS client, r.http_method, r.path_prefix,
            l.algorithm, l.max_requests, l.window_seconds
     FROM rate_limits l
     JOIN clients c ON c.id = l.client_id
     JOIN routes r ON r.id = l.route_id
     ORDER BY l.id`,
  );
  res.json(result.rows);
});

// creates a limit, or updates it if this client and route already have one
router.put("/limits", async (req, res) => {
  const { client_id, route_id, algorithm, max_requests, window_seconds } =
    req.body || {};

  const result = await db.query(
    `INSERT INTO rate_limits (client_id, route_id, algorithm, max_requests, window_seconds)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (client_id, route_id)
     DO UPDATE SET algorithm = $3, max_requests = $4, window_seconds = $5
     RETURNING *`,
    [client_id, route_id, algorithm, max_requests, window_seconds],
  );
  res.json(result.rows[0]);
});

// p95 = 95% of requests were this fast or faster
function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  return sorted[Math.ceil((p / 100) * sorted.length) - 1];
}

async function latency(key) {
  const values = await redis.lRange(key, 0, -1);
  const sorted = values.map(Number).sort((a, b) => a - b);
  return { p95: percentile(sorted, 95), p99: percentile(sorted, 99) };
}

router.get("/stats", async (req, res) => {
  const counts = await redis.hGetAll("stats");

  res.json({
    allowed: Number(counts.allowed || 0),
    blocked: Number(counts.blocked || 0),
    total: await latency("latency:total"),
    check: await latency("latency:check"),
  });
});

// turn database errors into clear messages
router.use((err, req, res, next) => {
  if (err.code === "23505") {
    return res.status(409).json({ error: "It already exists" });
  }
  // 22xxx = bad value, 23xxx = broke a table rule
  if (err.code?.startsWith("22") || err.code?.startsWith("23")) {
    return res.status(400).json({ error: "Invalid input" });
  }
  next(err);
});

module.exports = router;
