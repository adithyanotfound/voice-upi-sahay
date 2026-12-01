// The Sahay conversation engine. It owns the microphone, the voice, the tones
// and the whole voice flow (setup S1–S4 and payment steps 1–8). The UI only
// renders `EngineState` and forwards button presses.

import { Earcons, vibrate, type Buzz } from "./audio";
import { CONTACTS, MERCHANTS, type Payee } from "./contacts";
import { ENROL_PHRASES, MESSAGES, fill, langMeta, type Lang, type MsgKey } from "./i18n";
import {
  classifyYesNo,
  detectLanguage,
  isCancel,
  isChangeLanguage,
  isRepeat,
  isScan,
  isWakePhrase,
  parseRequest,
  pickFrom,
  tokenize,
  understand,
} from "./nlu";
import { amountPhrase, digitsToWords, formatINR } from "./numbers";
import { MicRecognizer, Speaker, type FinalChunk, type MicProblem } from "./speech";

export const LIMIT = 10000;
export const VOICE_PASS = 90;
export const SPEECH_DB = 65;
const END_SILENCE_MS = 3000;
const NO_SPEECH_MS = 8000;

export type FingerStatus = "waiting" | "scanning" | "ok" | "fail";

export type Screen =
  | { id: "splash" }
  | { id: "language"; setup: boolean }
  | { id: "bank" }
  | { id: "enrol-finger"; status: FingerStatus }
  | { id: "enrol-voice"; index: number; phrase: string }
  | { id: "home" }
  | { id: "talk"; purpose: "request" | "amount" | "payee" | "readback" | "receipt" | "other" }
  | { id: "choose"; options: Payee[] }
  | { id: "scan"; status: "scanning" | "found"; merchant?: Payee }
  | { id: "confirm"; amount: number; payee: Payee }
  | { id: "pay-finger"; amount: number; payee: Payee; status: FingerStatus }
  | { id: "processing"; amount: number; payee: Payee }
  | { id: "result"; payment: Payment }
  | { id: "locked" };

export type ScreenId = Screen["id"];

export interface Payment {
  id: string;
  amount: number;
  payee: Payee;
  ok: boolean;
  time: number;
  ref: string;
}

export interface LogEntry {
  id: number;
  t: number;
  kind: "sahay" | "user" | "check" | "event" | "warn";
  text: string;
  detail?: string;
}

export interface DemoSettings {
  voiceScore: number;
  confMode: "auto" | "manual";
  confidence: number;
  noiseDb: number;
  fingerprintPass: boolean;
  bankUp: boolean;
  wakeWord: boolean;
  rate: number;
}

export const DEFAULT_SETTINGS: DemoSettings = {
  voiceScore: 96,
  confMode: "auto",
  confidence: 0.92,
  noiseDb: 40,
  fingerprintPass: true,
  bankUp: true,
  wakeWord: true,
  rate: 0.92,
};

export interface ScenarioStatus {
  id: string;
  title: string;
  step: number;
  total: number;
  outcome?: "done" | "stopped";
}

export interface EngineState {
  ready: boolean;
  setupDone: boolean;
  lang: Lang;
  screen: Screen;
  caption: { text: string; id: number } | null;
  speaking: boolean;
  mic: "off" | "listening" | "thinking";
  heardText: string;
  interimText: string;
  silenceAt: number | null;
  wakeListening: boolean;
  micProblem: MicProblem | null;
  voiceNote: string | null;
  buzz: { kind: Buzz; n: number } | null;
  log: LogEntry[];
  history: Payment[];
  enrolDone: number;
  lastScore: { voice?: number; confidence?: number };
  settings: DemoSettings;
  scenario: ScenarioStatus | null;
}

interface Heard {
  text: string;
  confidence: number;
  source: "mic" | "typed" | "tap";
  payload?: string;
  tokens: string[];
}

interface ListenOpts {
  noSpeechMs?: number;
  endSilenceMs?: number;
  lang?: Lang;
  quiet?: boolean;
  matchEarly?: (text: string) => boolean;
}

interface ListenSession {
  quiet: boolean;
  inject: (text: string, confidence: number | undefined, source: "typed" | "tap", payload?: string) => void;
  finishNow: () => void;
  keepAlive: () => void;
}

interface Ctx {
  fails: number;
}

type Localized = { text: string; en: string };

class Aborted extends Error {}
class UserCancel extends Error {}
class ChangeLanguage extends Error {}
class EndSession extends Error {
  constructor(public why: "silence" | "fails") {
    super(why);
  }
}

const STORE_KEY = "sahay:v1";

function newRef(): string {
  let s = "";
  for (let i = 0; i < 12; i++) s += Math.floor(Math.random() * 10);
  return s;
}

function findPayee(id: string): Payee | undefined {
  return [...CONTACTS, ...MERCHANTS].find((p) => p.id === id);
}

export class SahayEngine {
  private state: EngineState;
  private listeners = new Set<() => void>();
  private mic = new MicRecognizer();
  private tts = new Speaker();
  private tones = new Earcons();
  private flow: AbortController | null = null;
  private wakeCtrl: AbortController | null = null;
  private active: ListenSession | null = null;
  private pendingTap: { text: string; payload?: string } | null = null;
  private touchWaiter: (() => void) | null = null;
  private locked = false;
  private useMic = true;
  private captionId = 0;
  private logId = 0;
  private buzzN = 0;
  private scanCount = 0;

