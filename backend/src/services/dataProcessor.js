// Map of IPL team short codes to full official names as found in the innings data
const TEAM_FULL_NAMES = {
  CSK: "Chennai Super Kings",
  GT: "Gujarat Titans",
  MI: "Mumbai Indians",
  RCB: "Royal Challengers Bangalore",
  RR: "Rajasthan Royals",
  PBKS: "Punjab Kings",
  KKR: "Kolkata Knight Riders",
  DC: "Delhi Capitals",
  SRH: "Sunrisers Hyderabad",
  LSG: "Lucknow Super Giants",
  RPS: "Rising Pune Supergiant",
  KXIP: "Kings XI Punjab",
  DD: "Delhi Daredevils",
  GL: "Gujarat Lions",
  PWI: "Pune Warriors India",
  // Add more teams as needed
};

/**
 * Helper to safely find the top scorer in a batting innings.
 * @param {Array<Object>} battingData
 * @returns {{player: string, runs: number}}
 */
const findTopScorer = (battingData) => {
  let topScorer = null;
  let maxRuns = -1;

  for (const item of battingData) {
    if (item.player && item.runs) {
      const runs = parseInt(item.runs, 10);
      if (isNaN(runs)) continue;
      if (runs > maxRuns) {
        maxRuns = runs;
        topScorer = { player: item.player, runs };
      }
    }
  }
  return topScorer || { player: "N/A", runs: 0 };
};

/**
 * Calculates total runs, sixes, fours for an innings.
 * @param {Array<Object>} battingData
 * @returns {{totalRuns: number, sixes: number, fours: number}}
 */
const calculateBattingStats = (battingData) => {
  let totalRuns = 0;
  let sixes = 0;
  let fours = 0;

  for (const item of battingData) {
    if (item.player) {
      const runs = parseInt(item.runs || "0", 10);
      const sixCount = parseInt(item.sixes || "0", 10);
      const fourCount = parseInt(item.fours || "0", 10);

      totalRuns += isNaN(runs) ? 0 : runs;
      sixes += isNaN(sixCount) ? 0 : sixCount;
      fours += isNaN(fourCount) ? 0 : fourCount;
    } else if (item.Extras) {
      // Parse extras runs from formats like "Extras(nb 2, w 4)6(nb 2, w 4)"
      const match = item.Extras.match(/^Extras.*?(\d+)/);
      if (match) {
        const extrasRuns = parseInt(match[1], 10);
        totalRuns += isNaN(extrasRuns) ? 0 : extrasRuns;
      }
    }
  }

  return { totalRuns, sixes, fours };
};

/**
 * Process the raw match JSON into a structured summary.
 * @param {Object} rawMatchData - The JSON object from ipl_year.json
 * @returns {Object} Structured summary for ingestion
 */
export const processMatchData = (rawMatchData) => {
  const teams = rawMatchData.teams;
  const teamA = teams[0];
  const teamB = teams[1];

  // Map short codes to full names for innings matching
  const teamAFull = TEAM_FULL_NAMES[teamA] || teamA;
  const teamBFull = TEAM_FULL_NAMES[teamB] || teamB;

  const inningsA = rawMatchData.innings.find((i) =>
    i.name.includes(teamAFull)
  ) || { batting: [] };
  const inningsB = rawMatchData.innings.find((i) =>
    i.name.includes(teamBFull)
  ) || { batting: [] };

  const statsA = calculateBattingStats(inningsA.batting);
  const statsB = calculateBattingStats(inningsB.batting);

  const topScorerA = findTopScorer(inningsA.batting);
  const topScorerB = findTopScorer(inningsB.batting);

  // Determine winner by total runs
  let winner = "N/A";
  if (statsA.totalRuns > statsB.totalRuns) winner = teamA;
  else if (statsB.totalRuns > statsA.totalRuns) winner = teamB;

  // Debug log to verify extraction correctness
  console.log(`
    Processing Match:
    Team A: ${teamA} (${teamAFull}), Runs: ${statsA.totalRuns}, Sixes: ${statsA.sixes}, Fours: ${statsA.fours}, Top Scorer: ${topScorerA.player} (${topScorerA.runs})
    Team B: ${teamB} (${teamBFull}), Runs: ${statsB.totalRuns}, Sixes: ${statsB.sixes}, Fours: ${statsB.fours}, Top Scorer: ${topScorerB.player} (${topScorerB.runs})
    Winner: ${winner}
  `);

  return {
    teamA,
    teamB,
    winner,
    matchInfo: {
      teamA_score: statsA.totalRuns,
      teamB_score: statsB.totalRuns,
      teamA_top_scorer: topScorerA,
      teamB_top_scorer: topScorerB,
      teamA_sixes: statsA.sixes,
      teamA_fours: statsA.fours,
      teamB_sixes: statsB.sixes,
      teamB_fours: statsB.fours,
    },
  };
};
