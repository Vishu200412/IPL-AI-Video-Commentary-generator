"use client";

import { useState, useEffect } from "react";

async function fetchMatches() {
  try {
    const res = await fetch("/api/matches", { cache: "no-store" });
    if (!res.ok) throw new Error(`Status: ${res.status}`);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Error fetch matches:", error);
    return {};
  }
}

export default function MatchListPage() {
  const [matchesByYear, setMatchesByYear] = useState({});
  const [selectedYear, setSelectedYear] = useState(null);
  const years = Object.keys(matchesByYear).sort((a, b) => b - a);

  useEffect(() => {
    fetchMatches().then((data) => {
      setMatchesByYear(data);
      if (Object.keys(data).length > 0)
        setSelectedYear(Object.keys(data).sort()[0]);
    });
  }, []);

  if (years.length === 0)
    return (
      <div>
        <h1>IPL Match Summaries</h1>
        <p>No match data found. Ensure backend is running and data ingested.</p>
      </div>
    );

  return (
    <div>
      <h1>IPL Match Summaries</h1>
      <label htmlFor="year-select" style={{ fontWeight: "bold" }}>
        Select IPL Year:&nbsp;
      </label>
      <select
        id="year-select"
        value={selectedYear || ""}
        onChange={(e) => setSelectedYear(e.target.value)}
      >
        <option value="" disabled>
          -- Select Year --
        </option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
      <div style={{ marginTop: "20px" }}>
        {selectedYear && matchesByYear[selectedYear]?.length > 0 ? (
          matchesByYear[selectedYear].map((match) => (
            <a
              key={match.id}
              href={`/matches/${match.id}`}
              className="match-card"
            >
              <MatchCard match={match} />
            </a>
          ))
        ) : (
          <p>No matches found for the selected year.</p>
        )}
      </div>
    </div>
  );
}
