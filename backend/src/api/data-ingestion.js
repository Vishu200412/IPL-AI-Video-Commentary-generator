import fs from "fs/promises";
import path from "path";
import "dotenv/config";
import { query } from "../config/db.js";
import { processMatchData } from "../services/dataProcessor.js";

const __dirname = path.resolve();
const DATA_DIR = path.join(__dirname, "data");

/**
 * Parses the year from a filename like 'ipl_2022.json'.
 * @param {string} filename
 * @returns {number | null}
 */
const getYearFromFilename = (filename) => {
  const match = filename.match(/ipl_(\d{4})\.json/);
  return match ? parseInt(match[1], 10) : null;
};

/**
 * Ingests a single JSON file, inserting all matches into raw_matches table.
 * @param {string} filename
 * @param {number} year
 */
async function ingestFile(filename, year) {
  const filePath = path.join(DATA_DIR, filename);
  console.log(`Processing file: ${filename} for year ${year}...`);

  try {
    const fileContent = await fs.readFile(filePath, "utf8");
    const matches = JSON.parse(fileContent);

    let matchCount = 0;
    for (const rawMatchData of matches) {
      // Insert raw data
      const rawInsertQuery = `
        INSERT INTO raw_matches (match_data, match_year)
        VALUES ($1, $2)
        RETURNING id;
      `;
      const rawResult = await query(rawInsertQuery, [rawMatchData, year]);
      const rawMatchId = rawResult.rows[0].id;

      // Process and insert structured summary data
      const summary = processMatchData(rawMatchData);
      const summaryInsertQuery = `
        INSERT INTO match_summaries (
          raw_match_id, team_a, team_b, winner, match_info,
          teamA_sixes, teamA_fours, teamB_sixes, teamB_fours
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);
      `;
      await query(summaryInsertQuery, [
        rawMatchId,
        summary.teamA,
        summary.teamB,
        summary.winner,
        summary.matchInfo,
        summary.matchInfo.teamA_sixes,
        summary.matchInfo.teamA_fours,
        summary.matchInfo.teamB_sixes,
        summary.matchInfo.teamB_fours,
      ]);

      matchCount++;
    }
    console.log(
      `   -> Successfully ingested and summarized ${matchCount} matches from ${filename}.`
    );
  } catch (error) {
    console.error(`   -> ❌ Error processing ${filename}:`, error.message);
  }
}

/**
 * Main ingestion routine.
 */
async function runIngestion() {
  console.log("--- Starting Data Ingestion and Summarization ---");
  try {
    const files = await fs.readdir(DATA_DIR);
    const jsonFiles = files.filter((f) => f.endsWith(".json"));

    for (const filename of jsonFiles) {
      const year = getYearFromFilename(filename);
      if (year) {
        await ingestFile(filename, year);
      } else {
        console.warn(`Skipping non-IPL match file: ${filename}`);
      }
    }
    console.log("--- Data Ingestion Complete ---");
  } catch (error) {
    console.error(
      "Error reading data directory or connecting to DB:",
      error.message
    );
  }
}

runIngestion();
