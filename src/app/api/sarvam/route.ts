// Is Sarvam configured? The browser asks once on load. Without a key the app
// runs in English with the browser's own voice and speech recognition.

import { connection } from "next/server";
import { sarvamConfig } from "@/lib/server/sarvam";

export async function GET() {
  await connection(); // read the key at request time, not at build time
  const { key, ttsModel, sttModel } = sarvamConfig();
  const ready = key.length > 0;
  return Response.json({
    ready,
    tts: ready ? ttsModel : null,
    stt: ready ? sttModel : null,
    message: ready ? null : "Key not set",
  });
}
