import { NextResponse } from "next/server";
import { hasSarvam, transcribe } from "@/lib/sarvam";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!hasSarvam()) return NextResponse.json({ error: "Speech recognition not configured" }, { status: 501 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof Blob) || file.size > 3_000_000) return NextResponse.json({ error: "Bad audio" }, { status: 400 });
  try {
    return NextResponse.json(await transcribe(file));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "STT failed" }, { status: 502 });
  }
}
