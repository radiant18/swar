"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, Lock, Mic, Plus, RotateCcw, Trash2, Volume2 } from "lucide-react";
import { Field, LangPick, Segmented } from "@/components/LangPick";
import { PhraseIcon } from "@/components/Icon";
import { useSwar } from "@/components/useSwar";
import { getStatus, labelFor, resetCalibration, sentenceFor, speak, type Status } from "@/lib/engine";
import { deletePhrase, wipeAll } from "@/lib/store";

function Section({ title, desc, children, action }: { title: string; desc?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rise">
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <h2 className="display text-[2rem] leading-none">{title}</h2>
          {desc && <p className="mt-1.5 text-[0.85rem] leading-snug text-muted">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="flex flex-col gap-5 rounded-[1.75rem] bg-surface p-4 shadow-[var(--shadow-card)]">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { settings: s, phrases, update, reload } = useSwar();
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => { getStatus().then(setStatus); }, []);
  if (!s) return null;

  const engine = [
    { on: true, t: "Personal voice matching", d: "Runs on this phone" },
    { on: Boolean(status?.stt), t: "Indian-language speech recognition", d: "Sarvam AI" },
    { on: Boolean(status?.ai), t: "Understanding with context", d: "Claude" },
    { on: Boolean(status?.tts), t: "Natural Indian voice", d: status?.tts ? "Sarvam AI" : "Using the phone's voice" },
  ];

  return (
    <div className="flex flex-col gap-9 pt-6">
      <header className="flex items-center gap-4">
        <Link href="/" aria-label="Back" className="press flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-[var(--shadow-card)]"><ChevronLeft size={22} /></Link>
        <h1 className="display text-[2.6rem] leading-none">Settings</h1>
      </header>

      <Section title="Voice" desc="The language they speak, and how Swar talks to others.">
        <LangPick label="They speak" value={s.userLang} onChange={(v) => update({ userLang: v })} />
        <LangPick label="Speaks to others in" value={s.listenerLang} onChange={(v) => update({ listenerLang: v })} />
        <Segmented label="Voice" value={s.voice} onChange={(v) => update({ voice: v })} options={[{ v: "female" as const, t: "Female" }, { v: "male" as const, t: "Male" }]} />
        <Segmented label="Speed" value={s.voiceSpeed} onChange={(v) => update({ voiceSpeed: v })} options={[{ v: 0.75, t: "Slow" }, { v: 0.9, t: "Normal" }, { v: 1.1, t: "Fast" }]} />
        <button onClick={() => speak(phrases[0] ? sentenceFor(phrases[0], s.listenerLang) : "Hello, this is Swar.", s.listenerLang, s)} className="press flex items-center justify-center gap-2 btn-sun rounded-2xl py-4 text-base font-semibold">
          <Volume2 size={20} /> Hear the voice
        </button>
      </Section>

      <Section title="Display" desc="Make all the words on screen bigger.">
        <Segmented label="Text size" value={s.textSize} onChange={(v) => update({ textSize: v })} options={[{ v: 1 as const, t: "Large" }, { v: 1.2 as const, t: "Larger" }, { v: 1.4 as const, t: "Largest" }]} />
      </Section>

      <Section title="Family" desc="The help button calls this number.">
        <Field label="Their name" value={s.name} onChange={(e) => update({ name: e.target.value })} />
        <Field label="Family phone number" value={s.familyPhone} onChange={(e) => update({ familyPhone: e.target.value })} inputMode="tel" />
      </Section>

      <Section title="Phrase bank" desc="Things they say often. Tap the mic to record one again." action={<Link href="/setup?add=1" className="press flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper"><Plus size={16} /> Add</Link>}>
        <ul className="-my-2 divide-y divide-hair">
          {phrases.map((p) => (
            <li key={p.id} className="flex items-center gap-2.5 py-3">
              <PhraseIcon name={p.icon} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[1.05rem] font-semibold">{labelFor(p, s.userLang)}</p>
                <p className="truncate text-[0.75rem] text-muted">{p.templates.length ? `${p.templates.length} clips` : "Not recorded"}</p>
              </div>
              <Link href={`/setup?phrase=${p.id}`} aria-label={`Re-record ${p.meaning}`} className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised"><Mic size={17} /></Link>
              <button aria-label={`Delete ${p.meaning}`} onClick={async () => { if (confirm(`Delete "${p.meaning}"?`)) { await deletePhrase(p.id); resetCalibration(); reload(); } }} className="press flex h-10 w-8 shrink-0 items-center justify-center text-muted"><Trash2 size={17} /></button>
            </li>
          ))}
        </ul>
        <Link href="/setup" className="press flex items-center justify-center gap-2 rounded-2xl bg-raised py-3.5 text-base font-semibold"><RotateCcw size={18} /> Run setup again</Link>
      </Section>

      <Section title="How Swar understands" desc="Green means switched on.">
        <ul className="-my-1 flex flex-col gap-3">
          {engine.map((e) => (
            <li key={e.t} className="flex items-center gap-3">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${e.on ? "bg-ok" : "bg-sand"}`} />
              <span className="flex-1">
                <span className="block text-[0.98rem] font-medium">{e.t}</span>
                <span className="block text-[0.78rem] text-muted">{e.on ? e.d : "Off"}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-2.5 rounded-2xl bg-raised p-4 text-[0.88rem] leading-relaxed text-ink-2"><Lock size={16} className="mt-0.5 shrink-0" /> Recordings and the phrase bank are stored only on this phone.</p>
      </Section>

      <button
        onClick={async () => { if (confirm("Erase all recordings and settings from this phone? This cannot be undone.")) { await wipeAll(); try { localStorage.removeItem("swar-text"); } catch {} router.push("/"); location.reload(); } }}
        className="press mb-4 rounded-2xl py-4 text-base font-semibold text-danger"
      >
        Erase everything on this phone
      </button>
    </div>
  );
}
