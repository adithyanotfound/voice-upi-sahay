// Rough Indic → Latin transliteration plus a phonetic key, so that names and
// English words spoken inside Hindi, Tamil, Telugu, Kannada or Bengali speech
// can be matched against one Latin spelling. Indic Unicode blocks share the
// same layout, so one offset table covers all five scripts.

const BLOCKS = [0x0900, 0x0980, 0x0b80, 0x0c00, 0x0c80];

const CONSONANTS: Record<number, string> = {
  0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "ng",
  0x1a: "c", 0x1b: "ch", 0x1c: "j", 0x1d: "jh", 0x1e: "ny",
  0x1f: "t", 0x20: "th", 0x21: "d", 0x22: "dh", 0x23: "n",
  0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n", 0x29: "n",
  0x2a: "p", 0x2b: "ph", 0x2c: "b", 0x2d: "bh", 0x2e: "m",
  0x2f: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l", 0x35: "v",
  0x36: "sh", 0x37: "sh", 0x38: "s", 0x39: "h",
  0x58: "q", 0x59: "kh", 0x5a: "g", 0x5b: "z", 0x5c: "r", 0x5d: "rh", 0x5e: "f", 0x5f: "y",
};

const VOWELS: Record<number, string> = {
  0x05: "a", 0x06: "aa", 0x07: "i", 0x08: "ii", 0x09: "u", 0x0a: "uu", 0x0b: "ri",
  0x0d: "e", 0x0e: "e", 0x0f: "e", 0x10: "ai", 0x11: "o", 0x12: "o", 0x13: "o", 0x14: "au",
};

const VOWEL_SIGNS: Record<number, string> = {
  0x3e: "aa", 0x3f: "i", 0x40: "ii", 0x41: "u", 0x42: "uu", 0x43: "ri", 0x44: "rii",
  0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai", 0x49: "o", 0x4a: "o", 0x4b: "o", 0x4c: "au",
};

const VIRAMA = 0x4d;
const NUKTA = 0x3c;

function blockOffset(cp: number): number | null {
  for (const base of BLOCKS) {
    if (cp >= base && cp < base + 0x80) return cp - base;
  }
  return null;
}

export function hasIndic(text: string): boolean {
  for (const ch of text) {
    if (blockOffset(ch.codePointAt(0)!) !== null) return true;
  }
  return false;
}

export function translit(input: string): string {
  let out = "";
  let pending = false; // last char was a consonant still carrying its inherent "a"
  const flush = () => {
    if (pending) out += "a";
    pending = false;
  };
  for (const ch of input) {
    const cp = ch.codePointAt(0)!;
    if (cp === 0x200c || cp === 0x200d) continue;
    const off = blockOffset(cp);
    if (off === null) {
      flush();
      out += ch;
      continue;
    }
    if (CONSONANTS[off]) {
      flush();
      out += CONSONANTS[off];
      pending = true;
    } else if (off === NUKTA) {
      if (out.endsWith("ph")) out = out.slice(0, -2) + "f";
      else if (out.endsWith("j")) out = out.slice(0, -1) + "z";
      else if (out.endsWith("dh")) out = out.slice(0, -2) + "rh";
      else if (out.endsWith("d")) out = out.slice(0, -1) + "r";
      else if (out.endsWith("k")) out = out.slice(0, -1) + "q";
    } else if (VOWEL_SIGNS[off] !== undefined) {
      out += VOWEL_SIGNS[off];
      pending = false;
    } else if (off === VIRAMA) {
      pending = false;
    } else if (VOWELS[off]) {
      flush();
      out += VOWELS[off];
    } else if (off === 0x01 || off === 0x02) {
      flush();
      out += "n";
    } else if (off === 0x03) {
      flush();
      out += "h";
    } else if (off === 0x4e) {
      flush();
      out += "t"; // Bengali khanda ta
    } else if (off >= 0x66 && off <= 0x6f) {
      flush();
      out += String(off - 0x66);
    }
    // other marks (length marks, accents) are ignored
  }
  flush();
  return out;
}

/** Collapse spelling differences that Indian scripts and accents blur together. */
export function phoneticKey(text: string): string {
  let s = (hasIndic(text) ? translit(text) : text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
  if (!s || /^\d+$/.test(s)) return s;
  s = s
    .replace(/zh/g, "l") // Tamil ழ is often written "zh" (tamizh)
    .replace(/hp/g, "f") // Tamil aytham + pa is "fa"
    .replace(/ph/g, "f")
    .replace(/f/g, "p")
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/c/g, "s")
    .replace(/([kgjtdpbr])h/g, "$1")
    .replace(/z/g, "j")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/d/g, "t")
    .replace(/g/g, "k")
    .replace(/b/g, "p")
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/au/g, "o")
    .replace(/(.)\1+/g, "$1");
  if (s.length > 3) s = s.replace(/a$/, "");
  return s;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/**
 * Does a spoken token match an expected word? Both are compared by phonetic key.
 * Long words also match as a prefix, because Dravidian languages glue case
 * endings on (Tamil "ஸ்டாலுக்கு" = "stall" + "to").
 */
export function keysMatch(spokenKey: string, wantKey: string, threshold = 0.75): boolean {
  if (!spokenKey || !wantKey) return false;
  if (spokenKey === wantKey) return true;
  if (spokenKey.length <= 3 || wantKey.length <= 3) return false;
  if (wantKey.length >= 4 && spokenKey.startsWith(wantKey)) return true;
  return similarity(spokenKey, wantKey) >= threshold;
}
