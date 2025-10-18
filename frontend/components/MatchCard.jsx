export default function MatchCard({ match }) {
  const { id, team_a, team_b, winner, match_info, video_url } = match;
  const { teamA_score, teamB_score } = match_info;

  // Simple logic for status display
  let statusText = "Video Not Generated";
  let statusClass = "match-status";
  if (video_url) {
    statusText = "Video Ready";
    statusClass += " completed";
  }

  return (
    <>
      <div className="match-info">
        <strong>
          {team_a} vs {team_b}
        </strong>
        <p style={{ margin: "5px 0 0 0", fontSize: "0.9em" }}>
          Score: {team_a} ({teamA_score}) | {team_b} ({teamB_score})
        </p>
        <p style={{ margin: "0", fontSize: "0.9em", color: "#388e3c" }}>
          Winner: {winner || "TBD"}
        </p>
      </div>
      <div className={statusClass}>{statusText}</div>
    </>
  );
}
