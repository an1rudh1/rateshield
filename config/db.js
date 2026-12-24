const { Pool } = require("pg");

// same code for local and deployed, only DATABASE_URL changes
const db = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = db;
