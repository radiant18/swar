import { NextResponse } from "next/server";
import { hasAI, translate } from "@/lib/ai";
import { LANGS, type Lang } from "@/lib/phrases";

export const maxDuration = 30;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { text?: string; to?: string };
  const text = String(b.text ?? "").trim().slice(0, 300);
  const to = (b.to && b.to in LANGS ? b.to : "en") as Lang;
  if (!text) return NextResponse.json({ error: "No text" }, { status: 400 });
  if (!hasAI()) return NextResponse.json({ sentence: text, translated: false });
  try {
    return NextResponse.json({ sentence: await translate(text, to), translated: true });
  } catch {
    return NextResponse.json({ sentence: text, translated: false });
  }
}
