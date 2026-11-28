// Turns a recording into a sequence of sound "fingerprints" (MFCC frames) that we can compare
// against the same person's earlier recordings. Runs fully in the browser, no network needed.

export const SR = 16000;
const FRAME = 400; // 25 ms
const HOP = 160; // 10 ms
const NFFT = 512;
const NMEL = 26;
const NCEP = 12; // c1..c12 (c0 = loudness, dropped)

export type Analysis =
  | { ok: true; segments: Float32Array[][]; whole: Float32Array[]; speechSec: number; snrDb: number }
  | { ok: false; reason: "noisy" | "quiet" | "short" };

// ---------- FFT (radix-2, in place) ----------
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

// ---------- constant tables ----------
const hamming = Float64Array.from({ length: FRAME }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (FRAME - 1)));
const mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const imel = (m: number) => 700 * (10 ** (m / 2595) - 1);
const melBank: Float64Array[] = (() => {
  const lo = mel(80), hi = mel(7600);
  const pts = Array.from({ length: NMEL + 2 }, (_, i) => imel(lo + ((hi - lo) * i) / (NMEL + 1)));
  const bins = pts.map((f) => Math.floor(((NFFT + 1) * f) / SR));
  return Array.from({ length: NMEL }, (_, m) => {
    const w = new Float64Array(NFFT / 2 + 1);
    for (let k = bins[m]; k < bins[m + 1]; k++) w[k] = (k - bins[m]) / Math.max(1, bins[m + 1] - bins[m]);
    for (let k = bins[m + 1]; k < bins[m + 2]; k++) w[k] = (bins[m + 2] - k) / Math.max(1, bins[m + 2] - bins[m + 1]);
    return w;
  });
})();
const dct: Float64Array[] = Array.from({ length: NCEP }, (_, c) =>
  Float64Array.from({ length: NMEL }, (_, m) => Math.cos((Math.PI * (c + 1) * (m + 0.5)) / NMEL)),
);

function frameEnergiesDb(x: Float32Array): number[] {
  const out: number[] = [];
  for (let s = 0; s + FRAME <= x.length; s += HOP) {
    let e = 0;
    for (let i = 0; i < FRAME; i++) e += x[s + i] * x[s + i];
    out.push(10 * Math.log10(e / FRAME + 1e-10));
  }
  return out;
}

function mfccFrames(x: Float32Array): Float32Array[] {
  const frames: Float32Array[] = [];
  const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
  for (let s = 0; s + FRAME <= x.length; s += HOP) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < FRAME; i++) {
      const v = x[s + i] - 0.97 * (s + i > 0 ? x[s + i - 1] : 0); // pre-emphasis
      re[i] = v * hamming[i];
    }
    fft(re, im);
    const logMel = new Float64Array(NMEL);
    for (let m = 0; m < NMEL; m++) {
      const w = melBank[m];
      let e = 0;
      for (let k = 0; k <= NFFT / 2; k++) if (w[k]) e += w[k] * (re[k] * re[k] + im[k] * im[k]);
      logMel[m] = Math.log(e + 1e-10);
    }
    const c = new Float32Array(NCEP);
    for (let i = 0; i < NCEP; i++) {
      let v = 0;
      for (let m = 0; m < NMEL; m++) v += dct[i][m] * logMel[m];
      c[i] = v;
    }
    frames.push(c);
  }
  return frames;
}

// Mean/variance normalisation (removes mic + room colouring) and delta features (how the sound moves).
function normaliseWithDeltas(frames: Float32Array[]): Float32Array[] {
  const n = frames.length;
  if (!n) return [];
  const mean = new Float64Array(NCEP), sd = new Float64Array(NCEP);
  for (const f of frames) for (let i = 0; i < NCEP; i++) mean[i] += f[i] / n;
  for (const f of frames) for (let i = 0; i < NCEP; i++) sd[i] += (f[i] - mean[i]) ** 2 / n;
  for (let i = 0; i < NCEP; i++) sd[i] = Math.sqrt(sd[i]) + 1e-6;
  const norm = frames.map((f) => Float32Array.from(f, (v, i) => (v - mean[i]) / sd[i]));
  return norm.map((f, t) => {
    const out = new Float32Array(NCEP * 2);
    out.set(f);
    const a = norm[Math.max(0, t - 2)], b = norm[Math.max(0, t - 1)], c = norm[Math.min(n - 1, t + 1)], d = norm[Math.min(n - 1, t + 2)];
    for (let i = 0; i < NCEP; i++) out[NCEP + i] = 0.5 * ((c[i] - b[i]) + 2 * (d[i] - a[i])) / 5;
    return out;
  });
}

