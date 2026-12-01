// Server-only helpers shared by /api/tts, /api/stt and /api/sarvam.
// The Sarvam key never reaches the browser.

export const LANG_CODES: Record<string, string> = {
  hi: "hi-IN",
  en: "en-IN",
  ta: "ta-IN",
  te: "te-IN",
  kn: "kn-IN",
  bn: "bn-IN",
};

export function sarvamConfig() {
  const key = process.env.SARVAM_API_KEY?.trim() || "";
  const ttsModel = process.env.SARVAM_TTS_MODEL?.trim() === "bulbul:v3" ? "bulbul:v3" : "bulbul:v4-flash";
  const sttModel = process.env.SARVAM_STT_MODEL?.trim() || "saaras:v4";
  return { key, ttsModel, sttModel };
}

/** Map Sarvam's HTTP errors to short messages the demo panel can show. */
export function sarvamError(status: number): { status: number; error: string } {
  if (status === 401 || status === 403) return { status: 401, error: "The Sarvam key was rejected" };
  if (status === 402) return { status: 402, error: "Sarvam credits are used up" };
  if (status === 429) return { status: 429, error: "Sarvam is rate limiting" };
  return { status: 502, error: "Sarvam service error" };
}

// Per-IP rate limit so a public deployment cannot drain the key.
const buckets = new Map<string, { count: number; reset: number }>();
export function allowRequest(req: Request, bucket: string, perMinute: number): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const id = `${bucket}|${ip}`;
  const now = Date.now();
  const entry = buckets.get(id);
  if (!entry || entry.reset < now) {
    if (buckets.size > 10_000) buckets.clear();
    buckets.set(id, { count: 1, reset: now + 60_000 });
    return true;
  }
  entry.count++;
  return entry.count <= perMinute;
}
