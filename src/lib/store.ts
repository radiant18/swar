"use client";
// Everything about the user (recordings, phrase bank, settings) stays on their own phone in IndexedDB.
import type { Lang } from "./phrases";

export type Template = { id: string; at: number; frames: Float32Array[]; audio: Blob; source: "setup" | "learned" };
export type Phrase = {
  id: string;
  starterKey?: string;
  icon: string;
  meaning: string; // what it means, as the family confirmed it
  sentences: Partial<Record<Lang, string>>; // what Swar says, per listener language
  label: Partial<Record<Lang, string>>;
  templates: Template[];
  uses: number;
  createdAt: number;
};
export type Settings = {
  name: string;
  photo: string | null;
  familyPhone: string;
  userLang: Lang;
  listenerLang: Lang;
  voiceSpeed: number; // 0.7 .. 1.2
  textSize: 1 | 1.2 | 1.4;
  voice: "female" | "male";
  setupDone: boolean;
};
export const DEFAULT_SETTINGS: Settings = {
  name: "",
  photo: null,
  familyPhone: "",
  userLang: "hi",
  listenerLang: "hi",
  voiceSpeed: 0.9,
  textSize: 1.2,
  voice: "female",
  setupDone: false,
};
export type HistoryItem = { at: number; phraseId: string | null; sentence: string; context: string };

const DB = "swar";
const VERSION = 1;
let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbp)
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, VERSION);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains("phrases")) d.createObjectStore("phrases", { keyPath: "id" });
        if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv");
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  return dbp;
}
function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function store(name: "phrases" | "kv", mode: IDBTransactionMode = "readonly") {
  return (await db()).transaction(name, mode).objectStore(name);
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export async function getPhrases(): Promise<Phrase[]> {
  const all = (await req((await store("phrases")).getAll())) as Phrase[];
  return all.sort((a, b) => a.createdAt - b.createdAt);
}
export async function putPhrase(p: Phrase) {
  await req((await store("phrases", "readwrite")).put(p));
}
export async function deletePhrase(id: string) {
  await req((await store("phrases", "readwrite")).delete(id));
}

async function kvGet<T>(k: string): Promise<T | undefined> {
  return (await req((await store("kv")).get(k))) as T | undefined;
}
async function kvSet(k: string, v: unknown) {
  await req((await store("kv", "readwrite")).put(v, k));
}

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await kvGet<Settings>("settings")) ?? {}) };
}
// Saves run one after another, so quick typing never loses a change.
let saving: Promise<Settings> = Promise.resolve(DEFAULT_SETTINGS);
export function saveSettings(s: Partial<Settings>): Promise<Settings> {
  saving = saving.catch(() => DEFAULT_SETTINGS).then(async () => {
    const next = { ...(await getSettings()), ...s };
    await kvSet("settings", next);
    try { localStorage.setItem("swar-text", String(next.textSize)); } catch {}
    applyTextSize(next.textSize);
    return next;
  });
  return saving;
}
export function applyTextSize(size: number) {
  if (typeof document !== "undefined") document.documentElement.style.fontSize = `${18 * size}px`;
}

export async function getHistory(): Promise<HistoryItem[]> {
  return (await kvGet<HistoryItem[]>("history")) ?? [];
}
export async function addHistory(h: HistoryItem) {
  const cur = await getHistory();
  await kvSet("history", [h, ...cur].slice(0, 50));
}

export async function wipeAll() {
  const d = await db();
  d.close();
  dbp = null;
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase(DB);
    r.onsuccess = r.onerror = r.onblocked = () => res();
  });
}
