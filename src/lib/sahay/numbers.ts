// Amounts: spoken words → number (any of the six languages, mixed freely),
// and number → words in the user's language.

import type { Lang } from "./i18n";
import { hasIndic, keysMatch, phoneticKey } from "./translit";

// ---------------------------------------------------------------------------
// Number → words

const EN_ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

const HI_0_99 = (
  "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस " +
  "बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस " +
  "छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस " +
  "उनचास पचास इक्यावन बावन तिरेपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरेसठ चौंसठ " +
  "पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर " +
  "उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे " +
  "तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे"
).split(" ");

const BN_0_99 = (
  "শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চোদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ " +
  "কুড়ি একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ " +
  "পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ " +
  "ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন " +
  "আটান্ন ঊনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর " +
  "একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি একাশি বিরাশি তিরাশি " +
  "চুরাশি পঁচাশি ছিয়াশি সাতাশি অষ্টআশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই " +
  "ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই"
).split(" ");
const BN_HUNDREDS = ["", "একশো", "দুশো", "তিনশো", "চারশো", "পাঁচশো", "ছশো", "সাতশো", "আটশো", "নশো"];

const TA_0_19 = [
  "பூஜ்ஜியம்", "ஒன்று", "இரண்டு", "மூன்று", "நான்கு", "ஐந்து", "ஆறு", "ஏழு", "எட்டு", "ஒன்பது", "பத்து",
  "பதினொன்று", "பன்னிரண்டு", "பதின்மூன்று", "பதினான்கு", "பதினைந்து", "பதினாறு", "பதினேழு", "பதினெட்டு", "பத்தொன்பது",
];
const TA_TENS = ["", "பத்து", "இருபது", "முப்பது", "நாற்பது", "ஐம்பது", "அறுபது", "எழுபது", "எண்பது", "தொண்ணூறு"];
const TA_TENS_JOIN = ["", "", "இருபத்து", "முப்பத்து", "நாற்பத்து", "ஐம்பத்து", "அறுபத்து", "எழுபத்து", "எண்பத்து", "தொண்ணூற்று"];
const TA_HUNDREDS = ["", "நூறு", "இருநூறு", "முந்நூறு", "நானூறு", "ஐநூறு", "அறுநூறு", "எழுநூறு", "எண்ணூறு", "தொள்ளாயிரம்"];
const TA_HUNDREDS_JOIN = ["", "நூற்று", "இருநூற்று", "முந்நூற்று", "நானூற்று", "ஐநூற்று", "அறுநூற்று", "எழுநூற்று", "எண்ணூற்று", "தொள்ளாயிரத்து"];
const TA_THOUSANDS = ["", "ஆயிரம்", "இரண்டாயிரம்", "மூவாயிரம்", "நான்காயிரம்", "ஐயாயிரம்", "ஆறாயிரம்", "ஏழாயிரம்", "எட்டாயிரம்", "ஒன்பதாயிரம்", "பத்தாயிரம்"];

const TE_0_19 = [
  "సున్నా", "ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు", "ఆరు", "ఏడు", "ఎనిమిది", "తొమ్మిది", "పది",
  "పదకొండు", "పన్నెండు", "పదమూడు", "పద్నాలుగు", "పదిహేను", "పదహారు", "పదిహేడు", "పద్దెనిమిది", "పందొమ్మిది",
];
const TE_TENS = ["", "పది", "ఇరవై", "ముప్పై", "నలభై", "యాభై", "అరవై", "డెబ్బై", "ఎనభై", "తొంభై"];

const KN_0_19 = [
  "ಸೊನ್ನೆ", "ಒಂದು", "ಎರಡು", "ಮೂರು", "ನಾಲ್ಕು", "ಐದು", "ಆರು", "ಏಳು", "ಎಂಟು", "ಒಂಬತ್ತು", "ಹತ್ತು",
  "ಹನ್ನೊಂದು", "ಹನ್ನೆರಡು", "ಹದಿಮೂರು", "ಹದಿನಾಲ್ಕು", "ಹದಿನೈದು", "ಹದಿನಾರು", "ಹದಿನೇಳು", "ಹದಿನೆಂಟು", "ಹತ್ತೊಂಬತ್ತು",
];
const KN_TENS = ["", "ಹತ್ತು", "ಇಪ್ಪತ್ತು", "ಮೂವತ್ತು", "ನಲವತ್ತು", "ಐವತ್ತು", "ಅರವತ್ತು", "ಎಪ್ಪತ್ತು", "ಎಂಬತ್ತು", "ತೊಂಬತ್ತು"];
const KN_HUNDREDS = ["", "ನೂರು", "ಇನ್ನೂರು", "ಮುನ್ನೂರು", "ನಾನೂರು", "ಐನೂರು", "ಆರುನೂರು", "ಏಳುನೂರು", "ಎಂಟುನೂರು", "ಒಂಬೈನೂರು"];

