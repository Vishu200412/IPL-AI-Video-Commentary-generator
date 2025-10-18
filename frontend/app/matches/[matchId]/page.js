"use client";

import { useState, useEffect, useCallback, useRef } from "react";

const BACKEND_URL = "/api"; // local proxy

export default function MatchDetailPage({ params }) {
  const { matchId } = params;
  const [match, setMatch] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null); // Add videoUrl state

  const currentJobIdRef = useRef(null);
  const pollIntervalRef = useRef(null);

  const fetchMatchDetails = useCallback(async () => {
    console.log("📊 Fetching match details for:", matchId);
    try {
      const res = await fetch(`${BACKEND_URL}/matches/${matchId}`);
      console.log("Match response status:", res.status);

      if (!res.ok) throw new Error("Failed to fetch match details");

      const data = await res.json();
      console.log("Match data received:", data);

      setMatch(data);

      if (data.video_url) {
        console.log("✅ Video already exists:", data.video_url);
        setJob({
          jobId: "N/A",
          status: "COMPLETED",
          videoUrl: data.video_url,
          progress: 100,
        });
        currentJobIdRef.current = null;
      }
    } catch (err) {
      console.error("❌ Error fetching match:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  // Fix the job status update to handle string progress
  const pollJobStatus = useCallback(
    async (jobId) => {
      if (!jobId || jobId === "N/A") {
        console.warn("⚠️ Invalid jobId for polling:", jobId);
        return;
      }

      try {
        console.log("🔄 Polling job:", jobId);
        const res = await fetch(`${BACKEND_URL}/jobs/${jobId}`);

        if (!res.ok) {
          const errorData = await res
            .json()
            .catch(() => ({ error: "Unknown" }));
          throw new Error(errorData.error || `Status ${res.status}`);
        }

        const data = await res.json();
        console.log("📥 Job status update:", data);

        setJob((prev) => ({
          ...prev,
          jobId: jobId,
          status: data.status,
          progress: data.progress || 0,
          error: data.error,
          videoUrl: data.video_path, // Match the backend field name
        }));

        // Set video URL when job completes
        if (data.status === "COMPLETED" && data.videoUrl) {
          console.log("🎥 Video ready:", data.videoUrl);
          setVideoUrl(`${process.env.NEXT_PUBLIC_API_BASE}${data.videoUrl}`);
        }

        if (["COMPLETED", "FAILED"].includes(data.status)) {
          console.log("🏁 Job finished:", data.status);
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
          currentJobIdRef.current = null;

          if (data.status === "COMPLETED") {
            await fetchMatchDetails();
          }
        }
      } catch (err) {
        console.error("❌ Polling error:", err);
        setJob((prev) => ({
          ...prev,
          status: "FAILED",
          error: err.message,
        }));
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    },
    [fetchMatchDetails]
  );

  // Fetch match details on mount
  useEffect(() => {
    console.log("🚀 Component mounted, fetching match details");
    fetchMatchDetails();
  }, [fetchMatchDetails]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log("🧹 Cleanup: clearing interval");
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  // Start polling when job is created
  useEffect(() => {
    const jobId = job?.jobId;

    console.log("⚡ Job state changed:", { jobId, status: job?.status });

    // Don't poll if no job, or job is already complete, or already polling
    if (!jobId || jobId === "N/A" || pollIntervalRef.current) {
      return;
    }

    if (job?.status && !["COMPLETED", "FAILED"].includes(job.status)) {
      console.log("🔁 Starting polling for job:", jobId);
      currentJobIdRef.current = jobId;

      // Poll immediately
      pollJobStatus(jobId);

      // Then poll every 5 seconds
      pollIntervalRef.current = setInterval(() => {
        pollJobStatus(jobId);
      }, 5000);
    }
  }, [job?.jobId, job?.status, pollJobStatus]);

  const handleGenerateVideo = async () => {
    console.log("🎬 Generate video clicked");

    try {
      const res = await fetch("/api/jobs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchSummaryId: matchId }),
      });

      const data = await res.json();
      console.log("Generate response:", data);

      if (res.ok) {
        const newJob = {
          jobId: data.jobId,
          status: data.status,
          progress: 0,
        };
        console.log("✅ Job created:", newJob);
        setJob(newJob);
        currentJobIdRef.current = data.jobId;
      } else {
        throw new Error(data.error || "Failed to generate video");
      }
    } catch (err) {
      console.error("❌ Generate error:", err);
      setError(err.message);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        <p>Loading match details...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div style={{ padding: "20px", color: "red" }}>
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={fetchMatchDetails}>Retry</button>
      </div>
    );
  }

  // No match data
  if (!match) {
    return (
      <div style={{ padding: "20px" }}>
        <p>No match data found.</p>
      </div>
    );
  }

  const { team_a, team_b, winner, match_info, match_year } = match;
  const {
    teamA_top_scorer,
    teamB_top_scorer,
    teamA_score,
    teamB_score,
    teamA_fours,
    teamA_sixes,
    teamB_fours,
    teamB_sixes,
  } = match_info;

  let statusText = `Status: ${job?.status || "IDLE"}`;
  if (job?.status === "PROCESSING")
    statusText = `Processing (${job?.progress?.toFixed(1) || 0}%)...`;
  if (job?.status === "COMPLETED") statusText = "✅ Video Generation Complete!";
  if (job?.status === "FAILED") statusText = `❌ Video Failed: ${job?.error}`;

  const isProcessing = ["PENDING", "PROCESSING", "REQUESTING"].includes(
    job?.status
  );

  // Fix the progress display in render
  const progressDisplay = isProcessing ? (
    <div
      style={{
        background: "#eee",
        height: 10,
        width: "100%",
        borderRadius: 4,
        overflow: "hidden",
        marginTop: 10,
      }}
    >
      <div
        style={{
          background: "#00796b",
          height: "100%",
          width: `${
            typeof job?.progress === "number"
              ? job.progress
              : parseFloat(job?.progress || "0")
          }%`,
          transition: "width 0.3s ease",
        }}
      />
    </div>
  ) : null;

  // Fix the button text
  const buttonText = isProcessing
    ? `Generating (${
        typeof job?.progress === "number"
          ? job.progress.toFixed(0)
          : parseFloat(job?.progress || "0").toFixed(0)
      }%)`
    : "Generate Video";

  return (
    <div
      style={{
        padding: "20px",
        fontFamily: "Arial, sans-serif",
        maxWidth: 600,
        margin: "auto",
      }}
    >
      <h1>
        {team_a} vs {team_b} - IPL {match_year}
      </h1>
      <p>
        <strong>Winner:</strong> {winner}
      </p>
      <p>
        <strong>Final Score:</strong> {team_a} ({teamA_score}) | {team_b} (
        {teamB_score})
      </p>

      <h2>Top Scorers</h2>
      <p>
        {teamA_top_scorer?.player}: {teamA_top_scorer?.runs} runs
        <br />
        {teamB_top_scorer?.player}: {teamB_top_scorer?.runs} runs
      </p>

      <h2>Boundaries</h2>
      <p>
        {team_a}: {teamA_fours} fours, {teamA_sixes} sixes
        <br />
        {team_b}: {teamB_fours} fours, {teamB_sixes} sixes
      </p>

      {videoUrl && (
        <div className="mt-4">
          <h3 className="text-xl mb-2">Match Highlights</h3>
          <video
            controls
            width="100%"
            style={{ maxWidth: "800px" }}
            key={videoUrl} // Force reload when URL changes
          >
            <source src={videoUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      )}

      <button
        disabled={isProcessing}
        onClick={handleGenerateVideo}
        style={{
          marginTop: 20,
          padding: "10px 20px",
          cursor: isProcessing ? "not-allowed" : "pointer",
          backgroundColor: isProcessing ? "#ccc" : "#00796b",
          color: "white",
          border: "none",
          borderRadius: 4,
        }}
      >
        {buttonText}
      </button>

      <p style={{ fontWeight: "bold", marginTop: 10 }}>{statusText}</p>

      {progressDisplay}
    </div>
  );
}
