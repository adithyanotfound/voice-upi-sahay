"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { SahayEngine } from "@/lib/sahay/engine";

const EngineContext = createContext<SahayEngine | null>(null);

export function EngineProvider({ engine, children }: { engine: SahayEngine; children: ReactNode }) {
  return <EngineContext.Provider value={engine}>{children}</EngineContext.Provider>;
}

export function useEngine() {
  const engine = useContext(EngineContext);
  if (!engine) throw new Error("useEngine must be used inside EngineProvider");
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  return { engine, state };
}
