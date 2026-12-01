// Thin wrappers over the browser's Web Speech API. Recognition and synthesis
// both run in the browser, so no API key is needed.

interface SRAlternative {
  transcript: string;
  confidence: number;
}
interface SRResult {
  isFinal: boolean;
  length: number;
  [index: number]: SRAlternative;
}
interface SREvent {
  results: { length: number; [index: number]: SRResult };
}
interface SRErrorEvent {
  error: string;
}
interface SR {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SR;

function recognitionCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type MicProblem = "unsupported" | "blocked" | "network";

export interface FinalChunk {
  text: string;
  confidence: number;
}

export interface MicHandlers {
  onResult: (finals: FinalChunk[], interim: string) => void;
  onProblem: (problem: MicProblem) => void;
  onEnd: () => void;
}

export class MicRecognizer {
  private rec: SR | null = null;
  private endWaiters: (() => void)[] = [];

  get supported(): boolean {
    return recognitionCtor() !== null;
  }

  start(lang: string, h: MicHandlers): boolean {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      h.onProblem("unsupported");
      return false;
    }
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const finals: FinalChunk[] = [];
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        const alt = r[0];
        if (!alt) continue;
        if (r.isFinal) finals.push({ text: alt.transcript.trim(), confidence: alt.confidence });
        else interim += `${alt.transcript} `;
      }
      h.onResult(finals, interim.trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
        h.onProblem("blocked");
      } else if (e.error === "network") {
        h.onProblem("network");
      }
      // "no-speech" and "aborted" are normal; onend follows
    };
    rec.onend = () => {
      if (this.rec === rec) this.rec = null;
      this.flushWaiters();
      h.onEnd();
    };
    try {
      rec.start();
      this.rec = rec;
      return true;
    } catch {
      return false;
    }
  }

  private flushWaiters() {
    const waiters = this.endWaiters;
    this.endWaiters = [];
    waiters.forEach((w) => w());
  }

  /** Stop without triggering the session's restart logic. */
  async stop(): Promise<void> {
    const rec = this.rec;
    if (!rec) return;
    this.rec = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = () => this.flushWaiters();
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 400);
      this.endWaiters.push(() => {
        clearTimeout(t);
        resolve();
      });
      try {
        rec.abort();
      } catch {
        resolve();
      }
    });
  }
}

// ---------------------------------------------------------------------------

export class Speaker {
  private voices: SpeechSynthesisVoice[] = [];
  private current: SpeechSynthesisUtterance | null = null; // keep a reference (Chrome GC bug)
  private cancelCurrent: (() => void) | null = null;

  get supported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  init(onChange?: () => void) {
    if (!this.supported) return;
    const load = () => {
      this.voices = window.speechSynthesis.getVoices();
      onChange?.();
    };
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
  }

  /** Chrome and Safari only allow speech after a user gesture. */
  unlock() {
    if (!this.supported) return;
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  }

  voiceFor(bcp47: string): SpeechSynthesisVoice | null {
    const norm = (s: string) => s.replace("_", "-").toLowerCase();
    const target = norm(bcp47);
    const prefix = target.split("-")[0];
    // Edge's "Online (Natural)" voices and Apple's enhanced voices sound best,
    // then Google's network voices, then anything else.
    const rank = (v: SpeechSynthesisVoice) =>
      /natural|neural|premium|enhanced/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : /microsoft/i.test(v.name) ? 2 : 3;
    const exact = this.voices.filter((v) => norm(v.lang) === target).sort((a, b) => rank(a) - rank(b));
    if (exact.length) return exact[0];
    const loose = this.voices
      .filter((v) => norm(v.lang) === prefix || norm(v.lang).startsWith(`${prefix}-`))
      .sort((a, b) => rank(a) - rank(b));
    return loose[0] ?? null;
  }

  /** Unknown (no voice list yet) counts as available: let the browser try. */
  hasVoice(bcp47: string): boolean {
    if (!this.supported) return false;
    if (!this.voices.length) return true;
    return this.voiceFor(bcp47) !== null;
  }

  speak(text: string, bcp47: string, rate: number, signal?: AbortSignal): Promise<void> {
    const estimate = 500 + (text.split(/\s+/).length * 430) / rate;
    if (!this.supported) {
      return new Promise((resolve) => {
        const t = setTimeout(resolve, estimate);
        signal?.addEventListener("abort", () => {
          clearTimeout(t);
          resolve();
        });
      });
    }
    const synth = window.speechSynthesis;
    this.cancel();
    return new Promise((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safety);
        signal?.removeEventListener("abort", onAbort);
        if (this.cancelCurrent === done) this.cancelCurrent = null;
        resolve();
      };
      const onAbort = () => {
        synth.cancel();
        done();
      };
      const safety = setTimeout(done, estimate * 2 + 4000);
      signal?.addEventListener("abort", onAbort);
      this.cancelCurrent = done;

      const u = new SpeechSynthesisUtterance(text);
      u.lang = bcp47;
      const voice = this.voiceFor(bcp47);
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = 1;
      u.onend = done;
      u.onerror = done;
      this.current = u;
      // Chrome sometimes drops an utterance queued right after cancel()
      setTimeout(() => {
        if (finished) return;
        if (synth.paused) synth.resume();
        synth.speak(u);
      }, 60);
    });
  }

  cancel() {
    if (!this.supported) return;
    window.speechSynthesis.cancel();
    this.cancelCurrent?.();
    this.current = null;
  }
}
