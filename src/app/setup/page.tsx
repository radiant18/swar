"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Check, ChevronLeft, Pencil, Play, Plus, RotateCcw } from "lucide-react";
import { MicButton } from "@/components/MicButton";
import { CUSTOM_ICONS, PhraseIcon } from "@/components/Icon";
import { Field, LangPick } from "@/components/LangPick";
import { Waveform } from "@/components/Waveform";
import { useSwar } from "@/components/useSwar";
import { resetCalibration } from "@/lib/engine";
import { analyse } from "@/lib/features";
import { STARTERS, type Lang } from "@/lib/phrases";
import { toPCM } from "@/lib/recorder";
import { getPhrases, putPhrase, saveSettings, uid, type Phrase } from "@/lib/store";

const TAKES = 2;
type Take = { blob: Blob; frames: Float32Array[]; url: string };

const Primary = ({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...p} className={`press btn-sun flex w-full items-center justify-between rounded-full py-5 pl-7 pr-5 text-lg font-semibold disabled:opacity-40 ${p.className ?? ""}`}>
    {children}
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper"><ArrowRight size={20} /></span>
  </button>
);

export default function SetupPage() {
  return (
    <Suspense>
      <Setup />
    </Suspense>
  );
}

function Setup() {
  const router = useRouter();
  const q = useSearchParams();
  const only = q.get("phrase"); // re-record one phrase from Settings
  const adding = q.get("add") === "1";
  const { settings: s, update } = useSwar();
  const [step, setStep] = useState<"profile" | "phrases" | "add" | "done">(only ? "phrases" : adding ? "add" : "profile");
  const [list, setList] = useState<Phrase[]>([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    (async () => {
      let ps = await getPhrases();
      if (!ps.length) {
        const now = Date.now();
        ps = STARTERS.map((st, i) => ({
          id: `starter-${st.key}`, starterKey: st.key, icon: st.icon, meaning: st.meaning, sentences: {}, label: {}, templates: [], uses: 0, createdAt: now + i,
        }));
        for (const p of ps) await putPhrase(p);
      }
      if (only) setList(ps.filter((p) => p.id === only));
      else {
        setList(ps);
        const first = ps.findIndex((p) => p.templates.length < TAKES);
        setIdx(first < 0 ? 0 : first);
      }
    })();
  }, [only]);

  if (!s) return null;
  if (step === "profile") return <Profile onNext={() => setStep("phrases")} />;
  if (step === "add")
    return <AddPhrase onAdded={(p) => { setList([p]); setIdx(0); setStep("phrases"); }} onCancel={() => router.push(adding ? "/settings" : "/")} />;
  if (step === "done")
    return (
      <div className="flex min-h-dvh flex-col pt-16">
        <span className="rise flex h-20 w-20 items-center justify-center rounded-full bg-sun text-ink shadow-[var(--shadow-lift)]"><Check size={40} strokeWidth={2.4} /></span>
        <h1 className="display rise mt-10 text-[3.4rem] leading-none" style={{ animationDelay: "60ms" }}>Swar is <em>ready.</em></h1>
        <p className="rise mt-5 text-lg leading-relaxed text-ink-2" style={{ animationDelay: "120ms" }}>
          It now knows how {s.name || "they"} say{s.name ? "s" : ""} {list.filter((p) => p.templates.length).length} everyday phrases. Every time you confirm what was meant, it learns a little more.
        </p>
        <div className="mt-auto flex flex-col gap-3 pt-10">
          <Primary onClick={async () => { await update({ setupDone: true }); router.push("/talk"); }}>Start speaking</Primary>
          <button onClick={() => setStep("add")} className="press flex items-center justify-center gap-2 rounded-full bg-surface py-4 text-base font-semibold hairline"><Plus size={18} /> Add another phrase</button>
        </div>
      </div>
    );

  const p = list[idx];
  if (!p) return null;
  return (
    <RecordPhrase
      key={p.id}
      phrase={p}
      lang={s.userLang}
      index={idx}
      total={list.length}
      replace={Boolean(only)}
      onBack={idx > 0 ? () => setIdx(idx - 1) : () => (only || adding ? router.push("/settings") : setStep("profile"))}
      onDone={async (saved?: Phrase) => {
        resetCalibration();
        if (saved) setList((l) => l.map((x) => (x.id === saved.id ? saved : x)));
        if (only || adding) { await saveSettings({ setupDone: true }); router.push("/settings"); return; }
        if (idx + 1 < list.length) setIdx(idx + 1);
        else setStep("done");
      }}
    />
  );
}

