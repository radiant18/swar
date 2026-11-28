"use client";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Recorder } from "@/lib/recorder";

type Props = { onRecorded: (b: Blob) => void; disabled?: boolean; variant?: "orb" | "light"; idleText?: string; onError?: (m: string) => void };

// Hold to talk. A quick tap also works (tap to start, tap again to stop) for shaky hands.
export function MicButton({ onRecorded, disabled, variant = "light", idleText = "Hold to speak", onError }: Props) {
  const rec = useRef<Recorder | null>(null);
  const [state, setState] = useState<"idle" | "rec">("idle");
  const [level, setLevel] = useState(0);
  const downAt = useRef(0);
  const tapMode = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf = useRef(0);

  useEffect(() => () => { rec.current?.cancel(); cancelAnimationFrame(raf.current); if (timer.current) clearTimeout(timer.current); }, []);

  const loop = () => { setLevel(rec.current?.level() ?? 0); raf.current = requestAnimationFrame(loop); };

  async function start() {
    // Development-only test hook: feed a prepared recording instead of the live mic.
    const testFile = process.env.NODE_ENV !== "production" ? (window as unknown as { __swarFile?: string }).__swarFile : undefined;
    if (testFile) {
      const b = await fetch(`/__test/${testFile}`).then((r) => r.blob());
      onRecorded(b);
      return;
    }
    try {
      const r = new Recorder();
      rec.current = r;
      setState("rec");
      await r.start();
      if ("vibrate" in navigator) navigator.vibrate?.(40);
      loop();
      timer.current = setTimeout(stop, 12000);
    } catch {
      setState("idle");
      onError?.("Please allow the microphone so Swar can hear you.");
    }
  }
  async function stop() {
    if (timer.current) clearTimeout(timer.current);
    cancelAnimationFrame(raf.current);
    const r = rec.current;
    rec.current = null;
    tapMode.current = false;
    setState("idle");
    setLevel(0);
    if (!r) return;
    try { onRecorded(await r.stop()); } catch { /* cancelled */ }
  }

  const onDown = (e: React.PointerEvent) => {
    if (disabled) return;
    e.preventDefault();
    if (state === "rec") { if (tapMode.current) stop(); return; }
    downAt.current = Date.now();
    start();
  };
  const onUp = () => {
    if (state !== "rec" && !rec.current) return;
    if (tapMode.current) return;
    if (Date.now() - downAt.current < 400) { tapMode.current = true; return; }
    // wait a moment so the last syllable is captured
    setTimeout(stop, 250);
  };

  const recording = state === "rec";
  const hint = recording ? (tapMode.current ? "Listening… tap again when done" : "Listening… let go when done") : idleText;

  if (variant === "orb") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex h-[13.5rem] w-[13.5rem] items-center justify-center">
          <span className="absolute inset-3 rounded-full bg-sun transition-all duration-150" style={{ opacity: recording ? 0.55 + level * 0.45 : 0.45, transform: `scale(${recording ? 1 + level * 0.18 : 1})` }} />
          {!recording && <span className="breathe absolute inset-3 rounded-full border border-ink/10" />}
          <span className="absolute inset-9 rounded-full border border-ink/10" />
          <button
            aria-label={recording ? "Stop" : idleText}
            disabled={disabled}
            onPointerDown={onDown}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative z-10 flex h-32 w-32 items-center justify-center rounded-full bg-deep text-paper shadow-[0_18px_40px_-18px_rgba(43,42,107,0.8)] transition-transform duration-200 ${disabled ? "opacity-40" : ""}`}
            style={{ transform: `scale(${recording ? 1.04 + level * 0.08 : 1})` }}
          >
            {recording ? (
              <span className="eq flex h-12 items-center gap-[5px]" aria-hidden>
                {[0.5, 0.85, 1, 0.75, 0.5].map((h, i) => <span key={i} style={{ height: `${Math.max(14, 48 * h * (0.4 + level * 1.4))}px`, width: 6, animation: "none" }} />)}
              </span>
            ) : (
              <Mic size={48} strokeWidth={1.7} />
            )}
          </button>
        </div>
        <p className={`text-lg font-medium tracking-tight ${recording ? "text-ink" : "text-muted"}`}>{hint}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        aria-label={recording ? "Stop" : idleText}
        disabled={disabled}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`press relative flex h-32 w-32 items-center justify-center rounded-full bg-deep text-paper shadow-[var(--shadow-lift)] ${disabled ? "opacity-40" : ""}`}
        style={{ transform: recording ? `scale(${1.03 + level * 0.1})` : undefined }}
      >
        <span className="absolute inset-0 -z-10 rounded-full bg-sun transition-transform duration-150" style={{ transform: `scale(${recording ? 1.2 + level * 0.4 : 1.12})`, opacity: recording ? 0.9 : 0.6 }} />
        {recording ? (
          <span className="eq relative flex h-10 items-center gap-[4px]" aria-hidden>
            {[0.5, 0.85, 1, 0.75, 0.5].map((h, i) => <span key={i} style={{ height: `${Math.max(10, 40 * h * (0.4 + level * 1.4))}px`, animation: "none" }} />)}
          </span>
        ) : (
          <Mic size={44} strokeWidth={1.8} />
        )}
      </button>
      <p className={`text-base font-medium ${recording ? "text-ink" : "text-muted"}`}>{hint}</p>
    </div>
  );
}
