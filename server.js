// load .env first, because db.js and redis.js read from it
try {
  process.loadEnvFile();
} catch {
  console.log("No .env file, using system variables");
}

const path = require("path");
const express = require("express");
const redis = require("./config/redis");
const logger = require("./middleware/logger");
const apiKey = require("./middleware/apiKey");
const rateLimit = require("./middleware/rateLimit");
const gateway = require("./routes/gateway");
const admin = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 8080;

app.get("/health", (req, res) => res.json({ status: "ok" }));

// these two don't need a client API key
app.use("/dashboard", express.static(path.join(__dirname, "public")));
app.use("/admin", admin);

// order matters: start the timer, who are you, are you allowed, then forward
app.use(logger);
app.use(apiKey);
app.use(rateLimit);
app.use(gateway);

// anything that crashes above ends up here
app.use((err, req, res, next) => {
  console.log("Error:", err.message);
  res.status(500).json({ error: "Something went wrong" });
});

async function start() {
  await redis.connect();
  app.listen(PORT, () => console.log(`RateShield on port ${PORT}`));
}

start();
