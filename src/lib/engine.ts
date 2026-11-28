"use client";
import { analyse } from "./features";
import { calibrate, decide, rank, type Calibration, type Level } from "./matcher";
import { STARTERS, LANGS, type Lang } from "./phrases";
import { toPCM, toWav } from "./recorder";
import { getPhrases, putPhrase, uid, type Phrase, type Settings } from "./store";

export type Status = { ai: boolean; stt: boolean; tts: boolean };
let statusP: Promise<Status> | null = null;
export function getStatus(): Promise<Status> {
  statusP ??= fetch("/api/status")
    .then((r) => r.json())
    .catch(() => ({ ai: false, stt: false, tts: false }));
  return statusP;
}

let cal: Calibration | null = null;
export async function getCalibration(phrases?: Phrase[]) {
  if (!cal) cal = calibrate(phrases ?? (await getPhrases()));
  return cal;
}
export const resetCalibration = () => { cal = null; };

export type Option = { phraseId: string | null; meaning: string; sentence: string; icon: string };
export type Result =
  | { kind: "error"; reason: "noisy" | "quiet" | "short" | "empty" }
  | {
      kind: "ok";
      level: Level;
      confidence: number;
      best: Option;
      options: Option[];
      transcript: string | null;
      via: "ai" | "audio";
      frames: Float32Array[];
      audio: Blob;
    };

export function sentenceFor(p: Phrase, lang: Lang): string {
  return p.sentences[lang] ?? STARTERS.find((s) => s.key === p.starterKey)?.sentence[lang] ?? p.sentences.en ?? p.meaning;
}
export function labelFor(p: Phrase, lang: Lang): string {
  return p.label[lang] ?? STARTERS.find((s) => s.key === p.starterKey)?.label[lang] ?? p.meaning;
}

// Custom phrases typed by the family get translated once (if AI is on) and cached.
export async function ensureSentence(p: Phrase, lang: Lang): Promise<string> {
  if (p.sentences[lang] || p.starterKey) return sentenceFor(p, lang);
  const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: p.meaning, to: lang }) })
    .then((x) => x.json())
    .catch(() => null);
  if (r?.translated && r.sentence) {
    p.sentences[lang] = r.sentence;
    await putPhrase(p);
    return r.sentence;
  }
  return p.meaning;
}

const timeOfDay = () => {
  const h = new Date().getHours();
  return h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night";
};

