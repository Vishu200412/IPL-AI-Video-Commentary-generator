import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5000";

export async function GET(request, { params }) {
  const matchId = params?.matchId;

  console.log("=== MATCH DETAILS REQUEST ===");
  console.log("Received matchId:", matchId);

  if (!matchId || matchId === "undefined") {
    console.log("❌ Invalid matchId");
    return NextResponse.json({ error: "Missing matchId" }, { status: 400 });
  }

  try {
    const backendUrl = `${API_BASE}/api/matches/${encodeURIComponent(matchId)}`;
    console.log("Fetching from backend:", backendUrl);

    const upstream = await fetch(backendUrl);
    const bodyText = await upstream.text().catch(() => "");
    const status = upstream.status;

    console.log("Backend response status:", status);
    console.log("Backend response body preview:", bodyText.substring(0, 200));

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
    console.log("✅ Success, returning match data");
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("❌ Exception in match details route:", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 502 }
    );
  }
}
