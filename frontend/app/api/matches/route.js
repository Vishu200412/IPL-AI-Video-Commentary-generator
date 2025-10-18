import { NextResponse } from 'next/server';

// configure the backend base URL via .env.local
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001';

export async function GET(request) {
    try {
        const res = await fetch(`${API_BASE}/matches`);
        if (!res.ok) {
            const text = await res.text();
            return NextResponse.json({ error: 'Upstream error', details: text }, { status: res.status });
        }
        const data = await res.json();
        return NextResponse.json(data);
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}