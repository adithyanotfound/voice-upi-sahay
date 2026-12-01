"use client";

import { Landmark, Lock, Mic, Check } from "lucide-react";
import { motion } from "motion/react";
import CountUp from "@/components/reactbits/CountUp";
import RotatingText from "@/components/reactbits/RotatingText";
import type { Screen } from "@/lib/sahay/engine";
import { LANGS, UI, WAKE_WORDS, langMeta, type Lang } from "@/lib/sahay/i18n";
import { amountWords, formatINR } from "@/lib/sahay/numbers";
import { cn } from "@/lib/utils";
import { useEngine } from "./engine-context";
import {
  Avatar,
  Caption,
  EndOfSpeechBar,
  FingerprintPad,
  QRViewfinder,
  ResultMark,
  SahayMark,
  VoiceBars,
  type BarsMode,
} from "./parts";

const REPEAT_WORD: Record<Lang, string> = {
  en: "repeat",
  hi: "दोबारा",
  ta: "மீண்டும்",
  te: "మళ్ళీ",
  kn: "ಮತ್ತೆ",
  bn: "আবার",
};

function useUi() {
  const { state } = useEngine();
  return UI[state.lang];
}

function useBarsMode(): BarsMode {
  const { state } = useEngine();
  const text = state.heardText || state.interimText;
  if (state.speaking) return "speaking";
  if (state.mic === "listening") {
    if (state.voiceDetected) return state.silenceAt ? "listening" : "hearing";
    return text ? "hearing" : "listening";
  }
  if (state.mic === "thinking") return "thinking";
  return "idle";
}

function StateLabel() {
  const { state } = useEngine();
  const ui = useUi();
  const label = state.speaking
    ? ui.speaking
    : state.mic === "listening"
      ? ui.listening
      : state.mic === "thinking"
        ? ui.checking
        : "";
  return (
    <div className="flex min-h-[36px] items-center gap-3 text-[24px] font-semibold text-sun" role="status">
      {state.mic === "listening" && !state.speaking && (
        <motion.span
          className="grid size-9 place-items-center rounded-full bg-sun text-ink"
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          aria-hidden="true"
        >
          <Mic className="size-5" strokeWidth={2.6} />
        </motion.span>
      )}
      <span>{label}</span>
    </div>
  );
}

/** Live transcript of what the user is saying, plus the 3-second end-of-speech bar. */
function Transcript({ big = false }: { big?: boolean }) {
  const { state } = useEngine();
  const ui = useUi();
  const listening = state.mic === "listening";
  const shown = state.heardText || state.interimText;
  return (
    <div className="flex flex-col gap-2">
      {shown ? (
        <>
          <span className="text-[24px] text-white/60">{ui.youSaid}</span>
          <p className={cn("font-semibold text-sun", big ? "text-[30px] leading-snug" : "text-[26px] leading-snug")}>
            {state.heardText}
            {state.interimText && <span className="text-sun/60"> {state.interimText}</span>}
          </p>
        </>
      ) : null}
      <EndOfSpeechBar key={state.silenceAt ?? 0} since={listening ? state.silenceAt : null} />
    </div>
  );
}

