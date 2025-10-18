import pg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

// Use DATABASE_URL environment variable (from .env)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});


pool.on("error", (err, client) => {
  console.error("Unexpected error on idle client", err);
  process.exit(-1);
});

console.log("Database Pool Initialized.");

// Function to run a query
export const query = (text, params) => pool.query(text, params);
export default pool;
