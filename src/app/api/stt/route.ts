// Speech to text with Sarvam AI (Saaras). The browser records one utterance,
// trims silence, and posts it here as 16 kHz WAV; we forward it with the key.

import { CONTACTS } from "@/lib/sahay/contacts";
import { LANG_CODES, allowRequest, sarvamConfig, sarvamError } from "@/lib/server/sarvam";

const SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text";
const MAX_BYTES = 1_200_000; // about 37 s of 16 kHz mono audio; Sarvam's REST limit is 30 s

// Bias recognition toward the saved contacts and the wake word.
const KEYTERMS = ["Sahay", ...CONTACTS.map((c) => c.names.en)];

async function send(key: string, model: string, audio: ArrayBuffer, language: string, withKeyterms: boolean) {
  const form = new FormData();
  form.append("file", new Blob([audio], { type: "audio/wav" }), "speech.wav");
  form.append("model", model);
  form.append("mode", "transcribe");
  form.append("language_code", language);
  if (withKeyterms) form.append("keyterms", JSON.stringify(KEYTERMS));
  return fetch(SARVAM_STT_URL, {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
}

export async function POST(req: Request) {
  const { key, sttModel } = sarvamConfig();
  if (!key) return Response.json({ error: "Key not set" }, { status: 503 });
  if (!allowRequest(req, "stt", 60)) return Response.json({ error: "Too many requests" }, { status: 429 });

  const langParam = new URL(req.url).searchParams.get("lang") ?? "unknown";
  const language = langParam === "unknown" ? "unknown" : LANG_CODES[langParam];
  if (!language) return Response.json({ error: "Unsupported language" }, { status: 400 });

  const audio = await req.arrayBuffer();
  if (audio.byteLength < 2_000 || audio.byteLength > MAX_BYTES) {
    return Response.json({ error: "Send one short WAV clip (under 30 seconds)" }, { status: 400 });
  }

  try {
    let res = await send(key, sttModel, audio, language, true);
    if (res.status === 400) res = await send(key, sttModel, audio, language, false); // keyterms not accepted
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.warn(`[stt] Sarvam ${res.status}: ${detail.slice(0, 300)}`);
      const { status, error } = sarvamError(res.status);
      return Response.json({ error }, { status });
    }
    const data = (await res.json()) as { transcript?: string; language_code?: string | null };
    return Response.json({
      transcript: data.transcript?.trim() ?? "",
      language: data.language_code ?? null,
      model: sttModel,
    });
  } catch (e) {
    console.warn("[stt] request failed", e);
    return Response.json({ error: "Sarvam is unreachable" }, { status: 504 });
  }
}
