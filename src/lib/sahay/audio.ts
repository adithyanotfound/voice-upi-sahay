// Earcons (short tones) and vibration. Tones are generated with Web Audio so
// there are no sound files to load.

type Wave = OscillatorType;

export class Earcons {
  private ctx: AudioContext | null = null;

  /** Shared with the natural-voice player, so one gesture unlocks both. */
  get context(): AudioContext | null {
    return this.ctx;
  }

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private tone(from: number, to: number, start: number, dur: number, wave: Wave = "sine", gain = 0.22) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Rising tone: Sahay woke up. */
  wake() {
    this.tone(440, 990, 0, 0.26, "sine", 0.25);
  }
  /** Soft tick: your turn to speak. */
  listen() {
    this.tone(880, 880, 0, 0.07, "sine", 0.12);
  }
  /** Lower tick: got it, thinking. */
  heard() {
    this.tone(620, 520, 0, 0.08, "sine", 0.1);
  }
  /** Two-note rising tone: payment done. */
  success() {
    this.tone(660, 660, 0, 0.16, "sine", 0.25);
    this.tone(990, 990, 0.18, 0.28, "sine", 0.25);
  }
  /** Low tone: payment failed or locked. */
  failure() {
    this.tone(220, 150, 0, 0.6, "triangle", 0.3);
  }
  /** Falling pair: cancelled. */
  cancel() {
    this.tone(523, 392, 0, 0.18, "sine", 0.18);
  }
  /** Short click for the fingerprint sensor. */
  click() {
    this.tone(1400, 1200, 0, 0.04, "square", 0.05);
  }
}

export type Buzz = "once" | "twice" | "long";

export function vibrate(kind: Buzz) {
  const pattern = kind === "once" ? 90 : kind === "twice" ? [110, 90, 110] : 650;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // vibration is optional (desktop, iOS)
  }
}
