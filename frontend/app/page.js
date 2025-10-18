"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import MatchCard from "../components/MatchCard";

// rest of your code unchanged

/**
 * Client-side component because we will have UI state.
 */

async function fetchMatches() {
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  try {
    const res = await fetch(`${BACKEND_URL}/api/matches`, {
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`Backend fetch failed with status: ${res.status}`);
      return {};
    }
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Error fetching matches:", error);
    return {};
  }
}

export default function MatchListPage() {
  const [matchesByYear, setMatchesByYear] = useState({});
  const [selectedYear, setSelectedYear] = useState(null);
  const years = Object.keys(matchesByYear).sort((a, b) => b - a); // descending

  useEffect(() => {
    fetchMatches().then((data) => {
      setMatchesByYear(data);
      if (Object.keys(data).length > 0)
        setSelectedYear(Object.keys(data).sort()[0]); // default latest year
    });
  }, []);

  if (years.length === 0)
    return (
      <div>
        <h1>IPL Match Summaries</h1>
        <p>Select a match to view details and generate a video commentary.</p>
        <p>
          No match data found. Ensure the backend is running and data ingestion
          was successful.
        </p>
      </div>
    );

  return (
    <div>
      <h1>IPL Match Summaries</h1>
      <p>Select a match to view details and generate a video commentary.</p>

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
            <Link
              key={match.id}
              href={`/matches/${match.id}`}
              className="match-card"
            >
              <MatchCard match={match} />
            </Link>
          ))
        ) : (
          <p>No matches found for the selected year.</p>
        )}
      </div>
    </div>
  );
}
