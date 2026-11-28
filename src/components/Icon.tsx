import {
  AudioLines, Bath, BedDouble, Coffee, Droplet, Fan, Glasses, Hand, HeartHandshake, HeartPulse, Hospital, House,
  IndianRupee, Landmark, MessageCircle, Phone, Pill, ShoppingBag, Soup, Thermometer, Toilet, Tv, Footprints,
  type LucideIcon,
} from "lucide-react";

// One consistent icon language: a soft pastel tile with a deep ink-tone glyph.
export const ICONS: Record<string, { Icon: LucideIcon; bg: string; fg: string }> = {
  water: { Icon: Droplet, bg: "#D9EAFF", fg: "#1D5FB0" },
  pain: { Icon: HeartPulse, bg: "#FFDCD6", fg: "#B8321C" },
  call: { Icon: Phone, bg: "#D3F0E0", fg: "#12704A" },
  medicine: { Icon: Pill, bg: "#EBDDFF", fg: "#6B3FB5" },
  toilet: { Icon: Toilet, bg: "#D2F1EE", fg: "#0F6E68" },
  food: { Icon: Soup, bg: "#FFEBC8", fg: "#93560A" },
  cost: { Icon: IndianRupee, bg: "#E6F2CC", fg: "#4C6B0F" },
  rest: { Icon: BedDouble, bg: "#E0E3FF", fg: "#3B46A8" },
  home: { Icon: House, bg: "#FFE2CC", fg: "#A8470F" },
  thanks: { Icon: HeartHandshake, bg: "#FFDDF3", fg: "#A62C7D" },
  hospital: { Icon: Hospital, bg: "#FFDCD6", fg: "#B8321C" },
  shop: { Icon: ShoppingBag, bg: "#FFEBC8", fg: "#93560A" },
  bank: { Icon: Landmark, bg: "#E0E3FF", fg: "#3B46A8" },
  message: { Icon: MessageCircle, bg: "#ECEBE0", fg: "#3F3F3A" },
  wave: { Icon: Hand, bg: "#FFEBC8", fg: "#93560A" },
  fan: { Icon: Fan, bg: "#D2F1EE", fg: "#0F6E68" },
  cold: { Icon: Thermometer, bg: "#D9EAFF", fg: "#1D5FB0" },
  glasses: { Icon: Glasses, bg: "#EBDDFF", fg: "#6B3FB5" },
  tv: { Icon: Tv, bg: "#E0E3FF", fg: "#3B46A8" },
  tea: { Icon: Coffee, bg: "#FFE2CC", fg: "#A8470F" },
  walk: { Icon: Footprints, bg: "#D3F0E0", fg: "#12704A" },
  bath: { Icon: Bath, bg: "#D2F1EE", fg: "#0F6E68" },
  voice: { Icon: AudioLines, bg: "#ECEBE0", fg: "#3F3F3A" },
};
export const CUSTOM_ICONS = ["message", "wave", "fan", "cold", "glasses", "tv", "tea", "walk", "bath", "voice"];

export function PhraseIcon({ name, size = 56, dark = false }: { name: string; size?: number; dark?: boolean }) {
  const it = ICONS[name] ?? ICONS.message;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[30%]"
      style={{ width: size, height: size, background: it.bg, color: it.fg, boxShadow: dark ? undefined : "inset 0 0 0 1px rgba(26,26,26,0.06)" }}
    >
      <it.Icon size={size * 0.48} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

export function Mark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="14" fill="#1a1a1a" />
      {[10, 17, 24, 31, 38].map((x, i) => {
        const h = [10, 20, 28, 18, 10][i];
        return <rect key={x} x={x - 2} y={24 - h / 2} width="4" height={h} rx="2" fill={i === 2 ? "#f0d7ff" : "#ffffeb"} />;
      })}
    </svg>
  );
}