function BigAction({
  children,
  onClick,
  label,
  variant = "sun",
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  variant?: "sun" | "outline" | "white";
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      whileTap={{ scale: 0.96 }}
      className={cn(
        "flex min-h-[76px] w-full items-center justify-center gap-3 rounded-[28px] px-5 text-[26px] font-bold",
        variant === "sun" && "bg-sun text-ink",
        variant === "white" && "bg-white text-ink",
        variant === "outline" && "border-[3px] border-white/40 text-white",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

function CancelButton() {
  const { engine } = useEngine();
  const ui = useUi();
  return (
    <BigAction variant="outline" onClick={() => engine.cancel()} label={ui.cancel} className="min-h-[64px]">
      {ui.cancel}
    </BigAction>
  );
}

function YesNo() {
  const { engine } = useEngine();
  const ui = useUi();
  return (
    <div className="grid grid-cols-2 gap-3">
      <BigAction onClick={() => engine.tapAnswer(ui.yes, "yes")} label={ui.yes} className="min-h-[88px] text-[30px]">
        {ui.yes}
      </BigAction>
      <BigAction
        variant="white"
        onClick={() => engine.tapAnswer(ui.no, "no")}
        label={ui.no}
        className="min-h-[88px] text-[30px]"
      >
        {ui.no}
      </BigAction>
    </div>
  );
}

const pad = "flex min-h-full flex-col gap-5 px-6 pb-7 pt-3";

// ---------------------------------------------------------------------------

export function SplashScreen() {
  const { engine, state } = useEngine();
  const ui = useUi();
  const letters = "Sahay".split("");
  return (
    <button
      type="button"
      onClick={() => engine.boot()}
      aria-label={state.setupDone ? "Tap anywhere to wake Sahay" : "Tap anywhere to start setting up Sahay"}
      className="relative flex h-full w-full flex-col items-center justify-center gap-8 overflow-hidden px-8 text-center"
    >
      <div className="relative grid size-[220px] place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full border-2 border-sun/70"
            initial={{ scale: 0.55, opacity: 0 }}
            animate={{ scale: [0.55, 1.25], opacity: [0.7, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: i * 0.93, ease: "easeOut" }}
          />
        ))}
        <motion.div
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
        >
          <SahayMark size={120} />
        </motion.div>
      </div>
      <h1 className="flex text-[64px] font-extrabold leading-none tracking-tight text-white" aria-hidden="true">
        {letters.map((l, i) => (
          <motion.span
            key={i}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.07, type: "spring", stiffness: 260, damping: 18 }}
          >
            {l}
          </motion.span>
        ))}
      </h1>
      <motion.p
        className="max-w-[300px] text-[24px] leading-snug text-white/75"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        Pay at any shop counter with your voice.
      </motion.p>
      <motion.span
        className="rounded-[24px] bg-sun px-7 py-4 text-[24px] font-bold text-ink"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: [0, -6, 0] }}
        transition={{ opacity: { delay: 1 }, y: { delay: 1.2, duration: 2.2, repeat: Infinity, ease: "easeInOut" } }}
      >
        {ui.tapToBegin}
      </motion.span>
    </button>
  );
}