export async function interpret(blob: Blob, s: Settings, context: string, recent: string[]): Promise<Result> {
  const pcm = await toPCM(blob);
  const a = analyse(pcm);
  if (!a.ok) return { kind: "error", reason: a.reason };
  const phrases = (await getPhrases()).filter((p) => p.templates.length);
  if (!phrases.length) return { kind: "error", reason: "empty" };
  const c = await getCalibration(phrases);
  const ranked = rank(a.segments, a.whole, phrases, c);
  const audio = decide(ranked);
  const st = await getStatus();
  const lang = s.listenerLang;
  const asOption = (p: Phrase): Option => ({ phraseId: p.id, meaning: p.meaning, sentence: sentenceFor(p, lang), icon: p.icon });

  // Optional extra evidence: Indian-language speech recognition.
  let transcript: string | null = null;
  let tLang: string | null = null;
  if (st.stt) {
    const fd = new FormData();
    fd.append("file", toWav(pcm), "speech.wav");
    const r = await fetch("/api/transcribe", { method: "POST", body: fd }).then((x) => x.json()).catch(() => null);
    if (r?.transcript) { transcript = r.transcript; tLang = r.language; }
  }

  const audioResult: Result = {
    kind: "ok",
    level: audio.level,
    confidence: audio.confidence,
    best: asOption(ranked[0].phrase),
    options: ranked.slice(0, 3).map((r) => asOption(r.phrase)),
    transcript,
    via: "audio",
    frames: a.whole,
    audio: blob,
  };
  if (!st.ai) return audioResult;

  const r = await fetch("/api/understand", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      candidates: ranked.slice(0, 6).map((x) => ({ id: x.phrase.id, meaning: x.phrase.meaning, audioScore: x.score })),
      transcript,
      transcriptLang: tLang,
      context,
      timeOfDay: timeOfDay(),
      recent,
      listenerLang: lang,
    }),
  })
    .then((x) => (x.ok ? x.json() : null))
    .catch(() => null);
  if (!r || typeof r.confidence !== "number") return audioResult; // AI down: fall back to audio-only

  const byId = new Map(phrases.map((p) => [p.id, p]));
  const toOpt = (o: { phraseId: string | null; meaning: string; sentence: string }): Option => {
    const p = o.phraseId ? byId.get(o.phraseId) : undefined;
    // Phrase-bank sentences are hand-checked; prefer them over AI wording.
    return p ? asOption(p) : { phraseId: null, meaning: o.meaning, sentence: o.sentence, icon: "message" };
  };
  let conf: number = r.confidence;
  // Guard: never let the AI be very sure when the audio evidence is weak and there is no transcript.
  if (audio.level === "low" && !transcript) conf = Math.min(conf, 0.6);
  const level: Level = conf >= 0.75 ? "high" : conf >= 0.4 ? "medium" : "low";
  const best = toOpt({ phraseId: r.phraseId, meaning: r.meaning, sentence: r.sentence });
  const seen = new Set<string>();
  const options = [best, ...(r.options ?? []).map(toOpt), ...audioResult.options]
    .filter((o) => {
      const k = o.phraseId ?? o.sentence;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 3);
  return { ...audioResult, level, confidence: conf, best, options, via: "ai" };
}

// Every confirmed sentence becomes a new example of how this person says it. Swar keeps learning.
export async function learn(phraseId: string, frames: Float32Array[], audio: Blob) {
  const p = (await getPhrases()).find((x) => x.id === phraseId);
  if (!p) return;
  p.templates = [...p.templates, { id: uid(), at: Date.now(), frames, audio, source: "learned" as const }].slice(-8);
  p.uses += 1;
  await putPhrase(p);
  resetCalibration();
}

export async function countUse(phraseId: string) {
  const p = (await getPhrases()).find((x) => x.id === phraseId);
  if (p) { p.uses += 1; await putPhrase(p); }
}

// ---------- speaking ----------
const cache = new Map<string, string>();
let current: HTMLAudioElement | null = null;

function browserSpeak(text: string, lang: Lang, rate: number): Promise<void> {
  return new Promise((res) => {
    if (!("speechSynthesis" in window)) return res();
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const want = LANGS[lang].locale;
    u.lang = want;
    const voices = synth.getVoices();
    const v = voices.find((x) => x.lang === want) ?? voices.find((x) => x.lang.startsWith(lang)) ?? voices.find((x) => x.lang === "en-IN");
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = u.onerror = () => res();
    synth.speak(u);
    setTimeout(res, 15000);
  });
}

export async function speak(text: string, lang: Lang, s: Pick<Settings, "voice" | "voiceSpeed">): Promise<void> {
  current?.pause();
  const st = await getStatus();
  if (st.tts && navigator.onLine) {
    const key = `${lang}|${s.voice}|${s.voiceSpeed}|${text}`;
    let b64 = cache.get(key);
    if (!b64) {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, lang, voice: s.voice, pace: s.voiceSpeed }),
      }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
      if (r?.audio) { b64 = r.audio as string; cache.set(key, b64); }
    }
    if (b64) {
      const el = new Audio(`data:audio/wav;base64,${b64}`);
      current = el;
      await new Promise<void>((res) => { el.onended = el.onerror = () => res(); el.play().catch(() => res()); });
      return;
    }
  }
  await browserSpeak(text, lang, s.voiceSpeed);
}