  constructor() {
    this.state = {
      ready: false,
      setupDone: false,
      lang: "en",
      screen: { id: "splash" },
      caption: null,
      speaking: false,
      mic: "off",
      heardText: "",
      interimText: "",
      silenceAt: null,
      wakeListening: false,
      micProblem: null,
      voiceNote: null,
      buzz: null,
      log: [],
      history: [],
      enrolDone: 0,
      lastScore: {},
      settings: { ...DEFAULT_SETTINGS },
      scenario: null,
    };
  }

  // ---------------------------------------------------------------- store

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getState = () => this.state;

  private set(patch: Partial<EngineState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private setScreen(screen: Screen) {
    // A new kind of screen starts with a clean transcript; the same screen keeps it.
    if (screen.id !== this.state.screen.id && this.state.mic !== "listening") {
      this.set({ screen, heardText: "", interimText: "" });
    } else {
      this.set({ screen });
    }
  }

  get settings(): DemoSettings {
    return this.state.settings;
  }

  updateSettings(patch: Partial<DemoSettings>) {
    const before = this.state.settings;
    this.set({ settings: { ...before, ...patch } });
    if (patch.wakeWord !== undefined && patch.wakeWord !== before.wakeWord) {
      if (patch.wakeWord) this.startWake();
      else this.stopWake();
    }
  }

  log(kind: LogEntry["kind"], text: string, detail?: string) {
    const entry: LogEntry = { id: ++this.logId, t: Date.now(), kind, text, detail };
    this.set({ log: [...this.state.log.slice(-79), entry] });
  }

  /** Called once on mount (client only). */
  hydrate() {
    this.tts.init(() => this.refreshVoiceNote());
    if (!this.mic.supported) this.set({ micProblem: "unsupported" });
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          lang?: Lang;
          setupDone?: boolean;
          history?: (Omit<Payment, "payee"> & { payeeId: string })[];
        };
        const history = (saved.history ?? [])
          .map((h) => {
            const payee = findPayee(h.payeeId);
            return payee ? { ...h, payee } : null;
          })
          .filter(Boolean) as Payment[];
        this.set({
          lang: saved.lang ?? "en",
          setupDone: !!saved.setupDone,
          enrolDone: saved.setupDone ? 5 : 0,
          history,
        });
      }
    } catch {
      // ignore broken storage
    }
  }

  private persist() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          lang: this.state.lang,
          setupDone: this.state.setupDone,
          history: this.state.history.slice(0, 10).map(({ payee, ...rest }) => ({ ...rest, payeeId: payee.id })),
        }),
      );
    } catch {
      // storage may be unavailable (private mode)
    }
  }

  private refreshVoiceNote() {
    const meta = langMeta(this.state.lang);
    const note =
      this.tts.supported && !this.tts.hasVoice(meta.bcp47)
        ? `This device has no ${meta.english} voice installed, so Sahay speaks English aloud while the screen stays in ${meta.english}.`
        : !this.tts.supported
          ? "This browser cannot speak aloud. Captions on screen still work."
          : null;
    if (note !== this.state.voiceNote) this.set({ voiceNote: note });
  }

  private setLang(lang: Lang) {
    this.set({ lang });
    this.persist();
    this.refreshVoiceNote();
  }

  private buzz(kind: Buzz) {
    vibrate(kind);
    this.set({ buzz: { kind, n: ++this.buzzN } });
  }

  // ---------------------------------------------------------------- messages

  private msg(key: MsgKey, params?: (l: Lang) => Record<string, string>): Localized {
    const lang = this.state.lang;
    return {
      text: fill(MESSAGES[lang][key], params?.(lang)),
      en: fill(MESSAGES.en[key], params?.("en")),
    };
  }

  private amt = (n: number) => (l: Lang) => ({ amt: amountPhrase(n, l) });

  // ---------------------------------------------------------------- primitives

  private sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) return reject(new Aborted());
      const t = setTimeout(() => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(t);
        reject(new Aborted());
      };
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  private async say(loc: Localized, signal: AbortSignal, lang: Lang = this.state.lang) {
    if (signal.aborted) throw new Aborted();
    this.set({ caption: { text: loc.text, id: ++this.captionId }, speaking: true });
    this.log("sahay", loc.text);
    const bcp = langMeta(lang).bcp47;
    const hasVoice = this.tts.hasVoice(bcp);
    await this.tts.speak(hasVoice ? loc.text : loc.en, hasVoice ? bcp : "en-IN", this.settings.rate, signal);
    this.set({ speaking: false });
    if (signal.aborted) throw new Aborted();
  }

  private listen(signal: AbortSignal, opts: ListenOpts = {}): Promise<Heard | null> {
    if (signal.aborted) return Promise.reject(new Aborted());
    const quiet = !!opts.quiet;
    const noSpeechMs = opts.noSpeechMs ?? NO_SPEECH_MS;
    const endSilenceMs = opts.endSilenceMs ?? END_SILENCE_MS;
    const bcp = langMeta(opts.lang ?? this.state.lang).bcp47;

    if (!quiet) {
      this.tones.listen();
      this.set({ mic: "listening", heardText: "", interimText: "", silenceAt: null });
    }

    return new Promise<Heard | null>((resolve, reject) => {
      let base = ""; // text from earlier recogniser runs (Chrome ends sessions on its own)
      let finals: FinalChunk[] = [];
      let interim = "";
      let heardAny = false;
      let done = false;
      let restarts = 0;
      let micOn = false;
      let endTimer: ReturnType<typeof setTimeout> | undefined;
      let noSpeechTimer: ReturnType<typeof setTimeout> | undefined;
      let typeTimer: ReturnType<typeof setInterval> | undefined;
      const confidences: number[] = [];

      const finalText = () => [base, ...finals.map((f) => f.text)].filter(Boolean).join(" ").trim();
      const shownText = () => [finalText(), interim].filter(Boolean).join(" ").trim();

      const cleanup = () => {
        done = true;
        clearTimeout(endTimer);
        clearTimeout(noSpeechTimer);
        clearInterval(typeTimer);
        signal.removeEventListener("abort", onAbort);
        if (this.active === session) this.active = null;
        if (micOn) void this.mic.stop();
        micOn = false;
      };

      const finish = (result: Heard | null) => {
        if (done) return;
        cleanup();
        if (!quiet) {
          this.set({ mic: result ? "thinking" : "off", silenceAt: null, interimText: "" });
          if (result) this.tones.heard();
        }
        resolve(result);
      };

      const onAbort = () => {
        if (done) return;
        cleanup();
        if (!quiet) this.set({ mic: "off", silenceAt: null });
        reject(new Aborted());
      };
      signal.addEventListener("abort", onAbort);

      const armNoSpeech = () => {
        clearTimeout(noSpeechTimer);
        noSpeechTimer = setTimeout(() => {
          if (!heardAny) finish(null);
        }, noSpeechMs);
      };

      const finalize = (source: Heard["source"], forcedConfidence?: number, payload?: string) => {
        const text = shownText();
        if (!text) {
          heardAny = false;
          armNoSpeech();
          return;
        }
        const measured = confidences.filter((c) => c > 0);
        const browserConfidence = measured.length
          ? measured.reduce((a, b) => a + b, 0) / measured.length
          : 0.92; // Chrome reports 0 when it does not know
        finish({
          text,
          confidence: forcedConfidence ?? browserConfidence,
          source,
          payload,
          tokens: understand(text),
        });
      };

      const activity = () => {
        heardAny = true;
        clearTimeout(noSpeechTimer);
        clearTimeout(endTimer);
        if (!quiet) {
          this.set({ heardText: finalText(), interimText: interim, silenceAt: Date.now() });
        }
        if (opts.matchEarly?.(shownText())) {
          finalize("mic");
          return;
        }
        endTimer = setTimeout(() => finalize("mic"), endSilenceMs);
      };

      const startMic = () => {
        if (done || !this.useMic || !this.mic.supported) return;
        if (this.state.micProblem === "blocked" || this.state.micProblem === "network") return;
        micOn = this.mic.start(bcp, {
          onResult: (f, i) => {
            finals = f;
            interim = i;
            confidences.splice(0, confidences.length, ...f.map((x) => x.confidence));
            if (f.length || i) activity();
          },
          onProblem: (p) => {
            if (this.state.micProblem !== p) {
              this.set({ micProblem: p });
              this.log("warn", p === "blocked" ? "Microphone blocked. Use the type box in the demo panel." : "Speech service unreachable. Use the type box in the demo panel.");
            }
          },
          onEnd: () => {
            micOn = false;
            if (done) return;
            // keep what was heard so far and listen again
            base = shownText();
            finals = [];
            interim = "";
            if (restarts++ < 60) setTimeout(startMic, 150);
          },
        });
      };

      const session: ListenSession = {
        quiet,
        inject: (text, confidence, source, payload) => {
          if (done) return;
          if (micOn) {
            void this.mic.stop();
            micOn = false;
          }
          if (source === "tap") {
            base = text;
            finals = [];
            interim = "";
            finalize("tap", 1, payload);
            return;
          }
          // simulated speech: words appear one by one like a live transcript
          const words = text.split(/\s+/).filter(Boolean);
          let i = 0;
          heardAny = true;
          clearTimeout(noSpeechTimer);
          clearTimeout(endTimer);
          clearInterval(typeTimer);
          typeTimer = setInterval(() => {
            i++;
            interim = words.slice(0, i).join(" ");
            if (!quiet) this.set({ heardText: base, interimText: interim, silenceAt: null });
            if (i >= words.length) {
              clearInterval(typeTimer);
              base = [base, interim].filter(Boolean).join(" ");
              interim = "";
              if (!quiet) this.set({ heardText: base, interimText: "", silenceAt: Date.now() });
              endTimer = setTimeout(() => finalize("typed", confidence), quiet ? 50 : 1000);
            }
          }, quiet ? 10 : 140);
        },
        finishNow: () => {
          if (shownText()) {
            clearInterval(typeTimer);
            finalize("mic");
          }
        },
        keepAlive: () => {
          if (!heardAny) armNoSpeech();
        },
      };
      this.active = session;

      const tap = this.pendingTap;
      if (tap && !quiet) {
        this.pendingTap = null;
        session.inject(tap.text, 1, "tap", tap.payload);
        return;
      }
      startMic();
      armNoSpeech();
    });
  }

  /** Effective recognition confidence: browser value, or the demo override. */
  private confidenceOf(h: Heard): number {
    if (h.source === "tap") return 1;
    const c = this.settings.confMode === "manual" ? this.settings.confidence : h.confidence;
    this.set({ lastScore: { ...this.state.lastScore, confidence: c } });
    return c;
  }

  private bump(ctx: Ctx) {
    ctx.fails++;
    if (ctx.fails >= 3) throw new EndSession("fails");
  }

  private async fail(ctx: Ctx, signal: AbortSignal, key: MsgKey) {
    this.bump(ctx);
    await this.say(this.msg(key), signal);
  }

  /**
   * One user turn with the global rules applied: silence (8 s → "I'm still
   * here", twice → end), cancel words, "change language" and noise.
   */
  private async hear(ctx: Ctx, signal: AbortSignal, opts: ListenOpts = {}): Promise<Heard> {
    let silences = 0;
    for (;;) {
      const h = await this.listen(signal, opts);
      if (!h) {
        silences++;
        this.log("event", "No speech for 8 seconds");
        if (silences >= 2) throw new EndSession("silence");
        await this.say(this.msg("stillHere"), signal);
        continue;
      }
      this.log("user", h.text, h.source === "mic" ? undefined : h.source === "tap" ? "tapped" : "typed");
      if (h.source !== "tap") {
        const cleaned = h.tokens.join(" ");
        if (cleaned !== tokenize(h.text).join(" ")) this.log("check", `Stutter and fillers removed: “${cleaned}”`);
      }
      if (isCancel(h.tokens)) throw new UserCancel();
      if (isChangeLanguage(h.tokens)) throw new ChangeLanguage();
      if (h.source !== "tap" && this.settings.noiseDb > SPEECH_DB) {
        this.log("check", `Noise ${this.settings.noiseDb} dB is louder than speech (${SPEECH_DB} dB)`);
        await this.fail(ctx, signal, "noisy");
        continue;
      }
      return h;
    }
  }

  private async askYesNo(ctx: Ctx, signal: AbortSignal, prompt: Localized): Promise<"yes" | "no"> {
    for (;;) {
      await this.say(prompt, signal);
      const h = await this.hear(ctx, signal);
      if (h.payload === "yes" || h.payload === "no") return h.payload;
      const c = this.confidenceOf(h);
      if (c < 0.5) {
        this.log("check", `Confidence ${Math.round(c * 100)}% is below 50%`);
        this.bump(ctx);
        continue;
      }
      const yn = classifyYesNo(h.tokens);
      this.log("check", yn === "unsure" ? "Answer was not a clear yes or no" : `Answer: ${yn}`);
      if (yn !== "unsure") return yn;
      this.bump(ctx);
    }
  }

  // ---------------------------------------------------------------- flows

  private runFlow(body: (signal: AbortSignal) => Promise<void>) {
    this.abortFlow();
    this.stopWake();
    const ctrl = new AbortController();
    this.flow = ctrl;
    const signal = ctrl.signal;
    void (async () => {
      try {
        await body(signal);
      } catch (e) {
        if (!(e instanceof Aborted) && !signal.aborted) {
          await this.handleFlowError(e, signal).catch(() => undefined);
        }
      } finally {
        if (this.flow === ctrl) {
          this.flow = null;
          this.set({ mic: "off", speaking: false, silenceAt: null });
          if (this.state.screen.id === "home") this.startWake();
        }
      }
    })();
  }

  private async handleFlowError(e: unknown, signal: AbortSignal) {
    if (e instanceof ChangeLanguage && this.state.setupDone) {
      try {
        await this.languageFlow(signal);
      } catch (inner) {
        if (!(inner instanceof Aborted)) await this.handleFlowError(inner, signal);
      }
      return;
    }
    if (e instanceof UserCancel || e instanceof ChangeLanguage) {
      this.tones.cancel();
      this.log("event", "Cancelled by the user");
      await this.say(this.msg("cancelled"), signal);
    } else if (e instanceof EndSession) {
      this.log("event", e.why === "silence" ? "Session ended after silence" : "Session ended after three failed tries");
      await this.say(this.msg(e.why === "silence" ? "endSilence" : "tooManyFails"), signal);
    } else {
      console.error(e);
      this.log("warn", e instanceof Error ? e.message : String(e));
    }
    if (this.state.setupDone) this.goHome();
    else this.setScreen({ id: "splash" });
  }

  private abortFlow() {
    this.flow?.abort();
    this.flow = null;
    this.touchWaiter = null;
    this.tts.cancel();
  }

  private goHome() {
    this.setScreen({ id: "home" });
    this.set({ mic: "off", silenceAt: null, heardText: "", interimText: "" });
  }

  // --- setup S1–S4 ---------------------------------------------------------

  private async askLanguage(signal: AbortSignal, setup: boolean): Promise<Lang> {
    const prompt: Localized = setup
      ? { text: MESSAGES.en.welcome, en: MESSAGES.en.welcome }
      : this.msg("sayLanguage");
    const ctx: Ctx = { fails: 0 };
    const voiceLang: Lang = setup ? "en" : this.state.lang;
    await this.say(prompt, signal, voiceLang);
    for (;;) {
      const h = await this.hear(ctx, signal, { lang: voiceLang });
      if (h.payload) return h.payload as Lang;
      const lang = detectLanguage(h.tokens);
      if (lang) {
        this.log("check", `Language: ${langMeta(lang).english}`);
        return lang;
      }
      this.bump(ctx);
      await this.say(prompt, signal, voiceLang);
    }
  }

  private async setupFlow(signal: AbortSignal) {
    // S1 language
    this.setScreen({ id: "language", setup: true });
    const lang = await this.askLanguage(signal, true);
    this.setLang(lang);

    // S2 bank
    this.setScreen({ id: "bank" });
    await this.say(this.msg("bankLinked"), signal);
    await this.sleep(400, signal);

    // S3 fingerprint enrolment
    this.setScreen({ id: "enrol-finger", status: "waiting" });
    await this.say(this.msg("touchFinger"), signal);
    while (!(await this.waitForTouch(signal, 20000, false))) {
      await this.say(this.msg("touchFinger"), signal);
    }
    this.tones.click();
    this.setScreen({ id: "enrol-finger", status: "scanning" });
    await this.sleep(1300, signal);
    this.setScreen({ id: "enrol-finger", status: "ok" });
    this.buzz("once");
    await this.say(this.msg("fingerSaved"), signal);

    // S4 voice profile
    const phrases = ENROL_PHRASES[this.state.lang];
    this.set({ enrolDone: 0 });
    this.setScreen({ id: "enrol-voice", index: 0, phrase: phrases[0] });
    await this.say(this.msg("repeatAfterMe"), signal);
    const ctx: Ctx = { fails: 0 };
    for (let i = 0; i < phrases.length; i++) {
      this.setScreen({ id: "enrol-voice", index: i, phrase: phrases[i] });
      await this.say({ text: phrases[i], en: ENROL_PHRASES.en[i] }, signal);
      const h = await this.hear(ctx, signal);
      if (this.confidenceOf(h) < 0.5) {
        await this.fail(ctx, signal, "sayAgain");
        i--;
        continue;
      }
      this.set({ enrolDone: i + 1 });
    }
    this.set({ setupDone: true });
    this.persist();
    await this.say(this.msg("voiceSaved"), signal);
    this.log("event", "Voice profile saved from five phrases");

    this.goHome();
    await this.say(this.msg("readyHint"), signal);
  }

  private async languageFlow(signal: AbortSignal) {
    this.setScreen({ id: "language", setup: false });
    const lang = await this.askLanguage(signal, false);
    this.setLang(lang);
    await this.say(this.msg("languageChanged"), signal);
    this.goHome();
  }

  // --- payment 1–8 ---------------------------------------------------------

  private async paymentFlow(signal: AbortSignal, trigger: string) {
    // 1. wake
    this.tones.wake();
    this.buzz("once");
    this.log("event", `Woken by ${trigger}`);
    this.setScreen({ id: "talk", purpose: "request" });
    this.set({ heardText: "", interimText: "", caption: null });
    await this.sleep(350, signal);
    const ctx: Ctx = { fails: 0 };

    // 2–3. request and payee
    await this.say(this.msg("howMuch"), signal);
    let draft = await this.collectRequest(ctx, signal);

    // 4. voice check (an extra layer, never the only check)
    let voiceFails = 0;
    while (!this.voiceMatches()) {
      voiceFails++;
      if (voiceFails >= 2) {
        await this.lock(signal);
        return;
      }
      await this.say(this.msg("voiceFail"), signal);
      draft = await this.collectRequest(ctx, signal);
    }

    // 6. limit (checked before reading the confirmation, so the user never
    //    confirms a payment that cannot go through)
    draft.amount = await this.enforceLimit(ctx, signal, draft.amount);

    // 5. confirm
    let corrections = 0;
    for (;;) {
      this.setScreen({ id: "confirm", amount: draft.amount, payee: draft.payee });
      const answer = await this.askYesNo(
        ctx,
        signal,
        this.msg("confirm", (l) => ({ amt: amountPhrase(draft.amount, l), payee: draft.payee.names[l] })),
      );
      if (answer === "yes") break;
      corrections++;
      if (corrections > 2) {
        this.tones.cancel();
        await this.say(this.msg("tooManyCorrections"), signal);
        this.goHome();
        return;
      }
      await this.say(this.msg("sayAmountAgain"), signal);
      const fix = await this.collectAmount(ctx, signal);
      draft = { amount: await this.enforceLimit(ctx, signal, fix.amount), payee: fix.payee ?? draft.payee };
    }

    // 7. biometric
    const fingerprintOk = await this.biometric(signal, draft.amount, draft.payee);

    let ok = false;
    if (fingerprintOk) {
      this.setScreen({ id: "processing", amount: draft.amount, payee: draft.payee });
      await Promise.all([this.say(this.msg("processing"), signal), this.sleep(1600, signal)]);
      ok = this.settings.bankUp;
      this.log("check", ok ? "Demo bank approved the payment" : "Demo bank did not respond");
    }

    // 8. result
    const payment: Payment = {
      id: `${Date.now()}`,
      amount: draft.amount,
      payee: draft.payee,
      ok,
      time: Date.now(),
      ref: newRef(),
    };
    this.set({ history: [payment, ...this.state.history].slice(0, 10) });
    this.persist();
    this.setScreen({ id: "result", payment });
    const amtParams = (l: Lang) => ({ amt: amountPhrase(payment.amount, l), payee: payment.payee.names[l] });
    if (ok) {
      this.tones.success();
      this.buzz("twice");
      await this.say(this.msg("success", amtParams), signal);
    } else {
      this.tones.failure();
      this.buzz("long");
      await this.say(this.msg("failure"), signal);
    }
    await this.say(this.msg("sayRepeat"), signal);
    const h = await this.listen(signal);
    if (h) {
      this.log("user", h.text, h.source === "mic" ? undefined : h.source);
      if (isRepeat(h.tokens)) {
        const time = new Date(payment.time).toLocaleTimeString(langMeta(this.state.lang).bcp47, {
          hour: "numeric",
          minute: "2-digit",
        });
        await this.say(
          this.msg(payment.ok ? "receipt" : "receiptFailed", (l) => ({
            ...amtParams(l),
            time,
            ref: digitsToWords(payment.ref.slice(-4), l),
          })),
          signal,
        );
      }
    }
    this.goHome();
  }

  private voiceMatches(): boolean {
    const score = this.settings.voiceScore;
    this.set({ lastScore: { ...this.state.lastScore, voice: score } });
    const pass = score >= VOICE_PASS;
    this.log("check", `Voice match ${score}% ${pass ? "passes" : "fails"} (needs ${VOICE_PASS}%)`);
    return pass;
  }

  private async lock(signal: AbortSignal) {
    this.locked = true;
    this.setScreen({ id: "locked" });
    this.tones.failure();
    this.buzz("long");
    this.log("event", "Session locked after two voice mismatches");
    await this.say(this.msg("locked"), signal);
  }

  private async enforceLimit(ctx: Ctx, signal: AbortSignal, amount: number): Promise<number> {
    while (amount > LIMIT) {
      this.log("check", `${formatINR(amount)} is above the ${formatINR(LIMIT)} limit`);
      this.setScreen({ id: "talk", purpose: "amount" });
      await this.say(this.msg("overLimit"), signal);
      amount = (await this.collectAmount(ctx, signal)).amount;
    }
    return amount;
  }

  /** Steps 2–3: get an amount and exactly one payee, asking one question at a time. */
  private async collectRequest(ctx: Ctx, signal: AbortSignal): Promise<{ amount: number; payee: Payee }> {
    let amount: number | null = null;
    let payee: Payee | null = null;
    let purpose: "request" | "amount" | "payee" = "request";
    for (;;) {
      this.setScreen({ id: "talk", purpose });
      const h = await this.hear(ctx, signal);
      const conf = this.confidenceOf(h);
      this.log("check", `Recognition confidence ${Math.round(conf * 100)}%`);
      if (conf < 0.5) {
        await this.fail(ctx, signal, "sayAgain");
        continue;
      }
      const p = parseRequest(h.text);
      const newAmount = p.amount.status === "ok" ? p.amount.value : null;
      const newPayee = p.payee.kind === "one" ? p.payee.payee : null;
      const several = p.payee.kind === "many" ? p.payee.payees : null;
      this.log(
        "check",
        [
          newAmount !== null ? `Amount ${formatINR(newAmount)}` : p.amount.status === "unclear" ? "Amount unclear" : "No amount",
          newPayee ? `payee ${newPayee.names.en}` : several ? `${several.length} payees match` : p.scan ? "scan requested" : "no payee",
        ].join(", "),
      );

      // Two different amounts in one sentence: never guess which one was meant.
      if (p.amount.status === "unclear" && p.amount.reason === "multiple") {
        await this.fail(ctx, signal, "sayAgain");
        continue;
      }

      if (newAmount === null && !newPayee && !several && !p.scan) {
        const unknownName = p.payee.kind === "none" && p.payee.leftover.some((w) => w.length > 2);
        await this.fail(ctx, signal, unknownName && purpose !== "amount" ? "payeeNotFound" : p.amount.status === "unclear" ? "sayAmountAgain" : "sayAgain");
        continue;
      }

      // 0.5–0.85: read back what was heard before using it
      if (conf < 0.85 && (newAmount !== null || newPayee)) {
        const key: MsgKey = newAmount !== null && newPayee ? "heardBoth" : newAmount !== null ? "heardAmount" : "heardPayee";
        this.setScreen({ id: "talk", purpose: "readback" });
        const answer = await this.askYesNo(
          ctx,
          signal,
          this.msg(key, (l) => ({
            amt: newAmount !== null ? amountPhrase(newAmount, l) : "",
            payee: newPayee ? newPayee.names[l] : "",
          })),
        );
        if (answer === "no") {
          await this.fail(ctx, signal, "sayAgain");
          continue;
        }
      }

      if (newAmount !== null) amount = newAmount;
      if (newPayee) payee = newPayee;
      if (!payee && p.scan) payee = await this.scan(signal);
      if (!payee && several) payee = await this.choosePayee(ctx, signal, several);

      if (!payee) {
        purpose = "payee";
        const unknownName = p.payee.kind === "none" && p.payee.leftover.some((w) => w.length > 2);
        await this.say(this.msg(unknownName ? "payeeNotFound" : "askPayee"), signal);
        continue;
      }
      if (amount === null) {
        purpose = "amount";
        await this.say(this.msg("askAmount"), signal);
        continue;
      }
      return { amount, payee };
    }
  }

  /** After "no" at confirmation or a refused limit: hear only a new amount. */
  private async collectAmount(ctx: Ctx, signal: AbortSignal): Promise<{ amount: number; payee: Payee | null }> {
    for (;;) {
      this.setScreen({ id: "talk", purpose: "amount" });
      const h = await this.hear(ctx, signal);
      const conf = this.confidenceOf(h);
      if (conf < 0.5) {
        await this.fail(ctx, signal, "sayAgain");
        continue;
      }
      const p = parseRequest(h.text);
      if (p.amount.status !== "ok") {
        this.log("check", "No clear amount");
        await this.fail(ctx, signal, "sayAmountAgain");
        continue;
      }
      const value = p.amount.value;
      this.log("check", `Amount ${formatINR(value)}`);
      if (conf < 0.85) {
        this.setScreen({ id: "talk", purpose: "readback" });
        const answer = await this.askYesNo(ctx, signal, this.msg("heardAmount", this.amt(value)));
        if (answer === "no") {
          await this.fail(ctx, signal, "sayAmountAgain");
          continue;
        }
      }
      return { amount: value, payee: p.payee.kind === "one" ? p.payee.payee : null };
    }
  }

  private async choosePayee(ctx: Ctx, signal: AbortSignal, options: Payee[]): Promise<Payee> {
    this.setScreen({ id: "choose", options });
    const prompt = this.msg("whichOne", (l) => ({ a: options[0].names[l], b: options[1].names[l] }));
    await this.say(prompt, signal);
    for (;;) {
      const h = await this.hear(ctx, signal);
      if (h.payload) {
        const picked = options.find((o) => o.id === h.payload);
        if (picked) return picked;
      }
      if (this.confidenceOf(h) >= 0.5) {
        if (isScan(h.tokens)) return this.scan(signal);
        const pick = pickFrom(h.tokens, options);
        if (pick) {
          this.log("check", `Chose ${pick.names.en}`);
          return pick;
        }
      }
      this.bump(ctx);
      this.setScreen({ id: "choose", options });
      await this.say(prompt, signal);
    }
  }

  private async scan(signal: AbortSignal): Promise<Payee> {
    const merchant = MERCHANTS[this.scanCount++ % MERCHANTS.length];
    this.setScreen({ id: "scan", status: "scanning" });
    this.log("event", "Mock QR scan started");
    await Promise.all([this.say(this.msg("scanning"), signal), this.sleep(3000, signal)]);
    this.tones.heard();
    this.buzz("once");
    this.setScreen({ id: "scan", status: "found", merchant });
    await this.say(this.msg("scanned", (l) => ({ name: merchant.names[l] })), signal);
    return merchant;
  }

  private async biometric(signal: AbortSignal, amount: number, payee: Payee): Promise<boolean> {
    let fails = 0;
    let reminders = 0;
    this.setScreen({ id: "pay-finger", amount, payee, status: "waiting" });
    await this.say(this.msg("touchFinger"), signal);
    for (;;) {
      const touched = await this.waitForTouch(signal, 15000, true);
      if (!touched) {
        reminders++;
        if (reminders >= 2) throw new UserCancel();
        await this.say(this.msg("touchFinger"), signal);
        continue;
      }
      this.tones.click();
      this.setScreen({ id: "pay-finger", amount, payee, status: "scanning" });
      await this.sleep(1100, signal);
      const pass = this.settings.fingerprintPass;
      this.log("check", pass ? "Fingerprint matched" : "Fingerprint did not match");
      if (pass) {
        this.setScreen({ id: "pay-finger", amount, payee, status: "ok" });
        await this.sleep(500, signal);
        return true;
      }
      fails++;
      this.setScreen({ id: "pay-finger", amount, payee, status: "fail" });
      this.buzz("once");
      if (fails >= 2) return false;
      await this.say(this.msg("fingerRetry"), signal);
      this.setScreen({ id: "pay-finger", amount, payee, status: "waiting" });
    }
  }

  /** Wait for the on-screen sensor. Meanwhile "cancel" still works by voice. */
  private waitForTouch(signal: AbortSignal, timeoutMs: number, voiceCancel: boolean): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const child = new AbortController();
      let settled = false;
      const cleanup = () => {
        settled = true;
        clearTimeout(timer);
        this.touchWaiter = null;
        signal.removeEventListener("abort", onAbort);
        child.abort();
      };
      const onAbort = () => {
        if (settled) return;
        cleanup();
        reject(new Aborted());
      };
      signal.addEventListener("abort", onAbort);
      const timer = setTimeout(() => {
        if (settled) return;
        cleanup();
        resolve(false);
      }, timeoutMs);
      this.touchWaiter = () => {
        if (settled) return;
        cleanup();
        resolve(true);
      };
      if (!voiceCancel) return;
      void (async () => {
        while (!child.signal.aborted) {
          try {
            const h = await this.listen(child.signal, { quiet: true, noSpeechMs: 60000, endSilenceMs: 800 });
            if (h && isCancel(h.tokens) && !settled) {
              this.log("user", h.text);
              cleanup();
              reject(new UserCancel());
              return;
            }
          } catch {
            return;
          }
        }
      })();
    });
  }

  // --- wake word -----------------------------------------------------------

  private startWake() {
    const st = this.state;
    if (!st.ready || !st.setupDone || this.flow || this.locked) return;
    if (!this.settings.wakeWord || st.screen.id !== "home") return;
    if (!this.useMic || !this.mic.supported || st.micProblem) return;
    this.stopWake();
    const ctrl = new AbortController();
    this.wakeCtrl = ctrl;
    this.set({ wakeListening: true });
    void (async () => {
      while (!ctrl.signal.aborted) {
        try {
          const h = await this.listen(ctrl.signal, {
            quiet: true,
            noSpeechMs: 10 * 60 * 1000,
            endSilenceMs: 900,
            matchEarly: isWakePhrase,
          });
          if (h && isWakePhrase(h.text)) {
            this.log("user", h.text, "wake word");
            this.wake("the wake word");
            return;
          }
        } catch {
          break;
        }
      }
    })();
  }

  private stopWake() {
    this.wakeCtrl?.abort();
    this.wakeCtrl = null;
    if (this.state.wakeListening) this.set({ wakeListening: false });
  }

  private wake(trigger: string) {
    this.locked = false;
    if (this.state.micProblem === "network") this.set({ micProblem: null }); // try the service again
    this.runFlow((s) => this.paymentFlow(s, trigger));
  }

  // ---------------------------------------------------------------- UI actions

  /** Ask for the microphone early, so the permission prompt does not eat the 8-second timer. */
  private async primeMic() {
    if (!this.useMic || !this.mic.supported || this.state.micProblem) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      this.set({ micProblem: "blocked" });
      this.log("warn", "Microphone permission was not given. Use the type box in the demo panel.");
    }
  }

  /** First tap: unlock audio (browsers require a gesture), then setup or home. */
  boot() {
    this.tones.unlock();
    this.tts.unlock();
    void this.primeMic();
    this.set({ ready: true });
    if (!this.state.setupDone) {
      this.runFlow((s) => this.setupFlow(s));
    } else {
      this.goHome();
      this.runFlow(async (s) => {
        await this.say(this.msg("readyHint"), s);
      });
    }
  }

  /** The large button (also Volume Up and the power key). */
  pressMain(trigger = "the button") {
    const st = this.state;
    if (!st.ready || st.screen.id === "splash") {
      this.boot();
      return;
    }
    if (!this.flow || st.screen.id === "home" || st.screen.id === "locked") {
      this.wake(trigger);
      return;
    }
    if (this.active && !this.active.quiet) {
      this.active.finishNow(); // "I'm done speaking"
      return;
    }
    if (st.speaking) this.tts.cancel(); // skip the current sentence
  }

  touchFingerprint() {
    this.touchWaiter?.();
  }

  /** On-screen answers (Yes/No, a contact, a language) for low-vision users who can tap. */
  tapAnswer(text: string, payload?: string) {
    if (this.active && !this.active.quiet) {
      this.active.inject(text, 1, "tap", payload);
      return;
    }
    this.pendingTap = { text, payload };
    if (this.state.speaking) this.tts.cancel();
  }

  cancel() {
    if (!this.flow) return;
    if (this.state.screen.id === "locked") return;
    this.abortFlow();
    this.runFlow(async (s) => {
      this.tones.cancel();
      this.log("event", "Cancelled by the user");
      await this.say(this.msg("cancelled"), s);
      this.goHome();
    });
  }

  changeLanguage() {
    if (!this.state.ready || !this.state.setupDone) return;
    this.runFlow((s) => this.languageFlow(s));
  }

  /** Demo panel: simulate what the user says (also used by the test scenarios). */
  injectSpeech(text: string, confidence?: number) {
    const value = text.trim();
    if (!value) return;
    const conf = confidence ?? (this.settings.confMode === "manual" ? this.settings.confidence : 0.93);
    if (this.active && !this.active.quiet) {
      this.active.inject(value, conf, "typed");
      return;
    }
    if (!this.flow && this.state.ready && this.state.setupDone && isWakePhrase(value)) {
      this.log("user", value, "wake word, typed");
      this.wake("the wake word");
      return;
    }
    if (this.active) {
      this.active.inject(value, conf, "typed");
      return;
    }
    this.log("warn", `Nothing is listening right now, so “${value}” was ignored.`);
  }

  /** Typing in the demo box counts as "about to speak", so the 8 s timer waits. */
  typingActivity() {
    this.active?.keepAlive();
  }

  resetAll() {
    this.abortFlow();
    this.stopWake();
    this.locked = false;
    try {
      localStorage.removeItem(STORE_KEY);
    } catch {
      // ignore
    }
    this.set({
      setupDone: false,
      lang: "en",
      screen: { id: "splash" },
      caption: null,
      history: [],
      enrolDone: 0,
      mic: "off",
      heardText: "",
      interimText: "",
      speaking: false,
    });
    this.log("event", "Demo reset. Setup will run again.");
  }

  // ---------------------------------------------------------------- scenarios

  /** Put the app into a known state before a scripted test. Must run inside a click. */
  prepareScenario(lang: Lang) {
    this.tones.unlock();
    this.tts.unlock();
    this.abortFlow();
    this.stopWake();
    this.locked = false;
    this.useMic = false;
    this.pendingTap = null;
    this.set({ ready: true, setupDone: true, enrolDone: 5, caption: null });
    this.setLang(lang);
    this.goHome();
  }

  endScenario() {
    this.useMic = true;
    if (!this.flow && this.state.screen.id === "home") this.startWake();
  }

  setScenario(status: ScenarioStatus | null) {
    this.set({ scenario: status });
  }

  isFlowRunning() {
    return this.flow !== null;
  }

  stopEverything() {
    this.abortFlow();
    this.goHome();
  }
}
