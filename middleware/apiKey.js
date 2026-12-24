const crypto = require("crypto");
const db = require("../config/db");

// finds out who is calling
async function apiKey(req, res, next) {
  const key = req.get("x-api-key");
  if (!key) {
    return res.status(401).json({ error: "API key missing" });
  }

  // the database only has the hash, so hash what we got and compare
  const hash = crypto.createHash("sha256").update(key).digest("hex");

  const result = await db.query(
    "SELECT id, name FROM clients WHERE api_key_hash = $1 AND status = 'active'",
    [hash],
  );

  if (result.rows.length === 0) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  req.customer = result.rows[0];
  next();
}

module.exports = apiKey;
