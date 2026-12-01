"use client";

import { Play, RotateCcw, Send, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SPEECH_DB, VOICE_PASS, type LogEntry } from "@/lib/sahay/engine";
import { SCENARIOS, ScenarioRunner, type Scenario } from "@/lib/sahay/scenarios";
import { cn } from "@/lib/utils";
import { useEngine } from "./engine-context";

const QUICK = [
  "Hey Sahay",
  "Pay 250 rupees to Ramesh Tea Stall",
  "Pay 100 to Ramesh",
  "yes",
  "no",
  "scan",
  "cancel",
  "repeat",
  "change language",
];

function Section({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-border py-5 first:pt-2 last:border-b-0">
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {children}
      {note && <p className="text-[13px] leading-relaxed text-muted-foreground">{note}</p>}
    </section>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  description,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="flex flex-col gap-0.5">
        <span className="text-[14px] font-medium">{label}</span>
        {description && <span className="text-[13px] text-muted-foreground">{description}</span>}
      </label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        disabled={disabled}
        className="mt-0.5"
      />
    </div>
  );
}

function Meter({ value, max, mark, label }: { value: number; max: number; mark: number; label: string }) {
  return (
    <div className="relative h-0" aria-hidden="true">
      <span
        className="absolute -top-[22px] h-3 w-[2px] bg-sun-deep"
        style={{ left: `calc(${(mark / max) * 100}% - 1px)` }}
        title={label}
      />
      <span className="sr-only">{value}</span>
    </div>
  );
}

function SpeakBox() {
  const { engine, state } = useEngine();
  const [text, setText] = useState("");
  const listening = state.mic === "listening";
  const submit = (value: string) => {
    if (!value.trim()) return;
    engine.injectSpeech(value);
    setText("");
  };
  return (
    <Section
      title="Say it for the user"
      note={
        <>
          Type what a user would say and Sahay hears it as speech. Handy without a microphone, or in a loud room.
          {listening ? " Sahay is listening now." : ""}
        </>
      }
    >
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            engine.typingActivity();
          }}
          placeholder="Pay 250 to Ramesh Tea Stall"
          aria-label="Type what the user says"
          className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-white px-3 text-[14px] outline-none focus-visible:border-ink"
        />
        <button
          type="submit"
          className="flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-white"
          aria-label="Send as speech"
        >
          <Send className="size-4" />
          Send
        </button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => submit(q)}
            className="rounded-full border border-border px-3 py-1.5 text-[13px] font-medium transition-colors hover:border-ink hover:bg-sun"
          >
            {q}
          </button>
        ))}
      </div>
    </Section>
  );
}

function SarvamSection() {
  const { engine, state } = useEngine();
  const s = state.settings;
  const v = state.voice;
  const ready = v.cloud === "ready";
  const on = state.sarvamOn;
  const description =
    v.cloud === "checking"
      ? "Checking whether a Sarvam key is set."
      : v.cloud === "no-key"
        ? "Key not set. Add SARVAM_API_KEY to .env.local (see .env.example) and restart. Until then Sahay runs in English with this browser's voice and speech recognition."
        : v.cloud === "unavailable"
          ? `Sarvam did not answer${v.lastError ? ` (${v.lastError})` : ""}, so Sahay switched to English with this browser's voice and recognition.`
          : "Natural voices and speech recognition made for Indian languages. Turn off to see the English-only fallback.";
  return (
    <Section
      title="Sarvam AI"
      note={
        on
          ? "Speech is recorded only while Sahay listens and is sent after three seconds of silence. Common prompts are cached, so each sentence is paid for once."
          : "Without Sarvam, Hindi, Tamil, Telugu, Kannada and Bengali are switched off, because browser voices and recognition handle them poorly."
      }
    >
      <ToggleRow
        label="Use Sarvam for voice and listening"
        description={description}
        checked={on}
        disabled={!ready}
        onChange={(value) => engine.updateSettings({ useSarvam: value })}
      />
      <dl className="grid grid-cols-[92px_1fr] gap-x-3 gap-y-1.5 text-[13px]">
        <dt className="text-muted-foreground">Speaks with</dt>
        <dd className="font-semibold">{on ? (v.cloudLabel ?? "Sarvam Bulbul") : (v.browser ?? "browser voice")}</dd>
        <dt className="text-muted-foreground">Listens with</dt>
        <dd className="font-semibold">
          {on
            ? (v.sttLabel ?? "Sarvam Saaras")
            : state.micProblem === "unsupported"
              ? "type box only"
              : "browser speech recognition"}
        </dd>
        <dt className="text-muted-foreground">Languages</dt>
        <dd className="font-semibold">{on ? "Hindi, English, Tamil, Telugu, Kannada, Bengali" : "English only"}</dd>
      </dl>
      {s.useSarvam && !ready && v.cloud !== "checking" && (
        <p className="text-[13px] text-muted-foreground">
          Tip: Microsoft Edge has the most natural free English voice.
        </p>
      )}
    </Section>
  );
}

