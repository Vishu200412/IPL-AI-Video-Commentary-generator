import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5000";

export async function GET(request, { params }) {
  const jobId = params?.jobId; // ← Changed to lowercase 'd'

  console.log("=== JOB STATUS REQUEST ===");
  console.log("Received jobId:", jobId); // ← Changed

  if (!jobId || jobId === "undefined") {
    // ← Changed
    console.log("❌ Invalid jobId");
    return NextResponse.json({ error: "Missing jobId" }, { status: 400 });
  }

  try {
    const backendUrl = `${API_BASE}/api/jobs/${encodeURIComponent(jobId)}`; // ← Changed
    console.log("[Jobs API] Fetching from:", backendUrl);

    const upstream = await fetch(backendUrl);
    const bodyText = await upstream.text().catch(() => "");
    const status = upstream.status;

    console.log("[Jobs API] Backend response status:", status);

    if (!upstream.ok) {
      console.log("❌ Backend returned non-OK status");
      try {
        return NextResponse.json(JSON.parse(bodyText), { status });
      } catch {
        return NextResponse.json(
          { error: "Upstream error", details: bodyText },
          { status }
        );
      }
    }

    const data = JSON.parse(bodyText || "{}");
    console.log("✅ Success, returning job data");
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("❌ Exception in job status route:", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 502 }
    );
  }
}
