"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, AudioLines, Languages, Lock, MapPin, MessageCircle, Mic, Phone, Settings2, Siren, X } from "lucide-react";
import { useSwar } from "@/components/useSwar";
import { Speaking } from "@/components/Speaking";
import { Mark, PhraseIcon } from "@/components/Icon";
import { countUse, labelFor, sentenceFor, speak } from "@/lib/engine";
import { HELP } from "@/lib/phrases";
import { addHistory, type Phrase } from "@/lib/store";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home() {
  const { settings: s, phrases } = useSwar();
  const [saying, setSaying] = useState<{ text: string; icon?: string; tone?: "night" | "alert" } | null>(null);
  const [help, setHelp] = useState<{ lat: number; lng: number } | null | "finding">(null);

  if (!s) return null;
  if (!s.setupDone) return <Welcome />;

  const quick = [...phrases].filter((p) => p.templates.length).sort((a, b) => b.uses - a.uses || a.createdAt - b.createdAt).slice(0, 10);

  async function say(p: Phrase) {
    const text = sentenceFor(p, s!.listenerLang);
    setSaying({ text, icon: p.icon });
    countUse(p.id);
    addHistory({ at: Date.now(), phraseId: p.id, sentence: text, context: "quick" });
    await speak(text, s!.listenerLang, s!);
    setSaying(null);
  }

  async function emergency() {
    const text = HELP[s!.listenerLang];
    setSaying({ text, tone: "alert" });
    setHelp("finding");
    navigator.geolocation?.getCurrentPosition(
      (pos) => setHelp({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 },
    );
    await speak(text, s!.listenerLang, s!);
    await speak(text, s!.listenerLang, s!);
    setSaying(null);
  }

  const mapUrl = help && help !== "finding" ? `https://maps.google.com/?q=${help.lat.toFixed(5)},${help.lng.toFixed(5)}` : null;
  const helpMsg = `${s.name || "I"} need${s.name ? "s" : ""} help now.${mapUrl ? ` Location: ${mapUrl}` : ""} (sent from Swar)`;
  const phone = s.familyPhone.replace(/[^\d+]/g, "");
  const initials = (s.name || "S").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="flex flex-col gap-7 pt-6">
      <header className="rise flex items-center gap-4">
        {s.photo ? (
          <img src={s.photo} alt="" className="h-14 w-14 rounded-full object-cover ring-1 ring-ink/10" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sun text-lg font-semibold text-ink">{initials}</div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{greeting()}</p>
          <h1 className="display truncate text-[2rem] leading-tight">{s.name ? s.name.split(" ")[0] : "Welcome"}</h1>
        </div>
        <Link href="/settings" aria-label="Settings" className="press glass flex h-14 w-14 items-center justify-center rounded-full text-ink">
          <Settings2 size={24} strokeWidth={1.8} />
        </Link>
      </header>

      <Link href="/talk" className="press rise relative block overflow-hidden rounded-[2rem] bg-deep p-6 text-paper glow" style={{ animationDelay: "40ms" }}>
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-sun/15" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="display text-[3.3rem] italic leading-none">Speak</p>
            <p className="mt-3 text-[0.95rem] leading-snug text-paper/80">Tap, then say anything.</p>
          </div>
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <span className="breathe absolute inset-0 rounded-full bg-sun/30" />
            <span className="relative flex h-[4.2rem] w-[4.2rem] items-center justify-center rounded-full bg-sun text-ink shadow-xl">
              <Mic size={30} strokeWidth={2.2} />
            </span>
          </div>
        </div>
      </Link>

      <section aria-label="Quick phrases" className="rise" style={{ animationDelay: "80ms" }}>
        <div className="mb-3 px-1">
          <h2 className="display text-[1.7rem] leading-none">Quick phrases</h2>
          <p className="mt-1 text-[0.85rem] text-muted">Tap one and Swar says it out loud.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {quick.map((p) => (
            <button key={p.id} onClick={() => say(p)} className="press flex min-h-[7.5rem] flex-col items-start justify-between gap-3 rounded-[1.6rem] bg-surface p-4 text-left shadow-[var(--shadow-card)] active:bg-raised">
              <PhraseIcon name={p.icon} size={48} />
              <span>
                <span className="block text-[1.1rem] font-semibold leading-tight">{labelFor(p, s.userLang)}</span>
                {s.userLang !== "en" && <span className="mt-0.5 block text-[0.75rem] text-muted">{labelFor(p, "en")}</span>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <button onClick={emergency} className="press rise glow-red flex items-center gap-4 rounded-[1.6rem] bg-coral p-5 text-left text-ink" style={{ animationDelay: "120ms" }}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-coral"><Siren size={28} strokeWidth={2} /></span>
        <span className="flex-1">
          <span className="block text-[1.35rem] font-semibold leading-tight">I need help</span>
          <span className="block text-sm text-ink/75">Calls out for help and finds your location</span>
        </span>
      </button>

      {help && (
        <div className="fade fixed inset-0 z-40 flex items-end bg-ink/40 p-3" onClick={() => setHelp(null)}>
          <div className="rise w-full rounded-[2rem] bg-surface p-6 shadow-[var(--shadow-lift)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.08em] text-danger">Help</p>
                <p className="display mt-1 text-[1.9rem] leading-tight">Tell your family</p>
              </div>
              <button aria-label="Close" onClick={() => setHelp(null)} className="press flex h-12 w-12 items-center justify-center rounded-full bg-raised"><X size={22} /></button>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-raised p-4">
              <MapPin size={22} className="shrink-0 text-danger" />
              {mapUrl ? (
                <a className="text-base font-medium underline decoration-hair underline-offset-4" href={mapUrl} target="_blank" rel="noreferrer">Location found · open map</a>
              ) : (
                <span className="text-base text-muted">Finding your location…</span>
              )}
            </div>
            {phone ? (
              <div className="mt-4 grid grid-cols-1 gap-3">
                <a href={`tel:${phone}`} className="press flex items-center justify-center gap-2 rounded-2xl bg-ink py-4 text-lg font-semibold text-paper"><Phone size={20} /> Call family</a>
                <a href={`https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(helpMsg)}`} target="_blank" rel="noreferrer" className="press flex items-center justify-center gap-2 rounded-2xl bg-[#128C4B] py-4 text-lg font-semibold text-white"><MessageCircle size={20} /> Send location on WhatsApp</a>
              </div>
            ) : (
              <Link href="/settings" className="mt-4 block rounded-2xl bg-raised p-4 text-base text-muted">Add a family phone number in Settings to call or message them from here.</Link>
            )}
          </div>
        </div>
      )}

      {saying && <Speaking text={saying.text} icon={saying.icon} tone={saying.tone} onClose={() => setSaying(null)} />}
    </div>
  );
}

function Welcome() {
  const points = [
    { Icon: Mic, t: "Record 10 phrases together", d: "Family helps once. Each phrase is said twice, in their own way." },
    { Icon: AudioLines, t: "They speak, Swar listens", d: "Swar learns how they say things, even when others can't follow." },
    { Icon: Languages, t: "Swar says it clearly", d: "Out loud and in big text, in 6 Indian languages." },
  ];
  return (
    <div className="flex min-h-dvh flex-col pt-8">
      <div className="rise flex items-center gap-2.5">
        <Mark size={34} />
        <span className="text-xl font-semibold tracking-tight">Swar</span>
      </div>
      <p className="label rise mt-10 text-center">For speech that&apos;s hard to follow</p>
      <h1 className="display rise mt-4 text-center text-[2.75rem] leading-[1.02]" style={{ animationDelay: "60ms" }}>
        Every voice deserves to be <em>understood.</em>
      </h1>
      <p className="rise mx-auto mt-5 max-w-[19rem] text-center text-[1.02rem] leading-relaxed text-ink-2" style={{ animationDelay: "120ms" }}>
        For people after a stroke, oral cancer surgery, or living with Parkinson&apos;s, cerebral palsy or a stammer.
      </p>
      <div className="rise mx-auto mt-8 w-full max-w-[19rem]" style={{ animationDelay: "160ms" }} aria-hidden>
        <div className="flex items-center gap-3 rounded-2xl bg-raised px-4 py-3">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-muted">They say</span>
          <span className="eq flex h-7 flex-1 items-center justify-end gap-[3px] text-muted/70">
            {[8, 20, 6, 26, 12, 4, 18, 24, 7, 14, 22, 5].map((h, i) => <span key={i} style={{ height: h, width: 3, animationDelay: `${(i % 5) * 0.13}s` }} />)}
          </span>
        </div>
        <div className="mx-auto my-1.5 h-5 w-px bg-ink/20" />
        <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-lift)]">
          <span className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-sun-ink"><span className="h-1.5 w-1.5 rounded-full bg-sun" />Swar says</span>
          <p className="display mt-1.5 text-[1.6rem] leading-tight">I need water, please.</p>
        </div>
      </div>
      <div className="rise mt-10 rounded-[1.75rem] bg-surface p-5 shadow-[var(--shadow-card)]" style={{ animationDelay: "200ms" }}>
        <p className="label">How it works</p>
        <ol className="mt-4 flex flex-col gap-4">
          {points.map(({ Icon, t, d }, i) => (
            <li key={t} className="flex gap-4">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sun text-ink">
                <Icon size={20} strokeWidth={1.9} />
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[0.65rem] font-bold text-paper">{i + 1}</span>
              </span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className="block text-[0.9rem] leading-snug text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="rise mt-5 flex items-center justify-center gap-2 text-[0.85rem] text-muted" style={{ animationDelay: "240ms" }}><Lock size={15} /> Recordings never leave this phone.</p>
      <div className="mt-auto pt-8">
        <Link href="/setup" className="press btn-sun flex items-center justify-between rounded-full py-5 pl-7 pr-5 text-lg font-semibold">
          Start setup
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper"><ArrowRight size={20} /></span>
        </Link>
        <p className="mt-3 text-center text-sm text-muted">With a family member · about 5 minutes</p>
      </div>
    </div>
  );
}