function Controls() {
  const { engine, state } = useEngine();
  const s = state.settings;
  const set = engine.updateSettings.bind(engine);
  const voicePass = s.voiceScore >= VOICE_PASS;
  const conf = Math.round(s.confidence * 100);
  const confBand = conf >= 85 ? "proceeds" : conf >= 50 ? "reads back what it heard" : "asks to repeat";
  const noisy = s.noiseDb > SPEECH_DB;

  return (
    <div className="flex flex-col px-5">
      <SpeakBox />

      <SarvamSection />

      <Section
        title="Speaker match"
        note={`Every request is scored against the owner's voice profile. ${VOICE_PASS}% or more passes. One miss asks again, two lock the session.`}
      >
        <div className="flex items-baseline justify-between">
          <span className="text-[28px] font-bold tabular-nums">{s.voiceScore}%</span>
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[13px] font-semibold",
              voicePass ? "bg-sun text-ink" : "bg-ink text-white",
            )}
          >
            {voicePass ? "Owner" : "Not the owner"}
          </span>
        </div>
        <div className="relative pt-1">
          <Slider
            value={[s.voiceScore]}
            min={0}
            max={100}
            step={1}
            onValueChange={([v]) => set({ voiceScore: v })}
            aria-label="Speaker match score"
          />
          <Meter value={s.voiceScore} max={100} mark={VOICE_PASS} label="Pass mark" />
        </div>
      </Section>

      <Section
        title="Recognition confidence"
        note="85% or more proceeds. Between 50% and 85% Sahay reads back what it heard. Below 50% it asks again. Three misses end the session."
      >
        <ToggleRow
          label="Set it by hand"
          description={s.confMode === "manual" ? `At ${conf}% Sahay ${confBand}.` : "Using the browser's own score."}
          checked={s.confMode === "manual"}
          onChange={(v) => set({ confMode: v ? "manual" : "auto" })}
        />
        <AnimatePresence initial={false}>
          {s.confMode === "manual" && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-4 pt-2">
                <Slider
                  value={[conf]}
                  min={0}
                  max={100}
                  step={1}
                  onValueChange={([v]) => set({ confidence: v / 100 })}
                  aria-label="Recognition confidence"
                />
                <span className="w-12 text-right text-[15px] font-semibold tabular-nums">{conf}%</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {state.lastScore.confidence !== undefined && (
          <p className="text-[13px] text-muted-foreground">
            Last utterance scored {Math.round(state.lastScore.confidence * 100)}%.
          </p>
        )}
      </Section>

      <Section
        title="Background noise"
        note={`A voice at the counter is about ${SPEECH_DB} dB. When noise is louder, Sahay asks the user to move closer.`}
      >
        <div className="flex items-baseline justify-between">
          <span className="text-[28px] font-bold tabular-nums">{s.noiseDb} dB</span>
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[13px] font-semibold",
              noisy ? "bg-ink text-white" : "bg-sun text-ink",
            )}
          >
            {noisy ? "Louder than the voice" : "Fine"}
          </span>
        </div>
        <div className="relative pt-1">
          <Slider
            value={[s.noiseDb]}
            min={30}
            max={90}
            step={1}
            onValueChange={([v]) => set({ noiseDb: v })}
            aria-label="Background noise in decibels"
          />
          <Meter value={s.noiseDb} max={60} mark={SPEECH_DB - 30} label="Voice level" />
        </div>
      </Section>

      <Section title="Device and bank">
        <ToggleRow
          label="Fingerprint matches"
          description="Turn off to see two failed touches cancel the payment."
          checked={s.fingerprintPass}
          onChange={(v) => set({ fingerprintPass: v })}
        />
        <ToggleRow
          label="Demo bank approves"
          description="Turn off to see a failed payment where no money is taken."
          checked={s.bankUp}
          onChange={(v) => set({ bankUp: v })}
        />
        <ToggleRow
          label="Listen for “Hey Sahay”"
          description="On the home screen the microphone waits for the wake word."
          checked={s.wakeWord}
          onChange={(v) => set({ wakeWord: v })}
        />
        <div className="flex flex-col gap-2 pt-1">
          <span className="text-[14px] font-medium">Speaking speed {s.rate.toFixed(2)}×</span>
          <Slider
            value={[s.rate * 100]}
            min={70}
            max={120}
            step={1}
            onValueChange={([v]) => set({ rate: v / 100 })}
            aria-label="Speaking speed"
          />
        </div>
      </Section>

      <Section title="This browser">
        <ul className="flex flex-col gap-2 text-[13px] leading-relaxed text-muted-foreground">
          <li>
            Speech recognition:{" "}
            <strong className="text-ink">
              {state.micProblem === "unsupported"
                ? "not available here. Chrome or Edge works best. The type box above still works."
                : state.micProblem === "blocked"
                  ? "microphone blocked. Allow it in the address bar, or use the type box."
                  : state.micProblem === "network"
                    ? "speech service unreachable. Use the type box."
                    : "available"}
            </strong>
          </li>
          {state.voiceNote && <li>{state.voiceNote}</li>}
        </ul>
        <button
          type="button"
          onClick={() => engine.resetAll()}
          className="mt-1 flex h-10 w-fit items-center gap-2 rounded-xl border border-border px-3 text-[13px] font-semibold hover:border-ink"
        >
          <RotateCcw className="size-4" />
          Reset and run setup again
        </button>
      </Section>
    </div>
  );
}

