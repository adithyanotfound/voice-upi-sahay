// Recording one utterance for Sarvam speech-to-text.
// Sahay's rules are applied here, before anything is uploaded:
//   - speech ends only after 3 seconds of silence (stutters and pauses are kept)
//   - no speech for 8 seconds means silence
// Leading and trailing silence is trimmed, then the clip is sent as 16 kHz WAV.

import type { Lang } from "./i18n";

const FRAME = 4096;
const MAX_UTTERANCE_MS = 25_000; // Sarvam's REST limit is 30 s
const PRE_ROLL_FRAMES = 6; // about half a second before the first word
const POST_ROLL_FRAMES = 5;

export interface RecordOptions {
  noSpeechMs: number;
  endSilenceMs: number;
  /** Called when the voice starts (silenceSince = null) or pauses (silenceSince = Date.now()). */
  onVoice?: (silenceSince: number | null) => void;
}

export interface Recording {
  /** PCM samples of the utterance, or null when nobody spoke. */
  result: Promise<Float32Array | null>;
  finishNow: () => void;
  extend: () => void;
  cancel: () => void;
}

export class SarvamMic {
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sink: GainNode | null = null;
  private onFrame: ((frame: Float32Array) => void) | null = null;
  private rate = 48000;

  get sampleRate() {
    return this.rate;
  }

  async open(ctx: AudioContext) {
    if (this.stream?.active && this.processor) return;
    this.close();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    if (ctx.state === "suspended") await ctx.resume();
    this.rate = ctx.sampleRate;
    this.source = ctx.createMediaStreamSource(this.stream);
    // ScriptProcessor is old but works everywhere without a separate worklet file.
    this.processor = ctx.createScriptProcessor(FRAME, 1, 1);
    this.sink = ctx.createGain();
    this.sink.gain.value = 0; // keep the graph running without playing the mic back
    this.processor.onaudioprocess = (e) => {
      this.onFrame?.(new Float32Array(e.inputBuffer.getChannelData(0)));
    };
    this.source.connect(this.processor);
    this.processor.connect(this.sink);
    this.sink.connect(ctx.destination);
  }

  /** Release the microphone (the browser's recording indicator turns off). */
  close() {
    this.onFrame = null;
    try {
      this.source?.disconnect();
      this.processor?.disconnect();
      this.sink?.disconnect();
    } catch {
      // already disconnected
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = this.source = this.processor = this.sink = null;
  }

  get isOpen() {
    return !!this.stream?.active;
  }

  record(opts: RecordOptions): Recording {
    const frames: Float32Array[] = [];
    let floor = 0.008;
    let loud = 0;
    let started = false;
    let speaking = false;
    let firstSpeechFrame = -1;
    let lastSpeechFrame = -1;
    let lastSpeechAt = 0;
    let waitFrom = performance.now();
    const begin = performance.now();
    let settle: (v: Float32Array | null) => void = () => undefined;
    const result = new Promise<Float32Array | null>((r) => (settle = r));

    const finish = (keep: boolean) => {
      this.onFrame = null;
      if (!keep || !started) return settle(null);
      const from = Math.max(0, firstSpeechFrame - PRE_ROLL_FRAMES);
      const to = Math.min(frames.length, lastSpeechFrame + 1 + POST_ROLL_FRAMES);
      const clip = frames.slice(from, to);
      const out = new Float32Array(clip.reduce((n, f) => n + f.length, 0));
      let offset = 0;
      for (const f of clip) {
        out.set(f, offset);
        offset += f.length;
      }
      settle(out);
    };

    this.onFrame = (frame) => {
      frames.push(frame);
      let sum = 0;
      for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
      const rms = Math.sqrt(sum / frame.length);
      const threshold = Math.max(0.012, floor * 3);
      const isVoice = rms > threshold;
      // The noise floor follows the room: drops fast, rises slowly, ignores speech.
      if (!isVoice) floor = rms < floor ? floor * 0.6 + rms * 0.4 : floor * 0.97 + rms * 0.03;
      floor = Math.min(0.04, Math.max(0.0015, floor));

      const now = performance.now();
      if (isVoice) {
        loud++;
        if (loud >= 2) {
          if (!started) {
            started = true;
            firstSpeechFrame = frames.length - 2;
          }
          lastSpeechFrame = frames.length - 1;
          lastSpeechAt = now;
          if (!speaking) {
            speaking = true;
            opts.onVoice?.(null);
          }
        }
      } else {
        loud = 0;
        if (speaking && now - lastSpeechAt > 300) {
          speaking = false;
          opts.onVoice?.(Date.now() - 300);
        }
      }

      if (started && now - lastSpeechAt >= opts.endSilenceMs) finish(true);
      else if (!started && now - waitFrom >= opts.noSpeechMs) finish(false);
      else if (now - begin >= MAX_UTTERANCE_MS) finish(true);
    };

    return {
      result,
      finishNow: () => {
        if (started) finish(true);
      },
      extend: () => {
        if (!started) waitFrom = performance.now();
      },
      cancel: () => {
        if (this.onFrame) {
          this.onFrame = null;
          settle(null);
        }
      },
    };
  }
}

/** Downsample to 16 kHz mono and wrap as a 16-bit PCM WAV file. */
export function encodeWav16k(samples: Float32Array, inputRate: number): Blob {
  const outRate = 16000;
  const ratio = inputRate / outRate;
  const length = Math.floor(samples.length / ratio);
  const pcm = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let acc = 0;
    for (let j = start; j < end; j++) acc += samples[j];
    const v = Math.max(-1, Math.min(1, acc / (end - start)));
    pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  const buffer = new ArrayBuffer(44 + pcm.byteLength);
  const view = new DataView(buffer);
  const write = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, outRate, true);
  view.setUint32(28, outRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  new Int16Array(buffer, 44).set(pcm);
  return new Blob([buffer], { type: "audio/wav" });
}

export interface Transcript {
  text: string;
  language: string | null;
  model: string;
}

/** Send a clip to /api/stt. `lang` "unknown" lets Sarvam detect the language. */
export async function transcribe(wav: Blob, lang: Lang | "unknown", signal: AbortSignal): Promise<Transcript> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  const onAbort = () => ctrl.abort();
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    const res = await fetch(`/api/stt?lang=${lang}`, {
      method: "POST",
      headers: { "Content-Type": "audio/wav" },
      body: wav,
      signal: ctrl.signal,
    });
    const data = (await res.json().catch(() => ({}))) as {
      transcript?: string;
      language?: string | null;
      model?: string;
      error?: string;
    };
    if (!res.ok) throw new Error(data.error ?? `Speech service error ${res.status}`);
    return { text: data.transcript ?? "", language: data.language ?? null, model: data.model ?? "saaras" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
