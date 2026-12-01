"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { CONTACTS } from "@/lib/sahay/contacts";
import { SahayEngine } from "@/lib/sahay/engine";
import { DemoPanel } from "./demo-panel";
import { EngineProvider } from "./engine-context";
import { SahayMark } from "./parts";
import { PhoneApp, PhoneFrame } from "./phone";

function Intro() {
  const tips = [
    {
      title: "Start",
      text: "Tap the phone. Sahay asks for your language, links a demo bank account and saves your voice. Allow the microphone when the browser asks.",
    },
    {
      title: "Wake it",
      text: "Press the yellow button, click the phone's volume-up key, or say “Hey Sahay”.",
    },
    {
      title: "Pay",
      text: "Say something like “Pay two hundred fifty rupees to Ramesh Tea Stall”. Sahay repeats it back and waits for a clear yes.",
    },
    {
      title: "No microphone",
      text: "Type in the demo panel, or run one of the tests. Chrome and Edge give the best speech support.",
    },
  ];
  return (
    <div className="my-auto flex max-w-[440px] flex-col gap-6">
      <div className="flex items-center gap-3">
        <SahayMark size={44} />
        <span className="text-[26px] font-bold tracking-tight">Sahay</span>
      </div>
      <div className="flex flex-col gap-4">
        <motion.h1
          className="text-[40px] font-bold leading-[1.08] tracking-tight 2xl:text-[52px]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Pay at the shop counter with your voice.
        </motion.h1>
        <p className="text-[16px] leading-relaxed text-muted-foreground">
          Sahay is a voice-first UPI assistant for blind and low-vision people in India. With Sarvam AI it listens and
          speaks in Hindi, English, Tamil, Telugu, Kannada and Bengali, including stutters and mixed speech, and confirms
          every payment before money moves. Without a Sarvam key it runs in English on the browser&apos;s own voice.
        </p>
      </div>
      <dl className="flex flex-col gap-3 border-t border-border pt-5">
        {tips.map((t) => (
          <div key={t.title} className="grid grid-cols-[112px_1fr] gap-3">
            <dt className="text-[14px] font-semibold">{t.title}</dt>
            <dd className="text-[14px] leading-relaxed text-muted-foreground">{t.text}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[112px_1fr] gap-3">
          <dt className="text-[14px] font-semibold">Contacts</dt>
          <dd className="text-[14px] leading-relaxed text-muted-foreground">
            {CONTACTS.map((c) => c.names.en).join(", ")}
          </dd>
        </div>
      </dl>
      <p className="w-fit rounded-xl bg-sun px-4 py-2.5 text-[14px] font-semibold text-ink">
        Demo only. Payments, fingerprint and voice match are simulated and no money moves.
      </p>
    </div>
  );
}

export function SahayApp() {
  const [engine] = useState(() => new SahayEngine());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    engine.hydrate();
  }, [engine]);

  // A hardware Volume Up key wakes Sahay where the browser reports it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "AudioVolumeUp" || e.key === "VolumeUp") {
        e.preventDefault();
        engine.pressMain("Volume Up");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [engine]);

  return (
    <EngineProvider engine={engine}>
      <div className="min-h-dvh bg-white lg:grid lg:h-dvh lg:grid-cols-[auto_minmax(320px,420px)] lg:items-center lg:justify-center lg:gap-10 lg:overflow-hidden lg:px-10 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] 2xl:gap-16">
        <aside className="no-scrollbar hidden max-h-dvh justify-end overflow-y-auto py-10 xl:flex">
          <Intro />
        </aside>

        <div className="lg:py-6">
          <PhoneFrame>
            <PhoneApp onOpenDemo={() => setDrawerOpen(true)} />
          </PhoneFrame>
        </div>

        <aside className="hidden py-6 lg:block">
          <div className="flex h-[min(830px,calc(100dvh-3rem))] max-w-[440px] flex-col overflow-hidden rounded-[28px] border border-border bg-white">
            <DemoPanel className="h-full" />
          </div>
        </aside>
      </div>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="h-[86dvh] bg-white data-[vaul-drawer-direction=bottom]:max-h-[86dvh] lg:hidden">
          <DrawerTitle className="sr-only">Demo controls</DrawerTitle>
          <DrawerDescription className="sr-only">Simulate speech, voice match, confidence and noise.</DrawerDescription>
          <DemoPanel className="min-h-0 flex-1" />
        </DrawerContent>
      </Drawer>
    </EngineProvider>
  );
}