function ScenarioRow({
  sc,
  onRun,
  running,
  disabled,
  needsSarvam,
}: {
  sc: Scenario;
  onRun: () => void;
  running: boolean;
  disabled: boolean;
  needsSarvam: boolean;
}) {
  return (
    <li className="flex items-start gap-3 border-b border-border py-4 last:border-b-0">
      <div className={cn("min-w-0 flex-1", needsSarvam && "opacity-50")}>
        <div className="text-[14px] font-semibold">{sc.title}</div>
        <div className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
          {needsSarvam ? "Needs Sarvam: add SARVAM_API_KEY to run this test." : sc.summary}
        </div>
      </div>
      <button
        type="button"
        onClick={onRun}
        disabled={disabled}
        aria-label={`Run test: ${sc.title}`}
        className={cn(
          "flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition-colors disabled:opacity-40",
          running ? "bg-sun text-ink" : "bg-ink text-white hover:bg-ink-3",
        )}
      >
        <Play className="size-3.5" />
        {running ? "Running" : "Run"}
      </button>
    </li>
  );
}

function Tests() {
  const { engine, state } = useEngine();
  const runner = useRef<ScenarioRunner | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const status = state.scenario;

  const run = (sc: Scenario) => {
    runner.current?.stop();
    const r = new ScenarioRunner(engine);
    runner.current = r;
    setRunningId(sc.id);
    void r.run(sc).finally(() => {
      if (runner.current === r) setRunningId(null);
    });
  };

  const groups: { title: string; note: string; items: Scenario[] }[] = [
    {
      title: "Acceptance tests",
      note: "The six checks from the brief. Each run types the user's words at the moment Sahay listens, so you can watch and hear the whole flow.",
      items: SCENARIOS.filter((s) => s.group === "acceptance"),
    },
    {
      title: "More paths",
      note: "Failure and edge cases you can also trigger by hand from Controls.",
      items: SCENARIOS.filter((s) => s.group === "more"),
    },
  ];

  return (
    <div className="flex flex-col px-5">
      <AnimatePresence>
        {status && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex items-center gap-3 rounded-2xl bg-ink p-3 text-white"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{status.title}</div>
              <div className="text-[13px] text-white/70">
                {status.outcome === "done"
                  ? "Finished"
                  : status.outcome === "stopped"
                    ? "Stopped before the end"
                    : `Step ${status.step} of ${status.total}`}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <motion.div className="h-full bg-sun" animate={{ width: `${(status.step / status.total) * 100}%` }} />
              </div>
            </div>
            {runningId && (
              <button
                type="button"
                onClick={() => runner.current?.stop()}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-semibold text-ink"
              >
                <Square className="size-3.5" />
                Stop
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {groups.map((g) => (
        <section key={g.title} className="pt-5">
          <h3 className="text-[15px] font-semibold">{g.title}</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{g.note}</p>
          <ul className="mt-1">
            {g.items.map((sc) => (
              <ScenarioRow
                key={sc.id}
                sc={sc}
                running={runningId === sc.id}
                needsSarvam={sc.lang !== "en" && !state.sarvamOn}
                disabled={(!!runningId && runningId !== sc.id) || (sc.lang !== "en" && !state.sarvamOn)}
                onRun={() => run(sc)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const KIND_LABEL: Record<LogEntry["kind"], string> = {
  sahay: "Sahay",
  user: "User",
  check: "Check",
  event: "Event",
  warn: "Note",
};

function Log() {
  const { state } = useEngine();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [state.log.length]);
  if (!state.log.length) {
    return <p className="px-5 py-6 text-[13px] text-muted-foreground">Nothing yet. Tap the phone to begin.</p>;
  }
  return (
    <ol className="flex flex-col px-5 py-3" aria-live="off">
      {state.log.map((e) => (
        <motion.li
          key={e.id}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className="grid grid-cols-[52px_1fr] gap-2 border-b border-border py-2 text-[13px] last:border-b-0"
        >
          <span
            className={cn(
              "h-fit rounded-md px-1.5 py-0.5 text-center text-[11px] font-semibold",
              e.kind === "sahay" && "bg-sun text-ink",
              e.kind === "user" && "bg-ink text-white",
              e.kind === "check" && "border border-ink text-ink",
              e.kind === "event" && "bg-muted text-ink",
              e.kind === "warn" && "bg-muted text-muted-foreground",
            )}
          >
            {KIND_LABEL[e.kind]}
          </span>
          <span className="leading-relaxed">
            {e.text}
            {e.detail && <span className="text-muted-foreground"> ({e.detail})</span>}
          </span>
        </motion.li>
      ))}
      <div ref={end} />
    </ol>
  );
}

export function DemoPanel({ className }: { className?: string }) {
  const [tab, setTab] = useState("controls");
  return (
    <Tabs value={tab} onValueChange={setTab} className={cn("flex min-h-0 flex-col gap-0", className)}>
      <div className="px-5 pt-5">
        <h2 className="text-[17px] font-bold">Demo controls</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          Biometrics, speaker recognition and UPI are simulated here so every path can be shown on demand.
        </p>
        <TabsList className="mt-4 grid h-10 w-full grid-cols-3 rounded-xl bg-muted p-1">
          <TabsTrigger value="controls" className="rounded-lg text-[13px] data-active:bg-white">
            Controls
          </TabsTrigger>
          <TabsTrigger value="tests" className="rounded-lg text-[13px] data-active:bg-white">
            Tests
          </TabsTrigger>
          <TabsTrigger value="log" className="rounded-lg text-[13px] data-active:bg-white">
            Log
          </TabsTrigger>
        </TabsList>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <TabsContent value="controls">
          <Controls />
        </TabsContent>
        <TabsContent value="tests">
          <Tests />
        </TabsContent>
        <TabsContent value="log">
          <Log />
        </TabsContent>
      </div>
    </Tabs>
  );
}
