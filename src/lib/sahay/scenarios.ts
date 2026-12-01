// Scripted demo runs. Each one drives the same engine the microphone does,
// by typing what a user would say at the moment Sahay starts listening.

import type { DemoSettings, EngineState, SahayEngine, ScreenId } from "./engine";
import { DEFAULT_SETTINGS } from "./engine";
import type { Lang } from "./i18n";

type Step =
  | { do: "press" }
  | { do: "wake"; text: string }
  | { do: "say"; text: string; confidence?: number }
  | { do: "touch" }
  | { do: "settings"; patch: Partial<DemoSettings> }
  | { do: "expect"; screen: ScreenId };

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  group: "acceptance" | "more";
  lang: Lang;
  settings?: Partial<DemoSettings>;
  steps: Step[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "hindi-stutter",
    group: "acceptance",
    title: "Hindi payment with a stuttered amount",
    summary: "“द द दो सौ… उम्म… प प पचास” is cleaned to ₹250 for Ramesh Tea Stall.",
    lang: "hi",
    steps: [
      { do: "press" },
      { do: "say", text: "द द दो सौ… उम्म… प प पचास रुपये रमेश टी स्टॉल को भेजो" },
      { do: "say", text: "हाँ" },
      { do: "touch" },
      { do: "say", text: "दोबारा" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "tamil-english-numbers",
    group: "acceptance",
    title: "Tamil payment with English numbers",
    summary: "Tamil speech with “two hundred fifty” in English. Sahay replies in Tamil.",
    lang: "ta",
    steps: [
      { do: "press" },
      { do: "say", text: "ரமேஷ் டீ ஸ்டாலுக்கு two hundred fifty ரூபாய் அனுப்புங்க" },
      { do: "say", text: "ஆமாம்" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "wrong-speaker",
    group: "acceptance",
    title: "Wrong speaker rejected",
    summary: "Voice match set to 62%. One retry, then the session locks.",
    lang: "en",
    settings: { voiceScore: 62 },
    steps: [
      { do: "press" },
      { do: "say", text: "Pay two hundred rupees to Meena Didi" },
      { do: "say", text: "Pay two hundred rupees to Meena Didi" },
      { do: "expect", screen: "locked" },
    ],
  },
  {
    id: "over-limit",
    group: "acceptance",
    title: "Amount above ₹10,000 refused",
    summary: "₹15,000 is refused. ₹2,500 goes through, with the digits read one by one.",
    lang: "en",
    steps: [
      { do: "press" },
      { do: "say", text: "Send fifteen thousand rupees to Sharma Medicals" },
      { do: "say", text: "two thousand five hundred" },
      { do: "say", text: "yes" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "misheard-amount",
    group: "acceptance",
    title: "Misheard amount corrected",
    summary: "Sahay heard ₹300. The user says no, then thirty, and confirms.",
    lang: "en",
    steps: [
      { do: "press" },
      { do: "say", text: "Pay three hundred rupees to Salim Auto" },
      { do: "say", text: "no" },
      { do: "say", text: "thirty rupees" },
      { do: "say", text: "yes" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "wake-both",
    group: "acceptance",
    title: "Wake by voice and by button",
    summary: "“Hey Sahay” starts one payment. The big button starts the next, which is cancelled.",
    lang: "en",
    steps: [
      { do: "wake", text: "Hey Sahay" },
      { do: "say", text: "Pay fifty rupees to Meena Didi" },
      { do: "say", text: "yes" },
      { do: "touch" },
      { do: "expect", screen: "home" },
      { do: "press" },
      { do: "say", text: "cancel" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "two-rameshes",
    group: "more",
    title: "Two contacts share a name",
    summary: "“Ramesh” matches two contacts, so Sahay asks which one.",
    lang: "en",
    steps: [
      { do: "press" },
      { do: "say", text: "Pay one hundred rupees to Ramesh" },
      { do: "say", text: "Kumar" },
      { do: "say", text: "yes" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "scan-qr",
    group: "more",
    title: "Pay a shop by QR scan",
    summary: "The user says “scan”. A mock scan finds a merchant after three seconds.",
    lang: "hi",
    steps: [
      { do: "press" },
      { do: "say", text: "अस्सी रुपये, स्कैन" },
      { do: "say", text: "हाँ" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "unsure-hearing",
    group: "more",
    title: "Unsure hearing is read back",
    summary: "Recognition confidence 70%: Sahay checks what it heard before going on.",
    lang: "en",
    settings: { confMode: "manual", confidence: 0.7 },
    steps: [
      { do: "press" },
      { do: "say", text: "one fifty to Ramesh Tea Stall" },
      { do: "say", text: "yes" },
      { do: "say", text: "yes... no" },
      { do: "say", text: "yes" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "noisy-street",
    group: "more",
    title: "Noisy street",
    summary: "Traffic at 78 dB drowns the voice. After moving closer the payment works.",
    lang: "kn",
    settings: { noiseDb: 78 },
    steps: [
      { do: "press" },
      { do: "say", text: "ಸಲೀಂ ಆಟೋಗೆ ಐವತ್ತು ರೂಪಾಯಿ" },
      { do: "settings", patch: { noiseDb: 45 } },
      { do: "say", text: "ಸಲೀಂ ಆಟೋಗೆ ಐವತ್ತು ರೂಪಾಯಿ" },
      { do: "say", text: "ಹೌದು" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "fingerprint-fails",
    group: "more",
    title: "Fingerprint fails twice",
    summary: "Two failed touches cancel the payment. No money is taken.",
    lang: "bn",
    settings: { fingerprintPass: false },
    steps: [
      { do: "press" },
      { do: "say", text: "মীনা দিদিকে একশো টাকা পাঠাও" },
      { do: "say", text: "হ্যাঁ" },
      { do: "touch" },
      { do: "touch" },
      { do: "expect", screen: "home" },
    ],
  },
  {
    id: "telugu-silence",
    group: "more",
    title: "Long silence",
    summary: "Nobody speaks. After eight seconds Sahay checks in, then ends the session.",
    lang: "te",
    steps: [{ do: "press" }, { do: "expect", screen: "home" }],
  },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ScenarioRunner {
  private stopped = false;

  constructor(private engine: SahayEngine) {}

  stop() {
    this.stopped = true;
  }

  private waitFor(pred: (s: EngineState) => boolean, timeoutMs = 60000): Promise<boolean> {
    return new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (this.stopped) return resolve(false);
        if (pred(this.engine.getState())) return resolve(true);
        if (Date.now() - start > timeoutMs) return resolve(false);
        setTimeout(tick, 120);
      };
      tick();
    });
  }

  /** Call from a click handler: preparing unlocks audio. */
  async run(sc: Scenario) {
    const e = this.engine;
    this.stopped = false;
    if (!e.prepareScenario(sc.lang)) {
      e.setScenario({ id: sc.id, title: sc.title, step: 0, total: sc.steps.length, outcome: "stopped" });
      return;
    }
    e.updateSettings({ ...DEFAULT_SETTINGS, wakeWord: e.settings.wakeWord, rate: e.settings.rate, useSarvam: e.settings.useSarvam, ...sc.settings });
    e.log("event", `Test started: ${sc.title}`);
    let ok = true;
    try {
      for (let i = 0; i < sc.steps.length; i++) {
        if (this.stopped) break;
        e.setScenario({ id: sc.id, title: sc.title, step: i + 1, total: sc.steps.length });
        const step = sc.steps[i];
        switch (step.do) {
          case "press":
            ok = await this.waitFor((s) => !s.speaking && (s.screen.id === "home" || s.screen.id === "locked") && !e.isFlowRunning());
            if (!ok) break;
            await wait(700);
            e.pressMain("the button");
            await this.waitFor(() => e.isFlowRunning(), 3000);
            break;
          case "wake":
            ok = await this.waitFor((s) => !s.speaking && s.screen.id === "home" && !e.isFlowRunning());
            if (!ok) break;
            await wait(900);
            e.injectSpeech(step.text);
            await this.waitFor(() => e.isFlowRunning(), 3000);
            break;
          case "say":
            ok = await this.waitFor((s) => s.mic === "listening" && !s.speaking);
            if (!ok) break;
            await wait(800);
            e.injectSpeech(step.text, step.confidence);
            ok = await this.waitFor((s) => s.mic !== "listening", 20000);
            break;
          case "touch":
            ok = await this.waitFor(
              (s) => s.screen.id === "pay-finger" && s.screen.status === "waiting" && !s.speaking,
            );
            if (!ok) break;
            await wait(900);
            e.touchFingerprint();
            // wait until the sensor has reacted before looking for the next prompt
            await this.waitFor((s) => !(s.screen.id === "pay-finger" && s.screen.status === "waiting"), 5000);
            break;
          case "settings":
            e.updateSettings(step.patch);
            break;
          case "expect":
            ok = await this.waitFor((s) => s.screen.id === step.screen && !e.isFlowRunning(), 90000);
            break;
        }
        if (!ok) break;
      }
    } finally {
      const outcome = ok && !this.stopped ? "done" : "stopped";
      e.log(outcome === "done" ? "event" : "warn", outcome === "done" ? `Test finished: ${sc.title}` : `Test stopped: ${sc.title}`);
      e.setScenario({ id: sc.id, title: sc.title, step: sc.steps.length, total: sc.steps.length, outcome });
      e.updateSettings({
        ...DEFAULT_SETTINGS,
        wakeWord: e.settings.wakeWord,
        rate: e.settings.rate,
        useSarvam: e.settings.useSarvam,
      });
      if (this.stopped) e.stopEverything();
      e.endScenario();
    }
  }
}
