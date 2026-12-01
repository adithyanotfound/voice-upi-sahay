// Natural Indian voices through Sarvam AI's Bulbul text-to-speech.
// The API key stays on the server. Without SARVAM_API_KEY the app still runs
// and the browser's own voices are used instead ("key not set").

import { LANG_CODES, allowRequest, sarvamConfig, sarvamError } from "@/lib/server/sarvam";

const SARVAM_URL = "https://api.sarvam.ai/text-to-speech";
const MAX_CHARS = 600; // Sahay's prompts are short; this also limits abuse

// bulbul:v4-flash has personas made for each language. Calm, conversational styles.
const V4_SPEAKERS: Record<string, string> = {
  hi: "ritu_hi_customer_warm",
  en: "simran_en_customer",
  ta: "vijay_ta_narration",
  te: "kavitha_te_conversation",
  kn: "chaitra_kn_conversation",
  bn: "roopa_bn_conversational",
};
// bulbul:v3 speakers work across languages; used if a v4 persona is rejected.
const V3_SPEAKER = "priya";

// Small in-memory cache: the same prompts ("How much, and to whom?") repeat a lot.
const cache = new Map<string, Uint8Array>();
const CACHE_LIMIT = 300;
function remember(k: string, audio: Uint8Array) {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(k, audio);
}

async function synthesize(key: string, model: string, speaker: string, text: string, lang: string, pace: number) {
  return fetch(SARVAM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-subscription-key": key },
    body: JSON.stringify({
      text,
      language_code: lang,
      model,
      speaker,
      pace,
      enable_preprocessing: true,
    }),
    signal: AbortSignal.timeout(12_000),
  });
}

export async function POST(req: Request) {
  const { key, ttsModel: model } = sarvamConfig();
  if (!key) return Response.json({ error: "Key not set" }, { status: 503 });
  if (!allowRequest(req, "tts", 90)) return Response.json({ error: "Too many requests" }, { status: 429 });

  let body: { text?: unknown; lang?: unknown; pace?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const langKey = typeof body.lang === "string" ? body.lang : "";
  const lang = LANG_CODES[langKey];
  const pace = Math.min(1.5, Math.max(0.6, Number(body.pace) || 1));
  if (!text || text.length > MAX_CHARS || !lang) {
    return Response.json({ error: "Send text (up to 600 characters) and a supported language" }, { status: 400 });
  }

  const paceKey = pace.toFixed(2);
  const cacheKey = `${model}|${langKey}|${paceKey}|${text}`;
  const hit = cache.get(cacheKey);
  if (hit) {
    return new Response(hit.slice(), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Sahay-Voice": `${model} (cached)` },
    });
  }

  try {
    let used = `${model}/${model === "bulbul:v3" ? V3_SPEAKER : V4_SPEAKERS[langKey]}`;
    let res = await synthesize(key, model, model === "bulbul:v3" ? V3_SPEAKER : V4_SPEAKERS[langKey], text, lang, pace);
    if (res.status === 400 && model !== "bulbul:v3") {
      // A persona was renamed or removed: fall back to the cross-language v3 voice.
      used = `bulbul:v3/${V3_SPEAKER}`;
      res = await synthesize(key, "bulbul:v3", V3_SPEAKER, text, lang, pace);
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      const { status, error } = sarvamError(res.status);
      console.warn(`[tts] Sarvam ${res.status}: ${detail.slice(0, 300)}`);
      return Response.json({ error }, { status });
    }
    const data = (await res.json()) as { audios?: string[] };
    const b64 = data.audios?.[0];
    if (!b64) return Response.json({ error: "Voice service returned no audio" }, { status: 502 });
    const audio = new Uint8Array(Buffer.from(b64, "base64"));
    remember(cacheKey, audio);
    return new Response(audio.slice(), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Sahay-Voice": used },
    });
  } catch (e) {
    console.warn("[tts] request failed", e);
    return Response.json({ error: "Sarvam is unreachable" }, { status: 504 });
  }
}
