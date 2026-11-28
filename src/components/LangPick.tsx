"use client";
import { LANG_CODES, LANGS, type Lang } from "@/lib/phrases";

export function LangPick({ label, value, onChange }: { label: string; value: Lang; onChange: (v: Lang) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 label">{label}</legend>
      <div className="grid grid-cols-3 gap-2">
        {LANG_CODES.map((l) => {
          const on = value === l;
          return (
            <button key={l} type="button" aria-pressed={on} onClick={() => onChange(l)}
              className={`press rounded-2xl px-1 py-3.5 text-[0.92rem] font-semibold ${on ? "bg-ink text-paper" : "bg-surface text-ink-2 hairline"}`}>
              {LANGS[l].native}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; t: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 label">{label}</legend>
      <div className="flex rounded-2xl bg-raised p-1">
        {options.map((o) => {
          const on = value === o.v;
          return (
            <button key={String(o.v)} type="button" aria-pressed={on} onClick={() => onChange(o.v)}
              className={`flex-1 rounded-xl py-3 text-base font-semibold transition ${on ? "bg-surface text-ink shadow-[var(--shadow-card)]" : "text-muted"}`}>
              {o.t}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Field({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block rounded-2xl bg-surface px-4 pb-3 pt-2.5 hairline focus-within:shadow-[inset_0_0_0_2px_var(--color-ink)]">
      <span className="block text-[0.75rem] font-medium text-muted">{label}</span>
      <input {...rest} className="mt-0.5 w-full bg-transparent text-[1.15rem] font-medium placeholder:text-ink/30 focus:outline-none" />
    </label>
  );
}
