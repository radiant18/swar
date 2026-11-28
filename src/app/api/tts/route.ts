import { NextResponse } from "next/server";
import { hasSarvam, tts } from "@/lib/sarvam";
import { LANGS, type Lang } from "@/lib/phrases";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!hasSarvam()) return NextResponse.json({ error: "Voice not configured" }, { status: 501 });
  const b = (await req.json().catch(() => ({}))) as { text?: string; lang?: string; voice?: string; pace?: number };
  const text = String(b.text ?? "").trim().slice(0, 400);
  const lang = (b.lang && b.lang in LANGS ? b.lang : "en") as Lang;
  if (!text) return NextResponse.json({ error: "No text" }, { status: 400 });
  try {
    const audio = await tts(text, lang, b.voice === "male" ? "male" : "female", Number(b.pace) || 1);
    return NextResponse.json({ audio });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "TTS failed" }, { status: 502 });
  }
}
