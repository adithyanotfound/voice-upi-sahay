<p align="center"><img src="public/sahay-mark.svg" width="72" alt="" /></p>

# Sahay

A voice-first UPI payment assistant for blind and low-vision people in India. You pay at a shop counter by talking: Sahay asks how much and to whom, checks your voice, reads the payment back, and only moves on after a clear yes and a fingerprint touch.

This is a working prototype. UPI, the bank, fingerprint and speaker recognition are simulated. **No money moves.**

## Run it

**Docker (one command)**

```bash
docker compose up --build
```

Open http://localhost:3000. No API keys and no `.env` file are needed.

**Without Docker**

```bash
npm install
npm run dev
```

**Vercel:** import the repository and deploy. There are no environment variables to set.

Use **Chrome or Edge** for speech recognition. The microphone works on `localhost` or over HTTPS. If there is no microphone, type into the demo panel or run a test from the Tests tab; the app behaves the same way.

## Try it

1. Tap the phone. Say your language (or tap it). Sahay links a demo bank account, enrols a fingerprint and saves five voice phrases.
2. Wake Sahay: press the big yellow button, click the phone's volume-up or power key, press a hardware Volume Up key, or say "Hey Sahay".
3. Say "Pay two hundred fifty rupees to Ramesh Tea Stall". Say "yes", then touch the fingerprint button.
4. Say "repeat" to hear the receipt. Say "cancel", "ruko" or "venda" at any point to stop. Say "change language" at any time.

Saved contacts: Ramesh Tea Stall, Ramesh Kumar, Meena Didi, Sharma Medicals, Salim Auto. Saying "scan" runs a mock QR scan that finds a merchant after three seconds.

### Demo panel

The panel next to the phone (a drawer on mobile) controls everything that is simulated:

| Control | What it triggers |
| --- | --- |
| Speaker match | Below 90%: "I couldn't recognise you", then a locked session on the second miss |
| Recognition confidence | 85%+ proceeds, 50–85% reads back what was heard, below 50% asks again; three misses end the session |
| Background noise | Louder than the voice (65 dB): "It's noisy. Please move closer and speak again." |
| Fingerprint matches | Off: two failed touches cancel the payment |
| Demo bank approves | Off: "Payment failed. No money was taken." |
| Say it for the user | Types speech into the same pipeline the microphone uses |

### Acceptance tests

The **Tests** tab runs each check from the brief, typing the user's words at the moment Sahay listens, so you can watch and hear the full flow:

| Test | What happens |
| --- | --- |
| Hindi payment with a stuttered amount | "द द दो सौ… उम्म… प प पचास रुपये रमेश टी स्टॉल को भेजो" is cleaned to ₹250, confirmed in Hindi |
| Tamil payment with English numbers | Tamil speech with "two hundred fifty" in English; Sahay replies in Tamil |
| Wrong speaker rejected | Voice match 62%: one retry, then "For your safety I stopped" |
| Amount above ₹10,000 refused | ₹15,000 refused; ₹2,500 accepted with digits read one by one |
| Misheard amount corrected | "No" at confirmation, "Sorry. Please say the amount again.", new amount confirmed |
| Wake by voice and by button | "Hey Sahay" starts one payment, the button starts the next |

Six more runs cover two contacts with the same name, QR scan, unsure hearing, a noisy street, fingerprint failure and long silence.

## How it works

Everything runs in the browser, so there are no keys and no per-request cost.

- **Speech in:** Web Speech API recognition (`hi-IN`, `en-IN`, `ta-IN`, `te-IN`, `kn-IN`, `bn-IN`), continuous with interim results. Speech ends only after 3 seconds of silence, so stutters and pauses are not cut off. 8 seconds of silence gives "I'm still here. Please speak."; a second time ends the session.
- **Understanding** (`src/lib/sahay/nlu.ts`, `numbers.ts`, `translit.ts`): fillers and repeated syllables are removed ("प प पचास" → "पचास", "two two hundred" → "two hundred"). Amounts are read from digits or words in all six languages, mixed freely, including "ढाई सौ", "साढ़े तीन सौ", "আড়াইশো" and Indian shorthand like "two fifty" = 250. If two different amounts are heard, Sahay asks again instead of guessing. Payees are matched through a shared phonetic key, so "ரமேஷ் டீ ஸ்டாலுக்கு" matches Ramesh Tea Stall.
- **Speech out:** browser speech synthesis in the chosen language, slow and calm. Amounts are spoken in words; above ₹1,000 the digits follow one by one. If a device has no voice for the language, Sahay speaks English while the screen stays in the chosen language.
- **Flow** (`src/lib/sahay/engine.ts`): one state machine for setup (S1–S4) and payment (steps 1–8), with tones from Web Audio and vibration where the device supports it.

The ₹10,000 limit is checked just before the confirmation is read, so the user never confirms a payment that cannot go through.

```
src/lib/sahay/       engine, language packs, number words, transliteration, test scenarios
src/components/sahay/ phone screens, phone frame, demo panel
src/components/reactbits/ RotatingText and CountUp from React Bits
```

## If a service gets costly or stops

| Depends on | If it fails or gets expensive |
| --- | --- |
| Browser speech recognition (Google in Chrome, Microsoft in Edge) | Free today. The recogniser sits behind one class (`MicRecognizer`), so it can be swapped for an on-device model or Bhashini without touching the flow. The type box keeps the demo usable. |
| Browser speech synthesis | Falls back to English audio when a language voice is missing; captions always show the full text. |
| UPI, bank, biometrics, speaker recognition | Simulated in this prototype. |

## Stack

Next.js 16, React 19, Tailwind CSS 4, shadcn/ui (Radix), Motion, React Bits, Poppins.
