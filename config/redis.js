const { createClient } = require("redis");

const redis = createClient({
  url: process.env.REDIS_URL,
  // fail right away when Redis is down, instead of waiting in a queue
  disableOfflineQueue: true,
});

redis.on("error", (err) => console.log("Redis error:", err.message));

// server.js calls redis.connect() once before it starts listening
module.exports = redis;
