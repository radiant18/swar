"use client";
import { PhraseIcon } from "./Icon";

// Full-screen card showing what Swar is saying, so the listener can read it too.
export function Speaking({ text, icon, onClose, tone = "night" }: { text: string; icon?: string; onClose: () => void; tone?: "night" | "alert" }) {
  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-live="assertive"
      className={`fade fixed inset-0 z-50 flex flex-col px-7 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))] ${tone === "alert" ? "bg-coral text-ink" : "bg-night text-paper"}`}
    >
      <div className="relative flex items-center gap-3 text-sm font-medium opacity-70">
        <span className={`eq flex h-5 items-center gap-[3px] ${tone === "alert" ? "text-ink" : "text-sun"}`} aria-hidden>
          <span style={{ height: 10 }} /><span style={{ height: 18 }} /><span style={{ height: 14 }} /><span style={{ height: 20 }} /><span style={{ height: 10 }} />
        </span>
        Speaking for you
      </div>
      <div className="relative flex flex-1 flex-col justify-center gap-7">
        {icon && <div className="rise"><PhraseIcon name={icon} size={72} dark /></div>}
        <p className="display rise text-[2.9rem] leading-[1.05]" style={{ animationDelay: "60ms" }}>{text}</p>
      </div>
      <p className="relative text-center text-sm opacity-60">Tap anywhere to close</p>
    </div>
  );
}
