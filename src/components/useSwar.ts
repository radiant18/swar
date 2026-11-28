"use client";
import { useCallback, useEffect, useState } from "react";
import { applyTextSize, getPhrases, getSettings, saveSettings, type Phrase, type Settings } from "@/lib/store";

export function useSwar() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const reload = useCallback(async () => {
    const [s, p] = await Promise.all([getSettings(), getPhrases()]);
    applyTextSize(s.textSize);
    setSettings(s);
    setPhrases(p);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const update = useCallback(async (patch: Partial<Settings>) => {
    setSettings((cur) => (cur ? { ...cur, ...patch } : cur)); // show the change instantly
    await saveSettings(patch);
  }, []);
  return { settings, phrases, reload, update };
}
