"use client";

import { Check, Fingerprint, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { Payee } from "@/lib/sahay/contacts";
import type { FingerStatus } from "@/lib/sahay/engine";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Brand mark: a sun-yellow disc with five voice bars.

export function SahayMark({ size = 40, className }: { size?: number; className?: string }) {
  const bars = [10, 18, 26, 18, 10];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="24" fill="#FFD400" />
      {bars.map((h, i) => (
        <rect key={i} x={11 + i * 6} y={24 - h / 2} width="3.2" height={h} rx="1.6" fill="#0a0a0a" />
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Voice bars: show who is talking without words.

export type BarsMode = "idle" | "listening" | "hearing" | "speaking" | "thinking";

const BAR_COUNT = 11;

export function VoiceBars({ mode, height = 96, className }: { mode: BarsMode; height?: number; className?: string }) {
  const seeds = useMemo(() => Array.from({ length: BAR_COUNT }, (_, i) => 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7))), []);
  return (
    <div className={cn("flex items-center justify-center gap-[6px]", className)} style={{ height }} aria-hidden="true">
      {seeds.map((s, i) => {
        const centre = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / BAR_COUNT;
        let frames: number[];
        let duration: number;
        if (mode === "speaking") {
          frames = [0.25, 0.5 + s * 0.5 * centre, 0.3, 0.8 * centre + 0.2, 0.25];
          duration = 0.9 + (i % 3) * 0.15;
        } else if (mode === "hearing") {
          frames = [0.2, 0.95 * s, 0.35, 0.7 * centre + 0.3 * s, 0.2];
          duration = 0.45 + (i % 4) * 0.08;
        } else if (mode === "listening") {
          frames = [0.12, 0.22 * centre + 0.1, 0.12];
          duration = 1.6 + (i % 3) * 0.2;
        } else if (mode === "thinking") {
          frames = [0.15, 0.45, 0.15];
          duration = 0.8;
        } else {
          frames = [0.08, 0.1, 0.08];
          duration = 2.4;
        }
        return (
          <motion.span
            key={i}
            className={cn(
              "block w-[7px] origin-center rounded-full",
              mode === "speaking" ? "bg-white" : mode === "idle" ? "bg-white/25" : "bg-sun",
            )}
            style={{ height }}
            initial={{ scaleY: 0.1 }}
            animate={{ scaleY: frames }}
            transition={{
              duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: mode === "thinking" ? i * 0.07 : (i % 5) * 0.06,
            }}
          />
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Caption: what Sahay is saying, word by word, mirrored on screen.

export function Caption({
  text,
  id,
  className,
}: {
  text: string | undefined;
  id: number | undefined;
  className?: string;
}) {
  if (!text) return null;
  const words = text.split(/\s+/);
  return (
    <p aria-live="polite" className={cn("font-semibold text-white", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" key={id}>
        {words.map((w, i) => (
          <motion.span
            key={`${id}-${i}`}
            className="inline-block whitespace-pre"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.06, 1.2), duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        ))}
      </span>
    </p>
  );
}

// ---------------------------------------------------------------------------
// Fingerprint sensor (simulated). Large target, scanning sweep, clear result.

export function FingerprintPad({
  status,
  onTouch,
  label,
}: {
  status: FingerStatus;
  onTouch: () => void;
  label: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onTouch}
      aria-label={label}
      disabled={status === "scanning" || status === "ok"}
      className="relative grid size-[230px] place-items-center rounded-full disabled:cursor-default"
      animate={status === "fail" ? { x: [0, -14, 14, -10, 10, -4, 0] } : { x: 0 }}
      transition={{ duration: 0.5 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* outer ring with progress while scanning */}
      <svg className="absolute inset-0" viewBox="0 0 230 230" aria-hidden="true">
        <circle cx="115" cy="115" r="108" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="6" />
        <motion.circle
          cx="115"
          cy="115"
          r="108"
          fill="none"
          stroke={status === "fail" ? "#ffffff" : "#FFD400"}
          strokeWidth="6"
          strokeLinecap="round"
          transform="rotate(-90 115 115)"
          initial={{ pathLength: 0 }}
          animate={{
            pathLength: status === "scanning" ? 1 : status === "ok" || status === "fail" ? 1 : 0,
          }}
          transition={{ duration: status === "scanning" ? 1.1 : 0.3, ease: "easeInOut" }}
        />
      </svg>

      <motion.span
        className={cn(
          "relative grid size-[176px] place-items-center overflow-hidden rounded-full",
          status === "ok" ? "bg-sun" : "bg-ink-3",
        )}
        animate={{ scale: status === "ok" ? [1, 1.08, 1] : 1 }}
        transition={{ duration: 0.4 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {status === "ok" ? (
            <motion.span key="ok" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }}>
              <Check className="size-24 text-ink" strokeWidth={3} />
            </motion.span>
          ) : status === "fail" ? (
            <motion.span key="fail" initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <X className="size-24 text-white" strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span key="fp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Fingerprint className="size-28 text-sun" strokeWidth={1.4} />
            </motion.span>
          )}
        </AnimatePresence>
        {status === "scanning" && (
          <motion.span
            className="absolute inset-x-0 h-[3px] bg-sun"
            initial={{ top: "8%" }}
            animate={{ top: ["8%", "92%", "8%"] }}
            transition={{ duration: 1.1, ease: "easeInOut" }}
          />
        )}
      </motion.span>

      {status === "waiting" && (
        <motion.span
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-sun"
          initial={{ scale: 0.8, opacity: 0.8 }}
          animate={{ scale: 1.18, opacity: 0 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      )}
    </motion.button>
  );
}

// ---------------------------------------------------------------------------

export function Avatar({ payee, size = 64 }: { payee: Payee; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-sun font-bold text-ink"
      style={{ width: size, height: size, fontSize: Math.max(24, size * 0.36) }}
      aria-hidden="true"
    >
      {payee.initials}
    </span>
  );
}

// ---------------------------------------------------------------------------
// QR viewfinder for the mock scan.

function qrCells(seed: number) {
  const cells: boolean[] = [];
  let x = seed;
  for (let i = 0; i < 21 * 21; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    cells.push(x % 3 === 0);
  }
  return cells;
}

export function QRViewfinder({ found }: { found: boolean }) {
  const cells = useMemo(() => qrCells(7), []);
  const finder = (r: number, c: number) =>
    [
      [0, 0],
      [0, 14],
      [14, 0],
    ].some(([fr, fc]) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7);
  const finderOn = (r: number, c: number) => {
    for (const [fr, fc] of [
      [0, 0],
      [0, 14],
      [14, 0],
    ]) {
      if (r >= fr && r < fr + 7 && c >= fc && c < fc + 7) {
        const rr = r - fr;
        const cc = c - fc;
        return rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4);
      }
    }
    return false;
  };
  return (
    <div className="relative size-[250px]" aria-hidden="true">
      {/* corners */}
      {["left-0 top-0 border-l-[6px] border-t-[6px] rounded-tl-3xl", "right-0 top-0 border-r-[6px] border-t-[6px] rounded-tr-3xl", "left-0 bottom-0 border-l-[6px] border-b-[6px] rounded-bl-3xl", "right-0 bottom-0 border-r-[6px] border-b-[6px] rounded-br-3xl"].map((c) => (
        <motion.span
          key={c}
          className={cn("absolute size-14 border-sun", c)}
          animate={found ? { scale: 0.86 } : { scale: [1, 1.04, 1] }}
          transition={found ? { type: "spring", stiffness: 300, damping: 18 } : { duration: 1.4, repeat: Infinity }}
        />
      ))}
      <motion.div
        className="absolute inset-8 grid grid-cols-[repeat(21,1fr)] gap-[1px] rounded-md bg-white p-2"
        initial={{ opacity: 0.25, scale: 0.96 }}
        animate={found ? { opacity: 1, scale: 1 } : { opacity: [0.25, 0.4, 0.25], scale: 0.96 }}
        transition={found ? { duration: 0.3 } : { duration: 1.6, repeat: Infinity }}
      >
        {cells.map((on, i) => {
          const r = Math.floor(i / 21);
          const c = i % 21;
          const dark = finder(r, c) ? finderOn(r, c) : on;
          return <span key={i} className={dark ? "bg-ink" : "bg-white"} />;
        })}
      </motion.div>
      {!found && (
        <motion.span
          className="absolute inset-x-5 h-1 rounded-full bg-sun"
          animate={{ top: ["12%", "86%", "12%"] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <AnimatePresence>
        {found && (
          <motion.span
            className="absolute -right-3 -top-3 grid size-16 place-items-center rounded-full bg-sun"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
          >
            <Check className="size-9 text-ink" strokeWidth={3.2} />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Result marks: a drawn check with rays for success, a cross for failure.

export function ResultMark({ ok }: { ok: boolean }) {
  return (
    <div className="relative grid size-[170px] place-items-center" aria-hidden="true">
      {ok &&
        Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 h-[5px] w-0"
            style={{ transform: `rotate(${i * 30}deg)` }}
          >
            <motion.span
              className="absolute left-0 top-0 h-[5px] w-7 origin-left rounded-full bg-sun"
              initial={{ x: 50, opacity: 0, scaleX: 0.2 }}
              animate={{ x: [50, 80, 96], opacity: [0, 1, 0], scaleX: [0.2, 1, 0.4] }}
              transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
            />
          </span>
        ))}
      <motion.svg
        viewBox="0 0 120 120"
        className="size-[130px]"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={ok ? { scale: 1, opacity: 1 } : { scale: 1, opacity: 1, x: [0, -10, 10, -6, 6, 0] }}
        transition={{ type: "spring", stiffness: 260, damping: 16, x: { duration: 0.5, delay: 0.3 } }}
      >
        <circle cx="60" cy="60" r="56" fill={ok ? "#FFD400" : "#ffffff"} />
        {ok ? (
          <motion.path
            d="M36 62 L53 78 L86 44"
            fill="none"
            stroke="#0a0a0a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.2 }}
          />
        ) : (
          <>
            <motion.path
              d="M42 42 L78 78"
              stroke="#0a0a0a"
              strokeWidth="10"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.25, delay: 0.2 }}
            />
            <motion.path
              d="M78 42 L42 78"
              stroke="#0a0a0a"
              strokeWidth="10"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.25, delay: 0.42 }}
            />
          </>
        )}
      </motion.svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Three-second "are you finished?" bar shown after the last word is heard.

export function EndOfSpeechBar({ since, ms = 3000 }: { since: number | null; ms?: number }) {
  // Remount with key={since} so a new countdown starts empty.
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!since) return;
    const t = setInterval(() => setProgress(Math.min(1, (Date.now() - since) / ms)), 80);
    return () => clearInterval(t);
  }, [since, ms]);
  if (!since) return <div className="h-[6px]" aria-hidden="true" />;
  return (
    <div className="h-[6px] w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
      <div
        className="h-full rounded-full bg-sun transition-[width] duration-100 ease-linear"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
