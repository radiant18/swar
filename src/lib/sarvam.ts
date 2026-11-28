// Sarvam AI: Indian-language speech recognition and natural Indian voices. Optional.
import { LANGS, type Lang } from "./phrases";

const KEY = () => process.env.SARVAM_API_KEY;
export const hasSarvam = () => Boolean(KEY());

export async function transcribe(wav: Blob): Promise<{ transcript: string; language: string | null }> {
  const fd = new FormData();
  fd.append("file", wav, "speech.wav");
  fd.append("model", "saarika:v2.5");
  fd.append("language_code", "unknown"); // auto-detect, handles mixed Hindi-English
  const r = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": KEY()! },
    body: fd,
  });
  if (!r.ok) throw new Error(`STT ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { transcript?: string; language_code?: string };
  return { transcript: (j.transcript ?? "").trim(), language: j.language_code ?? null };
}

const SPEAKERS = { female: "anushka", male: "abhilash" } as const;

export async function tts(text: string, lang: Lang, voice: "female" | "male", pace: number): Promise<string> {
  const r = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": KEY()!, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      target_language_code: LANGS[lang].locale,
      speaker: SPEAKERS[voice],
      model: "bulbul:v2",
      pace: Math.max(0.5, Math.min(2, pace)),
    }),
  });
  if (!r.ok) throw new Error(`TTS ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { audios?: string[] };
  if (!j.audios?.[0]) throw new Error("TTS returned no audio");
  return j.audios[0];
}