export function LanguageScreen({ setup }: { setup: boolean }) {
  const { engine, state } = useEngine();
  const ui = setup ? UI.en : UI[state.lang];
  return (
    <div className={pad}>
      <StateLabel />
      <Caption
        text={state.caption?.text ?? ui.sayYourLanguage}
        id={state.caption?.id}
        className="text-[28px] leading-snug"
      />
      <div className="grid grid-cols-2 gap-3">
        {LANGS.map((l, i) => {
          const off = !state.sarvamOn && l.code !== "en";
          return (
            <motion.button
              key={l.code}
              type="button"
              disabled={off}
              onClick={() => engine.tapAnswer(l.native, l.code)}
              aria-label={off ? `${l.english}, needs Sarvam, not available` : `${l.english}, ${l.native}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "flex min-h-[96px] flex-col items-start justify-center rounded-[24px] border-[3px] px-4 text-left disabled:cursor-not-allowed",
                !setup && l.code === state.lang ? "border-sun bg-sun text-ink" : "border-white/25 text-white",
                off && "border-dashed border-white/15 text-white/35",
              )}
            >
              <span className="text-[28px] font-bold leading-tight">{l.native}</span>
              {off ? (
                <span className="text-[24px] leading-tight">Needs Sarvam</span>
              ) : (
                l.native !== l.english && <span className="text-[24px] leading-tight opacity-70">{l.english}</span>
              )}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-auto">
        <Transcript />
      </div>
    </div>
  );
}

export function BankScreen() {
  const { state } = useEngine();
  const ui = useUi();
  return (
    <div className={cn(pad, "items-center justify-center text-center")}>
      <div className="relative">
        <motion.div
          className="grid size-[170px] place-items-center rounded-full bg-sun"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
        >
          <Landmark className="size-20 text-ink" strokeWidth={2} />
        </motion.div>
        <motion.span
          className="absolute -bottom-1 -right-1 grid size-16 place-items-center rounded-full border-4 border-ink bg-white"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6, type: "spring", stiffness: 400, damping: 14 }}
        >
          <Check className="size-8 text-ink" strokeWidth={3.2} />
        </motion.span>
      </div>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <p className="text-[24px] text-white/70">{ui.demoBank}</p>
    </div>
  );
}

export function EnrolFingerScreen({ screen }: { screen: Extract<Screen, { id: "enrol-finger" }> }) {
  const { engine, state } = useEngine();
  const ui = useUi();
  return (
    <div className={cn(pad, "items-center text-center")}>
      <StateLabel />
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <div className="flex flex-1 flex-col items-center justify-center gap-5">
        <FingerprintPad status={screen.status} onTouch={() => engine.touchFingerprint()} label={ui.touchSensor} />
        <span className="text-[24px] text-white/70">{ui.touchSensor}</span>
      </div>
    </div>
  );
}

export function EnrolVoiceScreen({ screen }: { screen: Extract<Screen, { id: "enrol-voice" }> }) {
  const { state } = useEngine();
  const ui = useUi();
  const mode = useBarsMode();
  return (
    <div className={pad}>
      <StateLabel />
      <span className="text-[24px] text-white/70">{ui.repeatAfterMe}</span>
      <motion.p
        key={screen.index}
        className="text-[34px] font-bold leading-snug text-sun"
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
      >
        {screen.phrase}
      </motion.p>
      <div
        className="flex gap-2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={state.enrolDone}
        aria-label="Voice phrases saved"
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-3 flex-1 overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full bg-sun"
              initial={false}
              animate={{ width: i < state.enrolDone ? "100%" : "0%" }}
              transition={{ duration: 0.5 }}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-1 items-center justify-center">
        <VoiceBars mode={mode} height={120} />
      </div>
      <Transcript big />
    </div>
  );
}

export function HomeScreen() {
  const { engine, state } = useEngine();
  const ui = useUi();
  const meta = langMeta(state.lang);
  const last = state.history[0];
  return (
    <div className={cn(pad, "items-center")}>
      <div className="w-full">
        <motion.h2
          className="text-[40px] font-extrabold leading-tight text-white"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {meta.hello}
        </motion.h2>
        {state.caption && state.speaking ? (
          <Caption
            text={state.caption.text}
            id={state.caption.id}
            className="text-[24px] font-medium leading-snug text-white/80"
          />
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[24px] text-white/75">
            <span>{ui.orSay}</span>
            <span className="inline-flex overflow-hidden rounded-lg bg-sun px-2.5 py-1 text-ink">
              <RotatingText
                texts={WAKE_WORDS}
                splitBy="words"
                rotationInterval={2400}
                mainClassName="text-[24px] font-bold leading-[1.45]"
              />
            </span>
          </div>
        )}
      </div>

      <div className="relative flex flex-1 items-center justify-center">
        {state.wakeListening &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute size-[250px] rounded-full border-2 border-sun/60"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: [1, 1.45], opacity: [0.6, 0] }}
              transition={{ duration: 3, repeat: Infinity, delay: i, ease: "easeOut" }}
              aria-hidden="true"
            />
          ))}
        <motion.button
          type="button"
          onClick={() => engine.pressMain("the big button")}
          aria-label={`${ui.pressToTalk}. Sahay will ask how much, and to whom.`}
          className="relative z-10 flex size-[250px] flex-col items-center justify-center gap-3 rounded-full bg-sun text-ink"
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.03 }}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 16 }}
        >
          <Mic className="size-20" strokeWidth={2.2} />
          <span className="max-w-[190px] text-[24px] font-bold leading-tight">{ui.pressToTalk}</span>
        </motion.button>
      </div>

      {last && (
        <motion.div
          className="flex w-full items-center gap-4 border-t-2 border-white/15 pt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Avatar payee={last.payee} size={56} />
          <div className="min-w-0">
            <div className="text-[24px] text-white/60">{ui.lastPayment}</div>
            <div className="truncate text-[24px] font-semibold">
              {formatINR(last.amount)} <span className="text-white/60">{ui.to}</span> {last.payee.names[state.lang]}
              {!last.ok && <span className="text-white/60"> ({ui.failed})</span>}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function TalkScreen({ screen }: { screen: Extract<Screen, { id: "talk" }> }) {
  const { engine, state } = useEngine();
  const ui = useUi();
  const mode = useBarsMode();
  const listening = state.mic === "listening";
  const hasText = !!(state.heardText || state.interimText || state.voiceDetected);
  return (
    <div className={pad}>
      <StateLabel />
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[32px] leading-snug" />
      <div className="flex flex-1 items-center justify-center">
        <VoiceBars mode={mode} height={130} />
      </div>
      <Transcript big />
      <div className="flex flex-col gap-3">
        {screen.purpose === "readback" ? (
          <YesNo />
        ) : (
          <BigAction
            onClick={() => engine.pressMain()}
            label={ui.doneSpeaking}
            className={cn(!(listening && hasText) && "opacity-40")}
          >
            {ui.doneSpeaking}
          </BigAction>
        )}
        <CancelButton />
      </div>
    </div>
  );
}

function MiniMic() {
  const mode = useBarsMode();
  const { state } = useEngine();
  const ui = useUi();
  const label = state.speaking
    ? ui.speaking
    : state.mic === "listening"
      ? ui.listening
      : state.mic === "thinking"
        ? ui.checking
        : "";
  const shown = [state.heardText, state.interimText].filter(Boolean).join(" ");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <VoiceBars mode={mode} height={36} className="gap-[4px]" />
        <span className="text-[24px] font-semibold text-sun" role="status">
          {label}
        </span>
      </div>
      {shown && <p className="line-clamp-2 text-[24px] font-semibold text-sun">{shown}</p>}
      <EndOfSpeechBar key={state.silenceAt ?? 0} since={state.mic === "listening" ? state.silenceAt : null} />
    </div>
  );
}

export function ChooseScreen({ screen }: { screen: Extract<Screen, { id: "choose" }> }) {
  const { engine, state } = useEngine();
  return (
    <div className={pad}>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <div className="flex flex-col gap-3">
        {screen.options.map((p, i) => (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => engine.tapAnswer(p.names[state.lang], p.id)}
            aria-label={p.names[state.lang]}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.1, type: "spring", stiffness: 260, damping: 22 }}
            whileTap={{ scale: 0.97 }}
            className="flex min-h-[96px] items-center gap-4 rounded-[28px] border-[3px] border-white/25 px-4 text-left"
          >
            <Avatar payee={p} size={60} />
            <span className="text-[28px] font-bold leading-tight">{p.names[state.lang]}</span>
          </motion.button>
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <MiniMic />
        <CancelButton />
      </div>
    </div>
  );
}

export function ScanScreen({ screen }: { screen: Extract<Screen, { id: "scan" }> }) {
  const { state } = useEngine();
  const ui = useUi();
  const found = screen.status === "found";
  return (
    <div className={cn(pad, "items-center text-center")}>
      <span className="text-[24px] font-semibold text-sun" role="status">
        {found ? "" : ui.scanTitle}
      </span>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <QRViewfinder found={found} />
        {found && screen.merchant && (
          <motion.div
            className="flex items-center gap-4"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Avatar payee={screen.merchant} size={60} />
            <span className="text-[30px] font-bold">{screen.merchant.names[state.lang]}</span>
          </motion.div>
        )}
      </div>
      <div className="w-full">
        <CancelButton />
      </div>
    </div>
  );
}

function AmountBlock({ amount, label }: { amount: number; label?: string }) {
  const { state } = useEngine();
  return (
    <div className="flex flex-col gap-1">
      {label && <span className="text-[24px] text-white/60">{label}</span>}
      <span className="text-[64px] font-extrabold leading-none tracking-tight text-sun" aria-label={formatINR(amount)}>
        <CountUp to={amount} from={0} duration={0.9} separator="," prefix="₹" trigger="load" />
      </span>
      <span className="text-[24px] leading-snug text-white/80">{amountWords(amount, state.lang)}</span>
    </div>
  );
}

export function ConfirmScreen({ screen }: { screen: Extract<Screen, { id: "confirm" }> }) {
  const { state } = useEngine();
  const ui = useUi();
  return (
    <div className={cn(pad, "gap-4")}>
      <AmountBlock amount={screen.amount} label={ui.pay} />
      <motion.div
        className="flex items-center gap-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Avatar payee={screen.payee} size={60} />
        <span className="text-[30px] font-bold leading-tight">{screen.payee.names[state.lang]}</span>
      </motion.div>
      <Caption
        text={state.caption?.text}
        id={state.caption?.id}
        className="text-[24px] font-medium leading-snug text-white/75"
      />
      <div className="mt-auto flex flex-col gap-3">
        <MiniMic />
        <YesNo />
        <CancelButton />
      </div>
    </div>
  );
}

export function PayFingerScreen({ screen }: { screen: Extract<Screen, { id: "pay-finger" }> }) {
  const { engine, state } = useEngine();
  const ui = useUi();
  return (
    <div className={cn(pad, "items-center text-center")}>
      <div className="flex w-full items-center gap-3 rounded-[24px] border-2 border-white/15 p-3 text-left">
        <Avatar payee={screen.payee} size={52} />
        <div className="min-w-0 flex-1 truncate text-[24px] font-semibold">{screen.payee.names[state.lang]}</div>
        <div className="text-[28px] font-extrabold text-sun">{formatINR(screen.amount)}</div>
      </div>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <FingerprintPad status={screen.status} onTouch={() => engine.touchFingerprint()} label={ui.touchSensor} />
        <span className="text-[24px] text-white/70">{ui.touchSensor}</span>
      </div>
      <div className="w-full">
        <CancelButton />
      </div>
    </div>
  );
}

export function ProcessingScreen({ screen }: { screen: Extract<Screen, { id: "processing" }> }) {
  const { state } = useEngine();
  return (
    <div className={cn(pad, "items-center justify-center text-center")}>
      <div className="relative grid size-[220px] place-items-center">
        <motion.svg
          viewBox="0 0 220 220"
          className="absolute inset-0"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
          aria-hidden="true"
        >
          <circle cx="110" cy="110" r="100" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
          <circle
            cx="110"
            cy="110"
            r="100"
            fill="none"
            stroke="#FFD400"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="160 470"
          />
        </motion.svg>
        <span className="text-[44px] font-extrabold text-sun">{formatINR(screen.amount)}</span>
      </div>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <span className="text-[26px] font-semibold">{screen.payee.names[state.lang]}</span>
    </div>
  );
}

export function ResultScreen({ screen }: { screen: Extract<Screen, { id: "result" }> }) {
  const { engine, state } = useEngine();
  const ui = useUi();
  const p = screen.payment;
  const time = new Date(p.time).toLocaleTimeString(langMeta(state.lang).bcp47, { hour: "numeric", minute: "2-digit" });
  return (
    <div className={cn(pad, "items-center text-center")}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3">
        <ResultMark ok={p.ok} />
        <span className={cn("text-[30px] font-bold", p.ok ? "text-sun" : "text-white")}>
          {p.ok ? ui.paid : ui.failed}
        </span>
        <span className="text-[64px] font-extrabold leading-none tracking-tight">
          <CountUp to={p.amount} from={0} duration={0.8} separator="," prefix="₹" trigger="load" />
        </span>
        <span className="text-[28px] font-semibold">
          <span className="text-white/60">{ui.to} </span>
          {p.payee.names[state.lang]}
        </span>
        <span className="text-[24px] text-white/60">{p.ok ? `${time}, ref ${p.ref.slice(-4)}` : ui.noMoneyTaken}</span>
      </div>
      <div className="flex w-full flex-col gap-3">
        <MiniMic />
        <BigAction
          variant="outline"
          onClick={() => engine.tapAnswer(REPEAT_WORD[state.lang])}
          label={ui.receiptHint}
          className="min-h-[68px] text-[24px]"
        >
          {ui.receiptHint}
        </BigAction>
      </div>
    </div>
  );
}

export function LockedScreen() {
  const { engine, state } = useEngine();
  const ui = useUi();
  return (
    <div className={cn(pad, "items-center justify-center text-center")}>
      <motion.div
        className="grid size-[170px] place-items-center rounded-full border-[6px] border-sun"
        initial={{ scale: 0.6, rotate: -15 }}
        animate={{ scale: 1, rotate: [0, -8, 8, -4, 0] }}
        transition={{ duration: 0.7 }}
      >
        <Lock className="size-20 text-sun" strokeWidth={2.2} />
      </motion.div>
      <Caption text={state.caption?.text} id={state.caption?.id} className="text-[30px] leading-snug" />
      <BigAction
        onClick={() => engine.pressMain("the button")}
        label={ui.startAgain}
        className="mt-4 min-h-[96px] text-[30px]"
      >
        {ui.startAgain}
      </BigAction>
    </div>
  );
}
