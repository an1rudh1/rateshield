const { Pool } = require("pg");

// same code for local and deployed, only DATABASE_URL changes
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// an idle connection can drop, so log it instead of crashing
db.on("error", (err) => console.log("Database error:", err.message));

module.exports = db;
