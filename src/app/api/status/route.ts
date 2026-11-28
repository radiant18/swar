import { NextResponse } from "next/server";
import { hasAI } from "@/lib/ai";
import { hasSarvam } from "@/lib/sarvam";

export const dynamic = "force-dynamic";
// Tells the app which optional services are switched on. Without keys Swar runs fully in demo mode.
export function GET() {
  return NextResponse.json({ ai: hasAI(), stt: hasSarvam(), tts: hasSarvam() });
}