function Profile({ onNext }: { onNext: () => void }) {
  const { settings: s, update } = useSwar();
  const file = useRef<HTMLInputElement>(null);
  if (!s) return null;
  const pickPhoto = (f: File) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const n = 320;
      c.width = c.height = n;
      const k = Math.max(n / img.width, n / img.height);
      c.getContext("2d")!.drawImage(img, (n - img.width * k) / 2, (n - img.height * k) / 2, img.width * k, img.height * k);
      update({ photo: c.toDataURL("image/jpeg", 0.85) });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  return (
    <div className="flex flex-col gap-7 pt-6">
      <StepBar step={1} label="About them" back={<Link href="/" aria-label="Back" className="press flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-[var(--shadow-card)]"><ChevronLeft size={22} /></Link>} />
      <div className="rise">
        <h1 className="display text-[2.9rem] leading-[1]">Who is Swar <em>for?</em></h1>
        <p className="mt-3 text-base leading-relaxed text-muted">A family member or caregiver does this part. It takes about five minutes.</p>
      </div>
      <div className="rise flex items-center gap-4" style={{ animationDelay: "60ms" }}>
        <button type="button" aria-label="Add photo" onClick={() => file.current?.click()} className="press relative h-[4.5rem] w-[4.5rem] shrink-0 rounded-full bg-surface shadow-[var(--shadow-card)]">
          {s.photo ? <img src={s.photo} alt="" className="h-full w-full rounded-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-muted"><Camera size={28} strokeWidth={1.7} /></span>}
          <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-paper ring-4 ring-paper"><Plus size={16} /></span>
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && pickPhoto(e.target.files[0])} />
        <div className="flex-1"><Field label="Their name" value={s.name} onChange={(e) => update({ name: e.target.value })} placeholder="Ramesh" /></div>
      </div>
      <div className="rise flex flex-col gap-6" style={{ animationDelay: "120ms" }}>
        <LangPick label="They speak" value={s.userLang} onChange={(v) => update({ userLang: v })} />
        <LangPick label="Speaks to others in" value={s.listenerLang} onChange={(v) => update({ listenerLang: v })} />
        <Field label="Family phone, for the help button" value={s.familyPhone} onChange={(e) => update({ familyPhone: e.target.value })} inputMode="tel" placeholder="+91 98xxx xxxxx" />
      </div>
      <div className="rounded-2xl bg-raised p-4 text-[0.95rem] leading-relaxed text-ink-2">
        <span className="font-semibold text-ink">Next:</span> they say 10 everyday phrases, twice each, in their own way. You listen and confirm. Find a quiet spot.
      </div>
      <Primary onClick={onNext}>Continue</Primary>
    </div>
  );
}

function StepBar({ step, label, back, progress }: { step: number; label: string; back?: React.ReactNode; progress?: number }) {
  return (
    <div className="flex items-center gap-4">
      {back}
      <div className="flex-1">
        <div className="flex justify-between text-[0.8rem] font-medium text-muted">
          <span>{label}</span>
          <span>Step {step} of 2</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
          <div className="h-full bg-ink rounded-full transition-all duration-500" style={{ width: `${progress ?? (step === 1 ? 12 : 50)}%` }} />
        </div>
      </div>
    </div>
  );
}

