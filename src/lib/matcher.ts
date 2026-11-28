import { dtw } from "./features";
import type { Phrase } from "./store";

export type Ranked = { phrase: Phrase; dist: number; score: number }; // score 0..1, 1 = sounds exactly like their recording
export type Level = "high" | "medium" | "low";
export type Calibration = { same: number; diff: number };

const median = (a: number[]) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

// Learns how far apart this person's repeats of the SAME phrase are, versus DIFFERENT phrases.
// That makes the confidence personal: slurred-but-consistent speech still scores high.
export function calibrate(phrases: Phrase[]): Calibration {
  const withT = phrases.filter((p) => p.templates.length);
  const same: number[] = [];
  const diff: number[] = [];
  for (const p of withT) {
    const t = p.templates.slice(-4);
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) same.push(dtw(t[i].frames, t[j].frames));
  }
  for (let i = 0; i < withT.length; i++)
    for (let j = i + 1; j < withT.length; j++) diff.push(dtw(withT[i].templates[0].frames, withT[j].templates[0].frames));
  let d = median(diff);
  let s = median(same);
  if (!Number.isFinite(d)) d = 1.6;
  if (!Number.isFinite(s)) s = d * 0.7;
  if (s >= d * 0.95) s = d * 0.8;
  return { same: s, diff: d };
}

export function rank(segments: Float32Array[][], whole: Float32Array[], phrases: Phrase[], cal: Calibration): Ranked[] {
  const candidates = [whole, ...segments];
  const out: Ranked[] = [];
  for (const p of phrases) {
    if (!p.templates.length) continue;
    let best = Infinity;
    for (const t of p.templates) for (const c of candidates) best = Math.min(best, dtw(c, t.frames));
    const z = (best - cal.same) / (cal.diff - cal.same); // 0 = like a repeat of this phrase, 1 = like a different phrase
    out.push({ phrase: p, dist: best, score: Math.max(0, Math.min(1, 1 - z * 0.75)) });
  }
  return out.sort((a, b) => a.dist - b.dist);
}

// Audio-only decision. Used directly in demo mode, and as evidence for the AI otherwise.
export function decide(r: Ranked[]): { level: Level; confidence: number } {
  if (!r.length) return { level: "low", confidence: 0 };
  const best = r[0].score;
  const gap = best - (r[1]?.score ?? 0);
  // How clearly the best phrase stands out from the runner-up. Unknown phrases sit near 1.0;
  // a real but distorted match stays clearly above (tested: 1.19-1.40 vs 1.02-1.05).
  const ratio = r.length > 1 ? r[1].dist / Math.max(1e-6, r[0].dist) : 2;
  const confidence = Math.max(0, Math.min(1, best * 0.6 + Math.min(ratio - 1, 1) * 0.4));
  if ((best >= 0.72 && gap >= 0.12) || (best >= 0.55 && ratio >= 1.6)) return { level: "high", confidence: Math.max(confidence, 0.75) };
  if (best >= 0.45 || ratio >= 1.15) return { level: "medium", confidence: Math.min(Math.max(confidence, 0.4), 0.74) };
  return { level: "low", confidence };
}
