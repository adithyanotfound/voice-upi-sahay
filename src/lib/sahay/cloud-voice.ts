// Sarvam AI connection for the browser: status, natural voice playback from
// /api/tts (Bulbul), and a shared failure counter that speech-to-text also
// reports into. If the key is not set or Sarvam keeps failing, Sahay falls back
// to the browser's voice and recognition, in English only.

import type { Lang } from "./i18n";

export type CloudStatus = "checking" | "ready" | "no-key" | "unavailable";

const FETCH_TIMEOUT_MS = 10_000;

export class CloudVoice {
  status: CloudStatus = "checking";
  label: string | null = null;
  sttLabel: string | null = null;
  lastError: string | null = null;
  private cache = new Map<string, Promise<ArrayBuffer>>();
  private stopCurrent: (() => void) | null = null;
  private failures = 0;

  constructor(
    private getContext: () => AudioContext | null,
    private onChange: () => void,
  ) {}

  async check() {
    try {
      const res = await fetch("/api/sarvam", { cache: "no-store" });
      const data = (await res.json()) as { ready?: boolean; tts?: string | null; stt?: string | null };
      this.status = data.ready ? "ready" : "no-key";
      this.label = data.tts ? `Sarvam ${data.tts}` : null;
      this.sttLabel = data.stt ? `Sarvam ${data.stt}` : null;
    } catch {
      this.status = "unavailable";
    }
    this.onChange();
  }

  private key(text: string, lang: Lang, pace: number) {
    return `${lang}|${pace.toFixed(2)}|${text}`;
  }

  private fetchAudio(text: string, lang: Lang, pace: number): Promise<ArrayBuffer> {
    const k = this.key(text, lang, pace);
    const cached = this.cache.get(k);
    if (cached) return cached;
    const p = fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang, pace }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }).then(async (res) => {
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? `Voice service error ${res.status}`);
      }
      return res.arrayBuffer();
    });
    this.cache.set(k, p);
    p.catch(() => this.cache.delete(k));
    if (this.cache.size > 200) this.cache.delete(this.cache.keys().next().value!);
    return p;
  }

  /** Warm the cache for prompts that are about to be spoken. */
  prefetch(text: string, lang: Lang, pace: number) {
    if (this.status !== "ready") return;
    this.fetchAudio(text, lang, pace).catch(() => undefined);
  }

  /**
   * Speak with the natural voice. Resolves true when handled (played or
   * aborted), false when the caller should fall back to the browser voice.
   */
  async speak(text: string, lang: Lang, pace: number, signal: AbortSignal): Promise<{ ok: boolean; error?: string }> {
    const ctx = this.getContext();
    if (this.status !== "ready" || !ctx) return { ok: false, error: "Natural voice not ready" };
    try {
      const bytes = await raceAbort(this.fetchAudio(text, lang, pace), signal);
      if (signal.aborted) return { ok: true };
      if (ctx.state === "suspended") await ctx.resume();
      const buffer = await ctx.decodeAudioData(bytes.slice(0));
      if (signal.aborted) return { ok: true };
      await this.play(ctx, buffer, signal);
      this.reportSuccess();
      return { ok: true };
    } catch (e) {
      if (signal.aborted) return { ok: true };
      const message = e instanceof Error ? e.message : String(e);
      this.reportFailure(message);
      return { ok: false, error: message };
    }
  }

  reportSuccess() {
    this.failures = 0;
  }

  /** Two failures in a row, or a rejected key or empty credits: stop using Sarvam this session. */
  reportFailure(message: string) {
    this.failures++;
    this.lastError = message;
    if (this.failures >= 2 || /rejected|Key not set|credits/i.test(message)) {
      this.status = "unavailable";
    }
    this.onChange();
  }

  private play(ctx: AudioContext, buffer: AudioBuffer, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        signal.removeEventListener("abort", stop);
        if (this.stopCurrent === stop) this.stopCurrent = null;
        resolve();
      };
      const stop = () => {
        try {
          source.stop();
        } catch {
          // already stopped
        }
        finish();
      };
      source.onended = finish;
      signal.addEventListener("abort", stop);
      this.stopCurrent = stop;
      source.start();
    });
  }

  /** Stop whatever is playing (skip, cancel). */
  stop() {
    this.stopCurrent?.();
  }
}

function raceAbort<T>(p: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    p.then(
      (v) => {
        signal.removeEventListener("abort", onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", onAbort);
        reject(e);
      },
    );
  });
}
