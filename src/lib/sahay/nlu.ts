// Turning a raw transcript into meaning: clean up stutters and fillers, then
// find intents (yes / no / cancel / scan / repeat / change language / wake),
// the amount and the payee.

import { CONTACTS, type Payee } from "./contacts";
import { LANGS, type Lang } from "./i18n";
import { CURRENCY, isNumberWord, parseAmount, type AmountResult } from "./numbers";
import { keysMatch, phoneticKey, similarity } from "./translit";

const INDIC_DIGIT_BASES = [0x0966, 0x09e6, 0x0be6, 0x0c66, 0x0ce6];

function asciiDigits(s: string): string {
  return s.replace(/[०-९০-৯௦-௯౦-౯೦-೯]/g, (ch) => {
    const cp = ch.codePointAt(0)!;
    const base = INDIC_DIGIT_BASES.find((b) => cp >= b && cp <= b + 9)!;
    return String(cp - base);
  });
}

export function tokenize(text: string): string[] {
  let s = asciiDigits(text.normalize("NFC").toLowerCase()).replace(/[‌‍]/g, "");
  s = s
    .replace(/₹/g, " ")
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/(\d):(\d)/g, "$1$2")
    .replace(/\/-/g, " ")
    .replace(/(\d)(?=[^\d\s.])/g, "$1 ")
    .replace(/([^\d\s.])(?=\d)/g, "$1 ")
    .replace(/\.(?!\d)|(?<!\d)\./g, " ")
    .replace(/[।॥,!?;:"“”‘’()[\]{}…\-–—_*]/g, " ")
    .replace(/'/g, "");
  return s.split(/\s+/).filter(Boolean);
}

const FILLERS = new Set([
  "um",
  "umm",
  "ummm",
  "uh",
  "uhh",
  "uhm",
  "er",
  "erm",
  "ah",
  "aa",
  "aaa",
  "hmm",
  "hm",
  "mm",
  "mmm",
  "like",
  "matlab",
  "woh",
  "wo",
  "yaani",
  "basically",
  "उम",
  "उम्म",
  "अं",
  "आ",
  "आं",
  "हम्म",
  "मतलब",
  "वो",
  "यानी",
  "அது",
  "வந்து",
  "ம்ம்",
  "அ",
  "అంటే",
  "ఆ",
  "ఉమ్",
  "అదీ",
  "ಅಂದ್ರೆ",
  "ಅದು",
  "ಅ",
  "মানে",
  "ইয়ে",
  "উম",
  "আ",
]);

function isKnownWord(t: string): boolean {
  return isNumberWord(t) || ALL_KNOWN.has(t);
}

/**
 * Remove fillers, repeated syllables ("प प पचास"), repeated words
 * ("two two hundred") and restarted phrases ("two hundred, two hundred fifty").
 */
export function cleanStutter(tokens: string[]): string[] {
  let out = tokens.filter((t) => !FILLERS.has(t) && !/^(u+m+|h+m+|a+h+|e+r+m*)$/.test(t));
  let changed = true;
  while (changed) {
    changed = false;
    const next: string[] = [];
    for (let i = 0; i < out.length; i++) {
      const t = out[i];
      const n = out[i + 1];
      if (n !== undefined) {
        if (t === n) {
          changed = true;
          continue;
        }
        const digitFragment = /^\d+$/.test(t) && /^\d+$/.test(n) && n.length > t.length && n.startsWith(t);
        const wordFragment = !/^\d/.test(t) && n.length > t.length && n.startsWith(t) && !isKnownWord(t);
        if (digitFragment || wordFragment) {
          changed = true;
          continue;
        }
      }
      next.push(t);
    }
    // restarted phrases of 2–4 words
    for (let size = 4; size >= 2; size--) {
      for (let i = 0; i + size * 2 <= next.length; i++) {
        const a = next.slice(i, i + size).join(" ");
        const b = next.slice(i + size, i + size * 2).join(" ");
        if (a === b) {
          next.splice(i, size);
          changed = true;
        }
      }
    }
    // a phrase restarted with more words: "two hundred two hundred fifty"
    out = next;
  }
  return out;
}

export function understand(text: string): string[] {
  return cleanStutter(tokenize(text));
}

// ---------------------------------------------------------------------------
// Intent word lists

const YES = [
  "yes",
  "yeah",
  "yep",
  "yup",
  "yess",
  "haan",
  "han",
  "haa",
  "haanji",
  "ji",
  "jee",
  "ok",
  "okay",
  "okey",
  "sure",
  "correct",
  "right",
  "theek",
  "thik",
  "confirm",
  "sahi",
  "हाँ",
  "हां",
  "हा",
  "हाँजी",
  "जी",
  "ठीक",
  "सही",
  "ओके",
  "यस",
  "ஆமாம்",
  "ஆம்",
  "சரி",
  "ஓகே",
  "எஸ்",
  "ஆமா",
  "అవును",
  "సరే",
  "ఔను",
  "ఓకే",
  "ఎస్",
  "ಹೌದು",
  "ಸರಿ",
  "ಓಕೆ",
  "ಯೆಸ್",
  "হ্যাঁ",
  "হ্যা",
  "হাঁ",
  "ঠিক",
  "ওকে",
  "ইয়েস",
];
const NO = [
  "no",
  "nope",
  "nah",
  "nahi",
  "nahin",
  "na",
  "galat",
  "wrong",
  "incorrect",
  "not",
  "नहीं",
  "नही",
  "ना",
  "न",
  "गलत",
  "ग़लत",
  "नो",
  "இல்லை",
  "இல்ல",
  "தவறு",
  "நோ",
  "లేదు",
  "కాదు",
  "తప్పు",
  "నో",
  "ಇಲ್ಲ",
  "ತಪ್ಪು",
  "ನೋ",
  "না",
  "নাহ",
  "ভুল",
  "নো",
];
const UNSURE_PHRASES = [
  "maybe",
  "perhaps",
  "not sure",
  "dont know",
  "don't know",
  "i dont know",
  "shayad",
  "pata nahi",
  "pata nahin",
  "शायद",
  "पता नहीं",
  "पता नही",
  "मालूम नहीं",
  "தெரியல",
  "தெரியவில்லை",
  "இருக்கலாம்",
  "ఏమో",
  "తెలియదు",
  "ಗೊತ್ತಿಲ್ಲ",
  "ಇರಬಹುದು",
  "জানি না",
  "হয়তো",
  "হয়ত",
];
const CANCEL = [
  "cancel",
  "stop",
  "ruko",
  "rukho",
  "ruk",
  "venda",
  "vendam",
  "abort",
  "रुको",
  "रुकिए",
  "रुक",
  "रद्द",
  "कैंसल",
  "कैन्सल",
  "बंद",
  "வேண்டா",
  "வேண்டாம்",
  "நிறுத்து",
  "நிறுத்துங்கள்",
  "ரத்து",
  "கேன்சல்",
  "ఆపు",
  "ఆపండి",
  "వద్దు",
  "రద్దు",
  "క్యాన్సల్",
  "ಬೇಡ",
  "ನಿಲ್ಲಿಸು",
  "ನಿಲ್ಲಿಸಿ",
  "ರದ್ದು",
  "ಕ್ಯಾನ್ಸಲ್",
  "থামো",
  "থামুন",
  "বাতিল",
  "ক্যানসেল",
  "ক্যান্সেল",
];
const REPEAT = [
  "repeat",
  "again",
  "dobara",
  "dubara",
  "phir",
  "दोबारा",
  "दुबारा",
  "फिर",
  "रिपीट",
  "மீண்டும்",
  "திரும்ப",
  "ரிப்பீட்",
  "మళ్ళీ",
  "మళ్లీ",
  "రిపీట్",
  "ಮತ್ತೆ",
  "ರಿಪೀಟ್",
  "আবার",
  "রিপিট",
];
const SCAN = ["scan", "qr", "स्कैन", "क्यूआर", "ஸ்கேன்", "స్కాన్", "ಸ್ಕ್ಯಾನ್", "স্ক্যান"];
const LANGUAGE_WORDS = ["language", "bhasha", "भाषा", "लैंग्वेज", "மொழி", "மொழியை", "லாங்குவேஜ்", "భాష", "ಭಾಷೆ", "ভাষা"];
const CHANGE_WORDS = [
  "change",
  "badlo",
  "badal",
  "badliye",
  "बदलो",
  "बदलें",
  "बदलिए",
  "बदल",
  "चेंज",
  "மாற்று",
  "மாற்றுங்கள்",
  "மாத்து",
  "சேஞ்ச்",
  "మార్చు",
  "మార్చండి",
  "ఛేంజ్",
  "ಬದಲಿಸು",
  "ಬದಲಿಸಿ",
  "ಬದಲಾಯಿಸು",
  "ಚೇಂಜ್",
  "বদলাও",
  "বদলান",
  "পরিবর্তন",
  "চেঞ্জ",
];
const FIRST = ["first", "pehla", "pahla", "पहला", "पहले", "முதல்", "முதலாவது", "మొదటి", "ಮೊದಲ", "ಮೊದಲನೆಯ", "প্রথম"];
const SECOND = ["second", "doosra", "dusra", "दूसरा", "दूसरे", "இரண்டாவது", "రెండవ", "రెండో", "ಎರಡನೇ", "দ্বিতীয়"];

const ALL_KNOWN = new Set([...YES, ...NO, ...CANCEL, ...REPEAT, ...SCAN, ...FIRST, ...SECOND]);

const hasAny = (tokens: string[], list: string[]) => tokens.some((t) => list.includes(t));

export function isCancel(tokens: string[]): boolean {
  return hasAny(tokens, CANCEL) || tokens.some((t) => keysMatch(phoneticKey(t), "kansel", 0.8));
}

export function isRepeat(tokens: string[]): boolean {
  return hasAny(tokens, REPEAT);
}

export function isScan(tokens: string[]): boolean {
  return hasAny(tokens, SCAN) || tokens.some((t) => phoneticKey(t) === "skan" || phoneticKey(t) === "sken");
}

export function isChangeLanguage(tokens: string[]): boolean {
  const joined = tokens.join(" ");
  const lang = LANGUAGE_WORDS.some((w) => joined.includes(w));
  const change = CHANGE_WORDS.some((w) => joined.includes(w));
  return lang && change;
}

export type YesNo = "yes" | "no" | "unsure";

/** Only a clear yes counts. Mixed or hedged answers are "unsure". */
export function classifyYesNo(tokens: string[]): YesNo {
  const joined = ` ${tokens.join(" ")} `;
  if (UNSURE_PHRASES.some((p) => joined.includes(` ${p} `))) return "unsure";
  const yes = tokens.some((t) => YES.includes(t) || /^h+a+n*$/.test(t) || /^y+e+s+$/.test(t));
  const no = tokens.some((t) => NO.includes(t) || /^n+o+$/.test(t));
  if (yes && !no) return "yes";
  if (no && !yes) return "no";
  return "unsure";
}

const LANGUAGE_NAMES: Record<Lang, string[]> = {
  hi: ["hindi", "हिंदी", "हिन्दी", "ஹிந்தி", "இந்தி", "హిందీ", "ಹಿಂದಿ", "হিন্দি"],
  en: [
    "english",
    "angrezi",
    "अंग्रेज़ी",
    "अंग्रेजी",
    "इंग्लिश",
    "ஆங்கிலம்",
    "இங்கிலீஷ்",
    "ఇంగ్లీష్",
    "ఆంగ్లం",
    "ಇಂಗ್ಲಿಷ್",
    "ಆಂಗ್ಲ",
    "ইংরেজি",
    "ইংলিশ",
  ],
  ta: ["tamil", "तमिल", "தமிழ்", "தமிழ", "తమిళం", "ತಮಿಳು", "তামিল"],
  te: ["telugu", "तेलुगु", "तेलगु", "தெலுங்கு", "తెలుగు", "ತೆಲುಗು", "তেলুগু"],
  kn: ["kannada", "कन्नड़", "कन्नड", "கன்னடம்", "కన్నడ", "ಕನ್ನಡ", "কন্নড়", "কানাড়া"],
  bn: ["bengali", "bangla", "bengal", "बंगाली", "बांग्ला", "வங்காளம்", "பெங்காலி", "బెంగాలీ", "ಬಂಗಾಳಿ", "বাংলা", "বাঙালি"],
};

export function detectLanguage(tokens: string[]): Lang | null {
  for (const l of LANGS) {
    const names = LANGUAGE_NAMES[l.code];
    if (tokens.some((t) => names.includes(t))) return l.code;
  }
  // fuzzy, for accents: "tamizh", "bangala"
  for (const l of LANGS) {
    const keys = LANGUAGE_NAMES[l.code].map(phoneticKey);
    if (tokens.some((t) => keys.some((k) => keysMatch(phoneticKey(t), k, 0.75)))) return l.code;
  }
  return null;
}

/** Wake phrase: "Hey Sahay" in any script, tolerant of how recognisers spell it. */
export function isWakePhrase(text: string): boolean {
  const lower = text.toLowerCase();
  if (/(sahay|sahai|sahaay|sahaai|sahaye|say hi|sa hai|सहाय|सहाई|सहायक|சகாய்|சஹாய்|సహాయ్|ಸಹಾಯ್|সহায়)/.test(lower)) {
    // but "सहायता"/"sahayata" means "help" in general speech
    if (/(सहायता|sahayata|సహాయం|ಸಹಾಯ\s|সাহায্য)/.test(lower) && !/(hey|hi|हे|ஹே|హే|ಹೇ|হে)/.test(lower)) return false;
    return true;
  }
  return tokenize(text).some((t) => similarity(phoneticKey(t), "sahay") >= 0.8);
}

// ---------------------------------------------------------------------------
// Payee matching

const STOPWORDS = new Set([
  "pay",
  "send",
  "transfer",
  "give",
  "to",
  "for",
  "the",
  "please",
  "and",
  "of",
  "i",
  "want",
  "money",
  "now",
  "bhejo",
  "bhej",
  "bhejna",
  "bhejiye",
  "de",
  "dedo",
  "do",
  "karo",
  "kar",
  "ko",
  "ke",
  "ka",
  "ki",
  "paise",
  "paisa",
  "ji",
  "को",
  "के",
  "का",
  "की",
  "भेजो",
  "भेज",
  "भेजें",
  "भेजिए",
  "भेजना",
  "दो",
  "दे",
  "दीजिए",
  "दें",
  "करो",
  "कर",
  "पैसे",
  "पैसा",
  "जी",
  "और",
  "है",
  "அனுப்பு",
  "அனுப்புங்கள்",
  "அனுப்புங்க",
  "கொடு",
  "கொடுங்கள்",
  "பணம்",
  "க்கு",
  "கு",
  "పంపు",
  "పంపండి",
  "ఇవ్వు",
  "ఇవ్వండి",
  "డబ్బు",
  "కి",
  "కు",
  "ಕಳುಹಿಸು",
  "ಕಳುಹಿಸಿ",
  "ಕಳಿಸು",
  "ಕೊಡು",
  "ಕೊಡಿ",
  "ಹಣ",
  "ಗೆ",
  "পাঠাও",
  "পাঠান",
  "দাও",
  "দিন",
  "কে",
  "টাকা",
  ...CURRENCY,
]);

export type PayeeMatch =
  { kind: "one"; payee: Payee } | { kind: "many"; payees: Payee[] } | { kind: "none"; leftover: string[] };

const CONTACT_KEYS = CONTACTS.map((c) => {
  const words = c.words.map((variants) => [...new Set(variants.map(phoneticKey))]);
  // Recognisers sometimes join two words ("टीस्टॉल" for "टी स्टॉल"), so also
  // match neighbouring words written as one.
  const joined = words.slice(0, -1).map((first, i) => ({
    at: i,
    keys: [...new Set(first.flatMap((a) => words[i + 1].map((b) => phoneticKey(a + b))))],
  }));
  return { contact: c, words, joined };
});

/** For each contact: which of its words were heard, and which spoken tokens were used. */
function scoreContacts(tokens: string[], pool: typeof CONTACT_KEYS) {
  const tokenKeys = tokens.map(phoneticKey);
  return pool.map(({ contact, words, joined }) => {
    const usedTokens = new Set<number>();
    const matchedWords = new Set<number>();
    for (const pair of joined) {
      const single = (k: string) => [pair.at, pair.at + 1].some((wi) => words[wi].some((v) => keysMatch(k, v)));
      const idx = tokenKeys.findIndex(
        (k, i) => !usedTokens.has(i) && k.length > 4 && !single(k) && pair.keys.some((v) => keysMatch(k, v, 0.8)),
      );
      if (idx >= 0) {
        usedTokens.add(idx);
        matchedWords.add(pair.at).add(pair.at + 1);
      }
    }
    words.forEach((variants, wi) => {
      if (matchedWords.has(wi)) return;
      const idx = tokenKeys.findIndex((k, i) => !usedTokens.has(i) && variants.some((v) => keysMatch(k, v)));
      if (idx >= 0) {
        usedTokens.add(idx);
        matchedWords.add(wi);
      }
    });
    return { contact, hits: matchedWords.size, matchedWords, usedTokens };
  });
}

export function matchPayee(tokens: string[], skip: Set<number> = new Set()): PayeeMatch {
  const candidates = tokens.filter((t, i) => !skip.has(i) && !STOPWORDS.has(t) && !isNumberWord(t));
  const scored = scoreContacts(candidates, CONTACT_KEYS).filter((s) => s.hits > 0);
  if (!scored.length) {
    return { kind: "none", leftover: candidates.filter((t) => !ALL_KNOWN.has(t) && !FILLERS.has(t)) };
  }
  const best = Math.max(...scored.map((s) => s.hits));
  const top = scored.filter((s) => s.hits === best);
  if (top.length === 1) return { kind: "one", payee: top[0].contact };
  return { kind: "many", payees: top.map((s) => s.contact) };
}

/** Pick one of the offered payees from an answer like "tea stall", "Kumar" or "the first one". */
export function pickFrom(tokens: string[], options: Payee[]): Payee | null {
  if (hasAny(tokens, FIRST)) return options[0] ?? null;
  if (hasAny(tokens, SECOND)) return options[1] ?? null;
  const pool = CONTACT_KEYS.filter((c) => options.some((o) => o.id === c.contact.id));
  // Words shared by every option (the "Ramesh" in both) do not help choose.
  const scored = scoreContacts(tokens, pool).map((s) => {
    const shared = (wi: number) => options.every((o) => o.words.some((w) => w[0] === s.contact.words[wi][0]));
    const ownHits = [...s.matchedWords].filter((wi) => !shared(wi)).length;
    return { contact: s.contact, ownHits };
  });
  const best = Math.max(0, ...scored.map((s) => s.ownHits));
  if (best === 0) return null;
  const top = scored.filter((s) => s.ownHits === best);
  return top.length === 1 ? top[0].contact : null;
}

// ---------------------------------------------------------------------------

export interface RequestParse {
  tokens: string[];
  amount: AmountResult;
  payee: PayeeMatch;
  scan: boolean;
}

export function parseRequest(text: string): RequestParse {
  const tokens = understand(text);
  const amount = parseAmount(tokens);
  const skip = amount.status === "none" ? new Set<number>() : amount.numberTokens;
  return { tokens, amount, payee: matchPayee(tokens, skip), scan: isScan(tokens) };
}
