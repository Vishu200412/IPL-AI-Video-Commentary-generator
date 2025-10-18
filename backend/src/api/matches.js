import { Router } from "express";
import { query } from "../config/db.js";

const router = Router();

/**
 * GET /api/matches - Lists all summarized matches grouped by year.
 */
router.get("/", async (req, res) => {
  try {
    const sql = `
            SELECT 
                ms.id, 
                ms.team_a, 
                ms.team_b, 
                ms.winner, 
                ms.match_info,
                rm.match_year,
                v.public_url AS video_url
            FROM match_summaries ms
            JOIN raw_matches rm ON ms.raw_match_id = rm.id
            LEFT JOIN videos v ON ms.id = v.match_summary_id;
        `;
    const result = await query(sql);

    // Group by year for the frontend dashboard
    const matchesByYear = result.rows.reduce((acc, match) => {
      const year = match.match_year;
      if (!acc[year]) {
        acc[year] = [];
      }
      acc[year].push(match);
      return acc;
    }, {});

    res.json(matchesByYear);
  } catch (error) {
    console.error("Error fetching matches:", error);
    res.status(500).json({ error: "Failed to fetch match list." });
  }
});

/**
 * GET /api/matches/:id - Fetches a single match summary and its raw data.
 */
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const sql = `
            SELECT 
                ms.*, 
                rm.match_data,
                rm.match_year
            FROM match_summaries ms
            JOIN raw_matches rm ON ms.raw_match_id = rm.id
            WHERE ms.id = $1;
        `;
    const result = await query(sql, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Match not found." });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(`Error fetching match ${id}:`, error);
    res.status(500).json({ error: "Failed to fetch match details." });
  }
});

export default router;
