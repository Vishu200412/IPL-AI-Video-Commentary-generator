import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const ai = new GoogleGenAI(process.env.GEMINI_API_KEY);
const MODEL = "gemini-2.5-flash"; // Fast and structured output model

/**
 * Creates a prompt with structured match info for Gemini.
 * @param {Object} matchSummary - The structured match summary.
 * @returns {string} The prompt string for LLM.
 */
function createCommentaryPrompt(matchSummary) {
  const { team_a, team_b, winner, match_info, match_year } = matchSummary;
  const { teamA_score, teamB_score, teamA_top_scorer, teamB_top_scorer } =
    match_info;
  console.log("Creating commentary prompt with match summary:", matchSummary);
  return `
    You are an enthusiastic cricket commentator. Generate a 4-segment video commentary script strictly as a JSON array (with id, title, text).

    CRICKET MATCH DATA:
    ---
    Match: ${team_a} vs ${team_b} (IPL ${match_year})
    Team A Score: ${teamA_score} (Top Scorer: ${teamA_top_scorer.player} - ${teamA_top_scorer.runs} runs)
    Team A boundaries: Fours - ${match_info.teamA_fours}, Sixes - ${match_info.teamA_sixes}
    Team B Score: ${teamB_score} (Top Scorer: ${teamB_top_scorer.player} - ${teamB_top_scorer.runs} runs)
    Team B boundaries: Fours - ${match_info.teamB_fours}, Sixes - ${match_info.teamB_sixes}
    Winner: ${winner}
    ---

    Required outline (4 segments): Intro, Team A Batting Summary, Team B Batting Summary, Result.

    Strict JSON format:
    [
      {"id": 1, "title": "Intro", "text": "..." },
      ...
      {"id": 4, "title": "Result", "text": "..." }
    ]
    
    Output only the JSON array, no extra text.
  `;
}

/**
 * Calls Gemini to generate commentary script JSON.
 * @param {Object} matchSummary - The match data input.
 * @returns {Promise<Array<Object>>} The 10-segment script array from Gemini.
 */
export async function generateCommentaryScript(matchSummary) {
  const prompt = createCommentaryPrompt(matchSummary);

  console.log("Calling Gemini LLM for script generation...");

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              title: { type: "string" },
              text: { type: "string" },
            },
            required: ["id", "title", "text"],
          },
        },
      },
    });

    // Clean and parse JSON from response text
    let text = response.text.trim();
    text = text.replace(/``````/g, "").trim();

    const script = JSON.parse(text);

    if (!Array.isArray(script) || script.length !== 4) {
      throw new Error(
        `JSON validation failed: Expected 10 segments, got ${script.length}`
      );
    }

    console.log("Gemini script generated successfully.");
    return script;
  } catch (error) {
    console.error("Gemini script generation failed:", error.message);
    throw new Error("Failed to generate commentary script");
  }
}
