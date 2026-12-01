"use client";

import { BatteryFull, Languages, SignalHigh, SlidersHorizontal, Wifi } from "lucide-react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import type { Screen } from "@/lib/sahay/engine";
import { langMeta } from "@/lib/sahay/i18n";
import { cn } from "@/lib/utils";
import { useEngine } from "./engine-context";
import { SahayMark } from "./parts";
import {
  BankScreen,
  ChooseScreen,
  ConfirmScreen,
  EnrolFingerScreen,
  EnrolVoiceScreen,
  HomeScreen,
  LanguageScreen,
  LockedScreen,
  PayFingerScreen,
  ProcessingScreen,
  ResultScreen,
  ScanScreen,
  SplashScreen,
  TalkScreen,
} from "./screens";

function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false }));
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return <span suppressHydrationWarning>{now}</span>;
}

function StatusBar() {
  return (
    <div className="hidden h-11 shrink-0 items-center justify-between px-7 pt-1 text-[15px] font-semibold text-white lg:flex" aria-hidden="true">
      <Clock />
      <div className="flex items-center gap-1.5">
        <SignalHigh className="size-[18px]" strokeWidth={2.4} />
        <Wifi className="size-[18px]" strokeWidth={2.4} />
        <BatteryFull className="size-[22px]" strokeWidth={2} />
      </div>
    </div>
  );
}

function AppHeader({ onOpenDemo }: { onOpenDemo?: () => void }) {
  const { engine, state } = useEngine();
  const meta = langMeta(state.lang);
  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-5">
      <div className="flex items-center gap-2.5">
        <SahayMark size={34} />
        <span className="text-[24px] font-bold text-sun">Sahay</span>
      </div>
      <div className="flex items-center gap-2">
        {state.setupDone && state.ready && (
          <button
            type="button"
            onClick={() => engine.changeLanguage()}
            aria-label={`Change language. Now ${meta.english}`}
            className="flex h-11 items-center gap-2 rounded-full border-2 border-white/25 px-3 text-[22px] font-semibold text-white"
          >
            <Languages className="size-5" />
            {meta.native}
          </button>
        )}
        {onOpenDemo && (
          <button
            type="button"
            onClick={onOpenDemo}
            aria-label="Open demo controls"
            className="grid size-11 place-items-center rounded-full border-2 border-white/25 text-white lg:hidden"
          >
            <SlidersHorizontal className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}

function screenKey(s: Screen): string {
  return s.id === "language" ? `language-${s.setup}` : s.id;
}

function ScreenView({ screen }: { screen: Screen }) {
  switch (screen.id) {
    case "splash":
      return <SplashScreen />;
    case "language":
      return <LanguageScreen setup={screen.setup} />;
    case "bank":
      return <BankScreen />;
    case "enrol-finger":
      return <EnrolFingerScreen screen={screen} />;
    case "enrol-voice":
      return <EnrolVoiceScreen screen={screen} />;
    case "home":
      return <HomeScreen />;
    case "talk":
      return <TalkScreen screen={screen} />;
    case "choose":
      return <ChooseScreen screen={screen} />;
    case "scan":
      return <ScanScreen screen={screen} />;
    case "confirm":
      return <ConfirmScreen screen={screen} />;
    case "pay-finger":
      return <PayFingerScreen screen={screen} />;
    case "processing":
      return <ProcessingScreen screen={screen} />;
    case "result":
      return <ResultScreen screen={screen} />;
    case "locked":
      return <LockedScreen />;
  }
}

/** The app itself: status bar, header and the current screen. */
export function PhoneApp({ onOpenDemo }: { onOpenDemo?: () => void }) {
  const { state } = useEngine();
  const splash = state.screen.id === "splash";
  return (
    <div className="phone-ui relative flex h-full w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] lg:pt-0">
      <StatusBar />
      {!splash && <AppHeader onOpenDemo={onOpenDemo} />}
      {splash && onOpenDemo && (
        <button
          type="button"
          onClick={onOpenDemo}
          aria-label="Open demo controls"
          className="absolute right-4 top-12 z-20 grid size-11 place-items-center rounded-full border-2 border-white/25 text-white lg:hidden"
        >
          <SlidersHorizontal className="size-5" />
        </button>
      )}
      <main className="relative min-h-0 flex-1 overflow-y-auto no-scrollbar">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screenKey(state.screen)}
            className="h-full"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <ScreenView screen={state.screen} />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function SideButton({
  side,
  top,
  height,
  label,
  hint,
  onPress,
}: {
  side: "left" | "right";
  top: number;
  height: number;
  label: string;
  hint: string;
  onPress?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={label}
      disabled={!onPress}
      className={cn(
        "group absolute z-10 w-[7px] rounded-sm bg-[#2a2a2a] transition-colors enabled:hover:bg-sun disabled:cursor-default",
        side === "left" ? "-left-[7px]" : "-right-[7px]",
      )}
      style={{ top, height }}
    >
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
          side === "left" ? "right-4" : "left-4",
        )}
      >
        {hint}
      </span>
    </button>
  );
}

/** Desktop: a device frame with working side buttons. It shakes when Sahay vibrates. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  const { engine, state } = useEngine();
  const controls = useAnimationControls();
  const buzz = state.buzz;

  useEffect(() => {
    if (!buzz) return;
    const once = [0, -7, 7, -5, 5, 0];
    const x = buzz.kind === "once" ? once : buzz.kind === "twice" ? [...once, ...once.slice(1)] : [0, -6, 6, -6, 6, -6, 6, -6, 6, -4, 4, 0];
    void controls.start({ x, transition: { duration: buzz.kind === "once" ? 0.28 : buzz.kind === "twice" ? 0.5 : 0.75 } });
  }, [buzz, controls]);

  return (
    <motion.div animate={controls} className="fixed inset-0 z-0 lg:relative lg:inset-auto">
      <div className="relative h-full w-full lg:aspect-[390/830] lg:h-[min(830px,calc(100dvh-3rem))] lg:w-auto lg:rounded-[58px] lg:bg-ink lg:p-[11px] lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] lg:ring-1 lg:ring-black/10">
        <div className="hidden lg:block">
          <SideButton side="left" top={130} height={34} label="Silent switch (decorative)" hint="Silent switch" />
          <SideButton
            side="left"
            top={190}
            height={62}
            label="Volume up: wakes Sahay"
            hint="Volume up wakes Sahay"
            onPress={() => engine.pressMain("Volume Up")}
          />
          <SideButton side="left" top={266} height={62} label="Volume down (decorative)" hint="Volume down" />
          <SideButton
            side="right"
            top={210}
            height={96}
            label="Power key: wakes Sahay"
            hint="Power key wakes Sahay"
            onPress={() => engine.pressMain("the power key")}
          />
        </div>
        <div className="relative h-full w-full overflow-hidden bg-ink lg:rounded-[48px]">
          <div className="absolute left-1/2 top-2.5 z-30 hidden h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-black lg:block" aria-hidden="true" />
          {children}
        </div>
      </div>
    </motion.div>
  );
}