const DIGIT_WORDS: Record<Lang, string[]> = {
  en: EN_ONES.slice(0, 10),
  hi: HI_0_99.slice(0, 10),
  bn: BN_0_99.slice(0, 10),
  ta: TA_0_19.slice(0, 10),
  te: TE_0_19.slice(0, 10),
  kn: KN_0_19.slice(0, 10),
};

const RUPEES: Record<Lang, string> = {
  en: "rupees", hi: "रुपये", ta: "ரூபாய்", te: "రూపాయలు", kn: "ರೂಪಾಯಿ", bn: "টাকা",
};

function joinWords(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

function en99(n: number): string {
  return n < 20 ? EN_ONES[n] : joinWords(EN_TENS[Math.floor(n / 10)], n % 10 > 0 && EN_ONES[n % 10]);
}
function en999(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return joinWords(h > 0 && `${EN_ONES[h]} hundred`, (r > 0 || h === 0) && en99(r));
}

function ta99(n: number): string {
  if (n < 20) return TA_0_19[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u === 0 ? TA_TENS[t] : `${TA_TENS_JOIN[t]} ${TA_0_19[u]}`;
}
function ta999(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return ta99(r);
  return r === 0 ? TA_HUNDREDS[h] : `${TA_HUNDREDS_JOIN[h]} ${ta99(r)}`;
}

function te99(n: number): string {
  if (n < 20) return TE_0_19[n];
  const u = n % 10;
  return joinWords(TE_TENS[Math.floor(n / 10)], u > 0 && TE_0_19[u]);
}
function te999(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return te99(r);
  if (h === 1) return r === 0 ? "వంద" : `నూట ${te99(r)}`;
  return r === 0 ? `${TE_0_19[h]} వందలు` : `${TE_0_19[h]} వందల ${te99(r)}`;
}

function kn99(n: number): string {
  if (n < 20) return KN_0_19[n];
  const u = n % 10;
  return joinWords(KN_TENS[Math.floor(n / 10)], u > 0 && KN_0_19[u]);
}
function kn999(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return kn99(r);
  // joined form drops the final vowel sign: ಇನ್ನೂರು → ಇನ್ನೂರ
  return r === 0 ? KN_HUNDREDS[h] : `${KN_HUNDREDS[h].replace(/ು$/, "")} ${kn99(r)}`;
}

/** Whole rupees to words, Indian system (thousand, lakh). */
export function numberToWords(n: number, lang: Lang): string {
  n = Math.floor(Math.abs(n));
  const lakh = Math.floor(n / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  switch (lang) {
    case "en":
      if (n === 0) return "zero";
      return joinWords(
        lakh > 0 && `${en99(lakh)} lakh`,
        thousand > 0 && `${en99(thousand)} thousand`,
        rest > 0 && en999(rest),
      );
    case "hi": {
      if (n === 0) return HI_0_99[0];
      const h = Math.floor(rest / 100);
      const r = rest % 100;
      return joinWords(
        lakh > 0 && `${HI_0_99[lakh]} लाख`,
        thousand > 0 && `${HI_0_99[thousand]} हज़ार`,
        h > 0 && `${HI_0_99[h]} सौ`,
        r > 0 && HI_0_99[r],
      );
    }
    case "bn": {
      if (n === 0) return BN_0_99[0];
      const h = Math.floor(rest / 100);
      const r = rest % 100;
      return joinWords(
        lakh > 0 && `${BN_0_99[lakh]} লাখ`,
        thousand > 0 && `${BN_0_99[thousand]} হাজার`,
        h > 0 && BN_HUNDREDS[h],
        r > 0 && BN_0_99[r],
      );
    }
    case "ta": {
      if (n === 0) return TA_0_19[0];
      const parts: string[] = [];
      const lowAfterLakh = n % 100000 > 0;
      if (lakh > 0) parts.push(`${ta99(lakh)} ${lowAfterLakh ? "லட்சத்து" : "லட்சம்"}`);
      if (thousand > 0) {
        let w = thousand <= 10 ? TA_THOUSANDS[thousand] : `${ta99(thousand)} ஆயிரம்`;
        if (rest > 0) w = w.replace(/ம்$/, "த்து");
        parts.push(w);
      }
      if (rest > 0) parts.push(ta999(rest));
      return parts.join(" ");
    }
    case "te": {
      if (n === 0) return TE_0_19[0];
      const parts: string[] = [];
      const lowAfterLakh = n % 100000 > 0;
      if (lakh > 0) parts.push(lakh === 1 ? "ఒక లక్ష" : `${te99(lakh)} ${lowAfterLakh ? "లక్షల" : "లక్షలు"}`);
      if (thousand > 0) {
        parts.push(thousand === 1 ? "వెయ్యి" : `${te99(thousand)} ${rest > 0 ? "వేల" : "వేలు"}`);
      }
      if (rest > 0) parts.push(te999(rest));
      return parts.join(" ");
    }
    case "kn": {
      if (n === 0) return KN_0_19[0];
      const parts: string[] = [];
      if (lakh > 0) parts.push(`${kn99(lakh)} ಲಕ್ಷ`);
      if (thousand > 0) {
        const base = thousand === 1 ? "ಸಾವಿರ" : `${kn99(thousand)} ಸಾವಿರ`;
        parts.push(rest > 0 ? `${base}ದ` : base);
      }
      if (rest > 0) parts.push(kn999(rest));
      return parts.join(" ");
    }
  }
}

export function digitsToWords(n: number | string, lang: Lang): string {
  return (typeof n === "string" ? n.replace(/\D/g, "") : String(Math.floor(n)))
    .split("")
    .map((d) => DIGIT_WORDS[lang][Number(d)])
    .join(", ");
}

/** "two hundred fifty rupees"; above ₹1,000 the digits follow one by one. */
export function amountPhrase(n: number, lang: Lang): string {
  const words = `${numberToWords(n, lang)} ${RUPEES[lang]}`;
  return n > 1000 ? `${words}, ${digitsToWords(n, lang)},` : words;
}

/** Plain words without the digit read-out, for on-screen captions under the amount. */
export function amountWords(n: number, lang: Lang): string {
  return `${numberToWords(n, lang)} ${RUPEES[lang]}`;
}

export function formatINR(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

// ---------------------------------------------------------------------------
// Words → number

type NumTok =
  | { kind: "num"; v: number; unit?: number; weak?: boolean; multOnly?: boolean }
  | { kind: "mult"; v: number }
  | { kind: "mod"; v: number };

const DICT = new Map<string, NumTok>();
const add = (words: string | string[], tok: NumTok) => {
  for (const w of Array.isArray(words) ? words : words.split(" ")) DICT.set(w, tok);
};
const num = (v: number, unit?: number): NumTok => ({ kind: "num", v, unit });
const weak = (v: number): NumTok => ({ kind: "num", v, weak: true });

// English
EN_ONES.forEach((w, i) => add(w, num(i)));
EN_TENS.forEach((w, i) => w && add(w, num(i * 10)));
add("hundred hundreds", { kind: "mult", v: 100 });
add("thousand thousands", { kind: "mult", v: 1000 });
add("lakh lakhs lac lacs laakh", { kind: "mult", v: 100000 });
add("a an", { kind: "num", v: 1, weak: true, multOnly: true }); // "a hundred"

// Hindi (Devanagari) and common spelling variants
HI_0_99.forEach((w, i) => add(w, num(i)));
// "दो" is also the verb "give" ("पैसे दो"), so single words stay weak
add("एक", weak(1));
add("दो", weak(2));
add("पांच", num(5));
add("छः छे छै", num(6));
add("सौ सो", { kind: "mult", v: 100 });
add("हज़ार हजार", { kind: "mult", v: 1000 });
add("लाख", { kind: "mult", v: 100000 });
add("ढाई", num(2.5));
add("डेढ़ डेढ", num(1.5));
add("साढ़े साढे", { kind: "mod", v: 0.5 });
add("सवा", { kind: "mod", v: 0.25 });
add("पौने", { kind: "mod", v: -0.25 });

// Hindi typed or recognised in Latin letters (Hinglish)
add("ek", weak(1));
add("do", weak(2));
add("teen", weak(3));
add("char chaar", weak(4));
add("paanch panch", num(5));
add("chhe chhah chhah", num(6));
add("saat", weak(7));
add("aath", num(8));
add("nau", weak(9));
add("das", weak(10));
add("gyarah gyara", num(11));
add("barah", num(12));
add("pandrah pandra", num(15));
add("bees", weak(20));
add("pachees pachchis pachis", num(25));
add("tees", weak(30));
add("chalees chalis chaalis", num(40));
add("pachaas pachas", num(50));
add("sattar", num(70));
add("assi", num(80));
add("nabbe", num(90));
add("sau", { kind: "mult", v: 100 });
add("hazaar hazar hajar hazaar", { kind: "mult", v: 1000 });
add("dhai dhaai", num(2.5));
add("dedh derh", num(1.5));
add("sadhe saadhe saade", { kind: "mod", v: 0.5 });
add("sawa sava", { kind: "mod", v: 0.25 });
add("paune", { kind: "mod", v: -0.25 });

// Bengali
BN_0_99.forEach((w, i) => add(w, num(i)));
add("বিশ", num(20));
BN_HUNDREDS.forEach((w, i) => w && add([w, w.replace("শো", "শ")], num(i * 100, 100)));
add("শো শ শত", { kind: "mult", v: 100 });
add("হাজার", { kind: "mult", v: 1000 });
add("লাখ", { kind: "mult", v: 100000 });
add("আড়াইশো আড়াইশ", num(250, 100));
add("দেড়শো দেড়শ", num(150, 100));
add("আড়াই", num(2.5));
add("দেড়", num(1.5));
add("সাড়ে", { kind: "mod", v: 0.5 });

// Tamil
TA_0_19.forEach((w, i) => add(w, num(i)));
TA_TENS.forEach((w, i) => w && add(w, num(i * 10)));
TA_TENS_JOIN.forEach((w, i) => w && add(w, num(i * 10)));
add("இருபத்தி", num(20));
TA_HUNDREDS.forEach((w, i) => w && add(w, num(i * 100, 100)));
TA_HUNDREDS_JOIN.forEach((w, i) => w && add(w, num(i * 100, 100)));
TA_THOUSANDS.forEach((w, i) => {
  if (!w) return;
  add(w, num(i * 1000, 1000));
  add(w.replace(/ம்$/, "த்து"), num(i * 1000, 1000));
});
add("ஆயிரம்", { kind: "mult", v: 1000 });
add("லட்சம் லட்சத்து", { kind: "mult", v: 100000 });
add("நாலு", num(4));

// Telugu
TE_0_19.forEach((w, i) => add(w, num(i)));
TE_TENS.forEach((w, i) => w && add(w, num(i * 10)));
add("వంద వందలు వందల", { kind: "mult", v: 100 });
add("నూట", num(100, 100));
add("వెయ్యి వేలు వేల", { kind: "mult", v: 1000 });
add("లక్ష లక్షలు లక్షల", { kind: "mult", v: 100000 });
add("ఒక", weak(1));

// Kannada
KN_0_19.forEach((w, i) => add(w, num(i)));
KN_TENS.forEach((w, i) => w && add(w, num(i * 10)));
KN_HUNDREDS.forEach((w, i) => {
  if (!w) return;
  add(w, num(i * 100, 100));
  add(w.replace(/ು$/, ""), num(i * 100, 100));
});
add("ಸಾವಿರ ಸಾವಿರದ", { kind: "mult", v: 1000 });
add("ಲಕ್ಷ", { kind: "mult", v: 100000 });

// English number words spoken inside Indic speech and written in that script
// ("டூ ஹண்ட்ரட் ஃபிஃப்டி"). Matched by phonetic key, only for Indic tokens.
const EN_PHONETIC: [string[], NumTok][] = [
  [["van", "wan", "one"], num(1)],
  [["tu", "too"], num(2)],
  [["thri", "tri", "three"], num(3)],
  [["for", "phor", "foor"], num(4)],
  [["faiv", "phaiv", "five"], num(5)],
  [["siks", "six"], num(6)],
  [["seven", "sevan"], num(7)],
  [["eit", "et", "eight"], num(8)],
  [["nain", "nine"], num(9)],
  [["ten", "tain"], num(10)],
  [["twenti", "tventi", "tvanti"], num(20)],
  [["tharti", "thurti", "terti"], num(30)],
  [["forti", "phorti"], num(40)],
  [["fifti", "phiphti"], num(50)],
  [["siksti"], num(60)],
  [["seventi", "sevanti"], num(70)],
  [["eiti", "eti"], num(80)],
  [["nainti"], num(90)],
  [["handred", "hundred", "hantrat", "handrad"], { kind: "mult", v: 100 }],
  [["thousand", "tausand", "thausand", "tavusant", "thauzand"], { kind: "mult", v: 1000 }],
];
const EN_PHONETIC_KEYS = EN_PHONETIC.map(([words, tok]) => ({
  keys: words.map((w) => phoneticKey(w)),
  tok,
}));

function phoneticNumber(token: string): NumTok | null {
  const key = phoneticKey(token);
  for (const entry of EN_PHONETIC_KEYS) {
    for (const k of entry.keys) {
      if (key === k || (key.length >= 5 && k.length >= 5 && keysMatch(key, k, 0.8))) return entry.tok;
    }
  }
  return null;
}

/** Is this token a number word, digit string or multiplier in any language? */
export function lookupNumber(token: string): NumTok | null {
  if (/^\d+(\.\d+)?$/.test(token)) return num(Number(token));
  const hit = DICT.get(token);
  if (hit) return hit;
  if (hasIndic(token)) return phoneticNumber(token);
  return null;
}

export function isNumberWord(token: string): boolean {
  return lookupNumber(token) !== null;
}

export const CURRENCY = new Set([
  "rupees", "rupee", "rs", "inr", "rupaye", "rupaiye", "rupay", "rupya",
  "रुपये", "रुपए", "रुपया", "रूपये", "रुपय", "रूपए",
  "ரூபாய்", "ரூபா", "రూపాయలు", "రూపాయి", "రూపాయల", "ರೂಪಾಯಿ", "ರುಪಾಯಿ", "টাকা",
]);

const CONNECTORS = new Set(["and", "aur", "और", "मतलब", "ani", "ಮತ್ತು", "மற்றும்", "আর"]);

export type AmountResult =
  | { status: "none" }
  | { status: "ok"; value: number; numberTokens: Set<number> }
  | { status: "unclear"; numberTokens: Set<number>; reason: "multiple" | "fraction" };

/**
 * Read an amount from cleaned tokens. Handles digits, words, Indian mixed forms
 * ("ढाई सौ", "साढ़े तीन सौ"), colloquial "two fifty" = 250, and refuses to guess
 * when two different amounts are spoken.
 */
export function parseAmount(tokens: string[]): AmountResult {
  type Group = { total: number; current: number; mod: number; lastSmall: boolean; idx: number[] };
  const groups: Group[] = [];
  let g: Group | null = null;
  const used = new Set<number>();

  const isStrongNeighbour = (i: number) => {
    const t = tokens[i];
    if (t === undefined) return false;
    const tok = lookupNumber(t);
    return !!tok && !(tok.kind === "num" && tok.weak);
  };
  const isMult = (i: number) => lookupNumber(tokens[i] ?? "")?.kind === "mult";

  tokens.forEach((t, i) => {
    let tok = lookupNumber(t);
    // Weak words ("do", "a", "ek") only count next to another number word,
    // or right before a currency word ("do rupaye").
    if (tok && tok.kind === "num" && tok.weak) {
      const keep = tok.multOnly
        ? isMult(i + 1)
        : isStrongNeighbour(i + 1) || isStrongNeighbour(i - 1) || CURRENCY.has(tokens[i + 1] ?? "");
      if (!keep) tok = null;
    }
    if (!tok) {
      if (g && CONNECTORS.has(t) && tokens[i + 1] !== undefined && lookupNumber(tokens[i + 1])) return;
      g = null;
      return;
    }
    if (!g) {
      g = { total: 0, current: 0, mod: 0, lastSmall: false, idx: [] };
      groups.push(g);
    }
    g.idx.push(i);
    used.add(i);
    if (tok.kind === "mod") {
      g.mod = tok.v;
      g.lastSmall = false;
    } else if (tok.kind === "mult") {
      if (g.current === 0) {
        g.current = 1 + g.mod;
        g.mod = 0;
      }
      if (tok.v === 100) g.current *= 100;
      else {
        g.total += g.current * tok.v;
        g.current = 0;
      }
      g.lastSmall = false;
    } else {
      let v = tok.v;
      if (g.mod) {
        v += g.mod * (tok.unit ?? 1);
        g.mod = 0;
      }
      if (g.lastSmall && g.current > 0 && g.current < 20 && v >= 10 && v < 100 && Number.isInteger(v)) {
        // Indian shorthand: "two fifty" = 250, "twelve fifty" = 1250
        g.current = g.current * 100 + v;
        g.lastSmall = false;
      } else {
        g.current += v;
        g.lastSmall = v > 0 && v < 20 && !tok.unit;
      }
    }
  });

  const values = groups
    .map((x) => x.total + x.current)
    .filter((v) => v > 0);
  if (!values.length) return { status: "none" };
  const distinct = [...new Set(values)];
  if (distinct.length > 1) return { status: "unclear", numberTokens: used, reason: "multiple" };
  const value = distinct[0];
  if (!Number.isInteger(value)) return { status: "unclear", numberTokens: used, reason: "fraction" };
  return { status: "ok", value, numberTokens: used };
}
