import fs from "fs";
import path from "path";
import "dotenv/config";
import pool from "./src/config/db.js";

const __dirname = path.resolve(); // For ES module support

// Path to the SQL schema file
const schemaPath = path.join(__dirname, "src", "db", "schema.sql");

async function migrate() {
  console.log("Starting database migration...");

  try {
    const sql = fs.readFileSync(schemaPath, "utf8");
    await pool.query(sql);
    console.log("✅ Database migration completed successfully.");
  } catch (error) {
    console.error("❌ Database migration failed:", error.message);
    // Specifically check for errors that indicate a missing DB or bad connection string
    if (error.code && error.code.startsWith("28")) {
      console.error(
        "HINT: Check if the DATABASE_URL in your .env file is correct and the database exists."
      );
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