const pct = (arr: number[], p: number) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
};

// Finds where the person is speaking, rejects noisy/empty clips, and splits repeated attempts
// ("paani... paani") into separate segments so a repeat counts as one attempt, not two.
export function analyse(pcm: Float32Array): Analysis {
  const en = frameEnergiesDb(pcm);
  if (en.length < 20) return { ok: false, reason: "short" };
  const floor = pct(en, 0.1);
  const peak = pct(en, 0.97);
  const snrDb = peak - floor;
  if (peak < -55) return { ok: false, reason: "quiet" };
  if (snrDb < 9) return { ok: false, reason: "noisy" };
  const thr = floor + Math.max(6, 0.3 * snrDb);
  const speech = en.map((e) => e > thr);
  // close short gaps (< 200 ms), drop blips (< 80 ms)
  let runs: [number, number][] = [];
  for (let i = 0; i < speech.length; ) {
    if (!speech[i]) { i++; continue; }
    let j = i;
    while (j < speech.length && speech[j]) j++;
    runs.push([i, j]);
    i = j;
  }
  const merged: [number, number][] = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && r[0] - last[1] < 20) last[1] = r[1];
    else merged.push([r[0], r[1]]);
  }
  runs = merged.filter(([a, b]) => b - a >= 8);
  if (!runs.length) return { ok: false, reason: "short" };
  const speechFrames = runs.reduce((s, [a, b]) => s + b - a, 0);
  if (speechFrames < 25) return { ok: false, reason: "short" };

  // group runs into utterances separated by >= 600 ms silence
  const groups: [number, number][] = [];
  for (const r of runs) {
    const last = groups[groups.length - 1];
    if (last && r[0] - last[1] < 60) last[1] = r[1];
    else groups.push([r[0], r[1]]);
  }
  const cut = (a: number, b: number) => {
    const s = Math.max(0, (a - 10) * HOP), e = Math.min(pcm.length, (b + 10) * HOP + FRAME);
    return normaliseWithDeltas(mfccFrames(pcm.subarray(s, e)));
  };
  const whole = cut(runs[0][0], runs[runs.length - 1][1]);
  const segments = groups.length > 1 ? groups.filter(([a, b]) => b - a >= 25).map(([a, b]) => cut(a, b)) : [];
  return { ok: true, whole, segments, speechSec: (speechFrames * HOP) / SR, snrDb };
}

// ---------- Dynamic time warping: compares two utterances even when one is slower or stretched ----------
export function dtw(a: Float32Array[], b: Float32Array[]): number {
  const n = a.length, m = b.length;
  if (!n || !m) return Infinity;
  const band = Math.max(Math.abs(n - m) + 5, Math.floor(0.35 * Math.max(n, m)));
  const INF = 1e18;
  let prev = new Float64Array(m + 1).fill(INF);
  let cur = new Float64Array(m + 1).fill(INF);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    cur.fill(INF);
    const center = Math.round((i * m) / n);
    const lo = Math.max(1, center - band), hi = Math.min(m, center + band);
    const ai = a[i - 1];
    for (let j = lo; j <= hi; j++) {
      const bj = b[j - 1];
      let d = 0;
      for (let k = 0; k < ai.length; k++) { const t = ai[k] - bj[k]; d += t * t; }
      d = Math.sqrt(d);
      const best = Math.min(prev[j], cur[j - 1], prev[j - 1]);
      cur[j] = d + best;
    }
    [prev, cur] = [cur, prev];
  }
  return prev[m] / (n + m);
}
