"use client";
import { useEffect, useState } from "react";
import { toPCM } from "@/lib/recorder";

// Draws the real shape of a recording, so the family can see it was captured.
export function Waveform({ blob, bars = 44, className = "" }: { blob: Blob; bars?: number; className?: string }) {
  const [peaks, setPeaks] = useState<number[] | null>(null);
  useEffect(() => {
    let live = true;
    toPCM(blob).then((pcm) => {
      const step = Math.max(1, Math.floor(pcm.length / bars));
      const out: number[] = [];
      for (let b = 0; b < bars; b++) {
        let s = 0;
        for (let i = b * step; i < Math.min(pcm.length, (b + 1) * step); i++) s += pcm[i] * pcm[i];
        out.push(Math.sqrt(s / step));
      }
      const max = Math.max(...out, 1e-4);
      if (live) setPeaks(out.map((v) => Math.max(0.06, v / max)));
    }).catch(() => live && setPeaks([]));
    return () => { live = false; };
  }, [blob, bars]);
  return (
    <div className={`flex h-16 items-center justify-between gap-[3px] ${className}`} aria-hidden>
      {(peaks ?? Array(bars).fill(0.08)).map((p, i) => (
        <span key={i} className="w-full rounded-full bg-current transition-all duration-300" style={{ height: `${p * 100}%`, opacity: 0.35 + p * 0.65 }} />
      ))}
    </div>
  );
}
