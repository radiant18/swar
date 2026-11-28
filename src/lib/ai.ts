import Anthropic from "@anthropic-ai/sdk";
import { LANGS, type Lang } from "./phrases";

const MODEL = "claude-sonnet-5-5";
let client: Anthropic | null = null;
const ai = () => (client ??= new Anthropic());
export const hasAI = () => Boolean(process.env.ANTHROPIC_API_KEY);

export type Candidate = { id: string; meaning: string; audioScore: number };
export type UnderstandIn = {
  candidates: Candidate[];
  transcript: string | null;
  transcriptLang: string | null;
  context: string;
  timeOfDay: string;
  recent: string[];
  listenerLang: Lang;
};
export type UnderstandOut = {
  phraseId: string | null;
  meaning: string;
  sentence: string; // in the listener's language
  confidence: number;
  options: { phraseId: string | null; meaning: string; sentence: string }[];
  reason: string;
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["phraseId", "meaning", "sentence", "confidence", "options", "reason"],
  properties: {
    phraseId: { type: ["string", "null"], description: "id of the chosen phrase-bank entry, or null if none fits" },
    meaning: { type: "string", description: "Short English meaning of what the user wants" },
    sentence: { type: "string", description: "Polite first-person sentence to say aloud, in the listener's language and script" },
    confidence: { type: "number", description: "0 to 1: how sure you are this is what they meant" },
    options: {
      type: "array",
      description: "Top 3 alternatives (best first, may include the chosen one)",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["phraseId", "meaning", "sentence"],
        properties: { phraseId: { type: ["string", "null"] }, meaning: { type: "string" }, sentence: { type: "string" } },
      },
    },
    reason: { type: "string", description: "One short line: why" },
  },
} as const;

const SYSTEM = `You help Swar, an app that speaks for people in India whose speech is hard to understand (stroke, oral cancer surgery, cerebral palsy, Parkinson's, stammering).
You get: candidate phrases from the user's own phrase bank, each with an audioScore (0-1) from comparing the sound with the user's own recordings; a speech-recognition transcript that is often wrong or garbled for these users; and context (place, time, what they said recently).
Work out what the person most likely means.
Rules:
- Trust audioScore most: it is matched against this person's own voice. The transcript is weak evidence; use it when it clearly supports a candidate or clearly says something else.
- Use context to break ties (e.g. at a pharmacy "medicine" or "price" are likelier; at night "rest" is likelier).
- Never invent things the evidence does not support. If evidence is weak or conflicting, give a LOW confidence (below 0.4). A wrong sentence spoken aloud is worse than asking again.
- The sentence is said in first person on the user's behalf, short, polite and natural, in the listener's language and its native script.
- confidence >= 0.75 only when audio and context agree clearly.`;

export async function understand(input: UnderstandIn): Promise<UnderstandOut> {
  const lang = LANGS[input.listenerLang]?.name ?? "English";
  const user = `Listener language: ${lang}
Place: ${input.context}. Time: ${input.timeOfDay}.
Recently said: ${input.recent.length ? input.recent.join(" | ") : "nothing"}
Speech-recognition transcript: ${input.transcript ? `"${input.transcript}" (detected ${input.transcriptLang ?? "unknown"})` : "none"}
Phrase-bank candidates (best audio match first):
${input.candidates.map((c) => `- id=${c.id} | "${c.meaning}" | audioScore=${c.audioScore.toFixed(2)}`).join("\n")}`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: any = {
    model: MODEL,
    max_tokens: 1200,
    system: SYSTEM,
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: user }],
  };
  const res = await ai().messages.create(params);
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const out = JSON.parse(text) as UnderstandOut;
  out.confidence = Math.max(0, Math.min(1, Number(out.confidence) || 0));
  out.options = (out.options ?? []).slice(0, 3);
  return out;
}

export async function translate(text: string, to: Lang): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: any = {
    model: MODEL,
    max_tokens: 400,
    system: "Rewrite the user's message as a short, polite first-person sentence spoken by them, in the requested language and its native script. Output only the sentence.",
    output_config: { effort: "low" },
    messages: [{ role: "user", content: `Language: ${LANGS[to].name}\nMessage: ${text}` }],
  };
  const res = await ai().messages.create(params);
  return res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
}
