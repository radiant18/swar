"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, ChevronLeft, ChevronRight, CircleAlert, Mic, RotateCcw, Volume2, X } from "lucide-react";
import { MicButton } from "@/components/MicButton";
import { ICONS, PhraseIcon } from "@/components/Icon";
import { useSwar } from "@/components/useSwar";
import { ensureSentence, getStatus, interpret, labelFor, learn, sentenceFor, speak, type Option, type Result, type Status } from "@/lib/engine";
import { CONTEXTS, type ContextKey } from "@/lib/phrases";
import { addHistory, getHistory, type Phrase } from "@/lib/store";

type OkResult = Extract<Result, { kind: "ok" }>;
type View =
  | { k: "idle" }
  | { k: "thinking" }
  | { k: "error"; text: string }
  | { k: "result"; r: OkResult; spoken: Option | null; confirmed: boolean }
  | { k: "fix"; r: OkResult | null };

const glass = "bg-surface shadow-[inset_0_0_0_1px_rgba(26,26,26,0.1)]";

export default function Talk() {
  const { settings: s, phrases } = useSwar();
  const [ctx, setCtx] = useState<ContextKey>("home");
  const [view, setView] = useState<View>({ k: "idle" });
  const [status, setStatus] = useState<Status | null>(null);
  const [typed, setTyped] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const lastAt = useRef(0);
  const lastResult = useRef<OkResult | null>(null);

  useEffect(() => { getStatus().then(setStatus); }, []);

  if (!s) return null;
  const lang = s.listenerLang;

  async function say(text: string) {
    setSpeaking(true);
    await speak(text, lang, s!);
    setSpeaking(false);
  }

  async function sayOption(o: Option, r: OkResult | null, learnIt: boolean) {
    setView({ k: "result", r: r ?? lastResult.current!, spoken: o, confirmed: learnIt });
    addHistory({ at: Date.now(), phraseId: o.phraseId, sentence: o.sentence, context: ctx });
    if (learnIt && o.phraseId && r) learn(o.phraseId, r.frames, r.audio);
    await say(o.sentence);
  }

  async function onRecorded(blob: Blob) {
    // A repeat within a few seconds of an unclear result is the same attempt, not a new request.
    const now = Date.now();
    const isRepeat = now - lastAt.current < 8000 && view.k === "result" && !view.spoken;
    lastAt.current = now;
    setView({ k: "thinking" });
    try {
      const recent = (await getHistory()).slice(0, 3).map((h) => h.sentence);
      const r = await interpret(blob, s!, CONTEXTS.find((c) => c.key === ctx)!.label, recent);
      if (r.kind === "error") {
        const text =
          r.reason === "noisy" ? "It's a little noisy here. Please try again somewhere quieter." :
          r.reason === "empty" ? "No phrases yet. Ask your family to finish setup." :
          "I didn't catch that. Hold the button and speak.";
        setView({ k: "error", text });
        return;
      }
      lastResult.current = r;
      if (r.level === "high") await sayOption(r.best, r, false);
      else setView(isRepeat && r.level === "low" ? { k: "fix", r } : { k: "result", r, spoken: null, confirmed: false });
    } catch (e) {
      console.error(e);
      setView({ k: "error", text: "Something went wrong. Please try again." });
    }
  }

  async function speakTyped() {
    const t = typed.trim();
    if (!t) return;
    setTyped("");
    const fake: Phrase = { id: "typed", icon: "message", meaning: t, sentences: {}, label: {}, templates: [], uses: 0, createdAt: 0 };
    const sentence = await ensureSentence(fake, lang).catch(() => t);
    await sayOption({ phraseId: null, meaning: t, sentence, icon: "message" }, lastResult.current, false);
  }

  const mode = status ? (status.ai ? "Smart mode" : "Private · on this phone") : "";

  return (
    <div className="fixed inset-0 overflow-y-auto bg-paper text-ink">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
        <header className="flex items-center justify-between pt-2">
          <Link href="/" aria-label="Back" className={`press flex h-12 w-12 items-center justify-center rounded-full ${glass}`}><ChevronLeft size={24} /></Link>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-ink-2 shadow-[inset_0_0_0_1px_rgba(26,26,26,0.12)]"><span className="h-1.5 w-1.5 rounded-full bg-ok" />{mode}</span>
        </header>

        <p className="label mt-5">Where are you?</p>
        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Where are you?">
          {CONTEXTS.map((c) => {
            const on = ctx === c.key;
            const I = ICONS[c.icon].Icon;
            return (
              <button key={c.key} role="radio" aria-checked={on} onClick={() => setCtx(c.key)}
                className={`press flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[0.85rem] font-medium ${on ? "bg-ink text-paper" : `${glass} text-ink-2`}`}>
                <I size={16} strokeWidth={2} />{c.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 flex-col justify-center py-4">
          {view.k === "idle" && (
            <div className="fade flex flex-col items-center">
              <h1 className="display text-center text-[2.4rem] leading-[1]">Say what <em>you need.</em></h1>
              <p className="mt-2 max-w-[17rem] text-center text-base leading-snug text-muted">Hold the button and speak.</p>
              <MicButton variant="orb" onRecorded={onRecorded} onError={(t) => setView({ k: "error", text: t })} idleText="Hold, speak, let go" />
            </div>
          )}

          {view.k === "thinking" && (
            <div className="fade flex flex-col items-center gap-8">
              <div className="relative flex h-[13.5rem] w-[13.5rem] items-center justify-center">
                <span className="absolute inset-10 rounded-full border border-ink/10" />
                <span className="spin absolute inset-10 rounded-full border-2 border-transparent border-t-ink" />
                <span className="breathe h-24 w-24 rounded-full" style={{ background: "radial-gradient(circle, #e2b8ff, rgba(240,215,255,0) 70%)" }} />
              </div>
              <p className="text-lg font-medium text-ink-2">Listening to what you said…</p>
            </div>
          )}

          {view.k === "error" && (
            <div className="fade flex flex-col items-center gap-6 text-center">
              <span className={`flex h-14 w-14 items-center justify-center rounded-full ${glass}`}><CircleAlert size={26} className="text-danger" /></span>
              <p className="display max-w-xs text-[2rem] leading-tight">{view.text}</p>
              <MicButton variant="orb" onRecorded={onRecorded} idleText="Try again" />
            </div>
          )}

          {view.k === "result" && view.spoken && (
            <div className="flex flex-col gap-4">
              <div className="rise flex flex-col gap-4">
                <div className="flex items-center gap-3 text-sm font-medium text-muted">
                  <span className={`eq flex h-5 items-center gap-[3px] ${speaking ? "text-lav-ink" : "text-ink/25"}`} aria-hidden>
                    {[10, 18, 14, 20, 10].map((h, i) => <span key={i} style={{ height: h, animationPlayState: speaking ? "running" : "paused" }} />)}
                  </span>
                  {speaking ? "Saying it out loud" : "Swar said"}
                </div>
                <PhraseIcon name={view.spoken.icon} size={44} />
                <p className="display text-[2.25rem] leading-[1.05]">{view.spoken.sentence}</p>
                <button onClick={() => say(view.spoken!.sentence)} className={`press flex w-fit items-center gap-2 rounded-full px-5 py-3 text-base font-medium text-ink-2 ${glass}`}>
                  <Volume2 size={18} /> Say it again
                </button>
              </div>
              {!view.confirmed ? (
                <div className="rise flex flex-col gap-3" style={{ animationDelay: "80ms" }}>
                <p className="text-base font-medium text-ink-2">Is this what you meant?</p>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setView({ k: "fix", r: view.r })} className={`press flex items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold ${glass}`}><X size={20} /> No</button>
                  <button onClick={() => { if (view.spoken?.phraseId) learn(view.spoken.phraseId, view.r.frames, view.r.audio); setView({ ...view, confirmed: true }); }} className="press btn-lav flex items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold"><Check size={20} /> Yes</button>
                </div>
                </div>
              ) : (
                <p className="fade flex items-center gap-2 text-base font-medium text-ok"><Check size={18} /> Got it. Swar learns your voice a little more each time.</p>
              )}
              <button onClick={() => setView({ k: "idle" })} className="press flex items-center justify-center gap-3 rounded-full bg-ink py-4 text-lg font-semibold text-paper glow"><Mic size={22} /> Speak again</button>
            </div>
          )}

          {view.k === "result" && !view.spoken && (
            <div className="flex flex-col gap-3">
              <p className="label rise">{view.r.level === "medium" ? "Swar is almost sure" : "Swar is not sure yet"}</p>
              <h2 className="display rise mb-3 text-[2.5rem] leading-[1.05]">{view.r.level === "medium" ? "Did you mean…" : "Is it one of these?"}</h2>
              <p className="rise -mt-2 mb-2 text-base text-muted">Tap the right one. Swar will say it and remember.</p>
              {view.r.options.map((o, i) => (
                <button key={i} onClick={() => sayOption(o, view.r, true)} className={`press rise flex items-center gap-4 rounded-[1.4rem] p-4 text-left ${i === 0 && view.r.level === "medium" ? "btn-lav" : glass}`} style={{ animationDelay: `${60 + i * 60}ms` }}>
                  <PhraseIcon name={o.icon} size={52} />
                  <span className="flex-1 text-[1.3rem] font-semibold leading-tight">{o.sentence}</span>
                  <ChevronRight size={22} className="opacity-40" />
                </button>
              ))}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button onClick={() => setView({ k: "idle" })} className="press flex items-center justify-center gap-2 rounded-2xl bg-ink py-5 text-lg font-semibold text-paper"><RotateCcw size={20} /> Say again</button>
                <button onClick={() => setView({ k: "fix", r: view.r })} className={`press rounded-2xl py-5 text-lg font-semibold ${glass}`}>Something else</button>
              </div>
            </div>
          )}

          {view.k === "fix" && (
            <div className="fade flex flex-col gap-4">
              <div>
                <h2 className="display text-[2.3rem] leading-[1.05]">What did you mean?</h2>
                <p className="mt-1 text-base text-muted">Tap it, or type it below. Swar will say it for you.</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {phrases.filter((p) => p.templates.length).map((p) => (
                  <button key={p.id} onClick={() => sayOption({ phraseId: p.id, meaning: p.meaning, sentence: sentenceFor(p, lang), icon: p.icon }, view.r, Boolean(view.r))}
                    className={`press flex items-center gap-3 rounded-2xl p-3 text-left ${glass}`}>
                    <PhraseIcon name={p.icon} size={40} />
                    <span className="text-base font-semibold leading-tight">{labelFor(p, s.userLang)}</span>
                  </button>
                ))}
              </div>
              <div className={`flex items-center gap-2 rounded-full p-1.5 pl-5 ${glass}`}>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && speakTyped()} placeholder="Type what you want to say" className="min-w-0 flex-1 bg-transparent py-2 text-lg text-ink placeholder:text-ink/35 focus:outline-none" />
                <button aria-label="Say it" onClick={speakTyped} disabled={!typed.trim()} className="press flex h-12 w-12 items-center justify-center rounded-full bg-ink text-paper disabled:opacity-30"><ArrowUp size={22} /></button>
              </div>
              <button onClick={() => setView({ k: "idle" })} className="press flex items-center justify-center gap-3 rounded-full bg-ink py-5 text-lg font-semibold text-paper glow"><Mic size={22} /> Say it again</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
