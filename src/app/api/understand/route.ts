import { NextResponse } from "next/server";
import { hasAI, understand, type UnderstandIn } from "@/lib/ai";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!hasAI()) return NextResponse.json({ error: "AI not configured" }, { status: 501 });
  const body = (await req.json().catch(() => null)) as UnderstandIn | null;
  if (!body?.candidates?.length) return NextResponse.json({ error: "No candidates" }, { status: 400 });
  body.candidates = body.candidates.slice(0, 6).map((c) => ({ id: String(c.id).slice(0, 40), meaning: String(c.meaning).slice(0, 200), audioScore: Number(c.audioScore) || 0 }));
  body.transcript = body.transcript ? String(body.transcript).slice(0, 500) : null;
  body.recent = (body.recent ?? []).slice(0, 3).map((s) => String(s).slice(0, 200));
  try {
    return NextResponse.json(await understand(body));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "AI failed" }, { status: 502 });
  }
}