function RecordPhrase({ phrase, lang, index, total, replace, onDone, onBack }: { phrase: Phrase; lang: Lang; index: number; total: number; replace: boolean; onDone: (saved?: Phrase) => void; onBack: () => void }) {
  const starter = STARTERS.find((x) => x.key === phrase.starterKey);
  const [meaning, setMeaning] = useState(phrase.meaning);
  const [editing, setEditing] = useState(false);
  const [takes, setTakes] = useState<Take[]>([]);
  const [pending, setPending] = useState<Take | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const already = replace ? 0 : Math.min(TAKES, phrase.templates.length);
  const done = already + takes.length;
  const need = TAKES - done;
  const label = starter?.label[lang] ?? phrase.label[lang] ?? phrase.meaning;
  const english = starter?.meaning ?? phrase.meaning;

  async function onRecorded(blob: Blob) {
    setBusy(true);
    setMsg(null);
    try {
      const a = analyse(await toPCM(blob));
      if (!a.ok) {
        setMsg(a.reason === "noisy" ? "Too much background noise. Try somewhere quieter." : "That was too quiet or short. Hold the button and say it again.");
        return;
      }
      const url = URL.createObjectURL(blob);
      setPending({ blob, frames: a.whole, url });
      new Audio(url).play().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!pending) return;
    const next = [...takes, pending];
    setTakes(next);
    setPending(null);
    if (TAKES - already - next.length <= 0) await save(next);
  }

  async function save(ts: Take[]) {
    const changed = meaning.trim() && meaning.trim() !== phrase.meaning;
    const p: Phrase = {
      ...phrase,
      meaning: meaning.trim() || phrase.meaning,
      ...(changed ? { starterKey: undefined, sentences: {}, label: { en: meaning.trim(), [lang]: meaning.trim() } } : {}),
      templates: [
        ...(replace ? phrase.templates.filter((t) => t.source === "learned") : phrase.templates),
        ...ts.map((t) => ({ id: uid(), at: Date.now(), frames: t.frames, audio: t.blob, source: "setup" as const })),
      ],
    };
    await putPhrase(p);
    onDone(p);
  }

  return (
    <div className="flex min-h-dvh flex-col gap-6 pt-6">
      <StepBar
        step={2}
        label={`Phrase ${index + 1} of ${total}`}
        progress={50 + ((index + done / TAKES) / Math.max(1, total)) * 50}
        back={<button onClick={onBack} aria-label="Back" className="press flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-[var(--shadow-card)]"><ChevronLeft size={22} /></button>}
      />

      <div className="rise rounded-[2rem] bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-start justify-between">
          <PhraseIcon name={phrase.icon} size={64} />
          <div className="flex gap-1.5" aria-label={`${done} of ${TAKES} recordings`}>
            {Array.from({ length: TAKES }).map((_, i) => (
              <span key={i} className={`flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ${i < done ? "bg-ok text-white" : "bg-raised text-muted"}`}>
                {i < done ? <Check size={12} strokeWidth={3} /> : null}{i + 1}
              </span>
            ))}
          </div>
        </div>
        <p className="display mt-5 text-[2.6rem] leading-[1.05]">{label}</p>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="mt-1 flex items-center gap-1.5 text-base text-muted">
            {meaning !== english ? meaning : english} <Pencil size={14} />
          </button>
        ) : (
          <div className="mt-3"><Field label="What it means (you can change this)" value={meaning} onChange={(e) => setMeaning(e.target.value)} autoFocus /></div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-5">
        {!pending && need > 0 && (
          <>
            <p className="display text-center text-[1.7rem] leading-tight">{done ? "Once more, please." : "Ask them to say it, their own way."}</p>
            <MicButton onRecorded={onRecorded} disabled={busy} idleText="Hold, speak, let go" onError={setMsg} />
          </>
        )}

        {pending && (
          <div className="rise w-full rounded-[2rem] bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-4">
              <button aria-label="Play recording" onClick={() => new Audio(pending.url).play()} className="press flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-paper"><Play size={22} fill="currentColor" /></button>
              <Waveform blob={pending.blob} className="flex-1 text-ink" />
            </div>
            <p className="mt-5 text-center text-lg font-semibold">Did they say “{label}”?</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button onClick={() => setPending(null)} className="press flex items-center justify-center gap-2 rounded-2xl bg-raised py-4 text-lg font-semibold"><RotateCcw size={18} /> Redo</button>
              <button onClick={confirm} className="press flex items-center justify-center gap-2 rounded-2xl bg-ok py-4 text-lg font-semibold text-white"><Check size={20} /> Confirm</button>
            </div>
          </div>
        )}

        {msg && <p className="fade w-full rounded-2xl bg-danger/15 p-4 text-center text-base font-medium text-danger">{msg}</p>}
        {!pending && need <= 0 && <Primary onClick={() => save([])}>Next phrase</Primary>}
      </div>

      {!pending && need > 0 && !replace && (
        <button onClick={() => onDone()} className="pb-2 text-center text-base font-medium text-muted">Skip this phrase</button>
      )}
    </div>
  );
}

function AddPhrase({ onAdded, onCancel }: { onAdded: (p: Phrase) => void; onCancel: () => void }) {
  const [meaning, setMeaning] = useState("");
  const [icon, setIcon] = useState("message");
  return (
    <div className="flex min-h-dvh flex-col gap-7 pt-6">
      <button onClick={onCancel} aria-label="Back" className="press flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-[var(--shadow-card)]"><ChevronLeft size={22} /></button>
      <div className="rise">
        <h1 className="display text-[2.9rem] leading-[1]">Add a <em>phrase</em></h1>
        <p className="mt-3 text-base text-muted">Something they say often. You&apos;ll record it next.</p>
      </div>
      <Field label="What it means" autoFocus value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="Please turn on the fan" />
      <fieldset>
        <legend className="mb-2 label">Pick an icon</legend>
        <div className="grid grid-cols-5 gap-2.5">
          {CUSTOM_ICONS.map((k) => (
            <button key={k} type="button" aria-pressed={icon === k} onClick={() => setIcon(k)} className={`press flex items-center justify-center rounded-2xl p-2 ${icon === k ? "bg-surface shadow-[inset_0_0_0_2px_var(--color-ink)]" : "bg-surface hairline"}`}>
              <PhraseIcon name={k} size={44} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-auto pb-2">
        <Primary
          disabled={!meaning.trim()}
          onClick={async () => {
            const p: Phrase = { id: uid(), icon, meaning: meaning.trim(), sentences: {}, label: { en: meaning.trim() }, templates: [], uses: 0, createdAt: Date.now() };
            await putPhrase(p);
            onAdded(p);
          }}
        >
          Record it
        </Primary>
      </div>
    </div>
  );
}
