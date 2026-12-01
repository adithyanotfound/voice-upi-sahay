import type { Lang } from "./i18n";

export interface Payee {
  id: string;
  names: Record<Lang, string>;
  initials: string;
  /** Each inner list is one word of the name with its spoken variants. */
  words: string[][];
  merchant?: boolean;
}

export const CONTACTS: Payee[] = [
  {
    id: "ramesh-tea",
    initials: "RT",
    names: {
      en: "Ramesh Tea Stall",
      hi: "रमेश टी स्टॉल",
      ta: "ரமேஷ் டீ ஸ்டால்",
      te: "రమేష్ టీ స్టాల్",
      kn: "ರಮೇಶ್ ಟೀ ಸ್ಟಾಲ್",
      bn: "রমেশ টি স্টল",
    },
    words: [
      ["ramesh", "रमेश", "ரமேஷ்", "రమేష్", "ರಮೇಶ್", "রমেশ"],
      ["tea", "ti", "tee", "chai", "chay", "चाय", "டீ", "டீக்கடை", "టీ", "ಟೀ", "টি", "চা"],
      ["stall", "stal", "stol", "dukan", "kadai", "स्टॉल", "ஸ்டால்", "స్టాల్", "ಸ್ಟಾಲ್", "স্টল"],
    ],
  },
  {
    id: "ramesh-kumar",
    initials: "RK",
    names: {
      en: "Ramesh Kumar",
      hi: "रमेश कुमार",
      ta: "ரமேஷ் குமார்",
      te: "రమేష్ కుమార్",
      kn: "ರಮೇಶ್ ಕುಮಾರ್",
      bn: "রমেশ কুমার",
    },
    words: [
      ["ramesh", "रमेश", "ரமேஷ்", "రమేష్", "ರಮೇಶ್", "রমেশ"],
      ["kumar", "kumaar", "कुमार", "குமார்", "కుమార్", "ಕುಮಾರ್", "কুমার"],
    ],
  },
  {
    id: "meena-didi",
    initials: "MD",
    names: {
      en: "Meena Didi",
      hi: "मीना दीदी",
      ta: "மீனா தீதி",
      te: "మీనా దీదీ",
      kn: "ಮೀನಾ ದೀದಿ",
      bn: "মীনা দিদি",
    },
    words: [
      ["meena", "mina", "मीना", "மீனா", "మీనా", "ಮೀನಾ", "মীনা"],
      ["didi", "deedee", "dd", "akka", "दीदी", "தீதி", "அக்கா", "దీదీ", "అక్క", "ದೀದಿ", "ಅಕ್ಕ", "দিদি"],
    ],
  },
  {
    id: "sharma-medicals",
    initials: "SM",
    names: {
      en: "Sharma Medicals",
      hi: "शर्मा मेडिकल्स",
      ta: "ஷர்மா மெடிக்கல்ஸ்",
      te: "శర్మ మెడికల్స్",
      kn: "ಶರ್ಮಾ ಮೆಡಿಕಲ್ಸ್",
      bn: "শর্মা মেডিক্যালস",
    },
    words: [
      ["sharma", "sarma", "शर्मा", "ஷர்மா", "சர்மா", "శర్మ", "ಶರ್ಮಾ", "শর্মা"],
      ["medicals", "medical", "medikal", "medikals", "chemist", "pharmacy", "मेडिकल", "மெடிக்கல்", "మెడికల్", "ಮೆಡಿಕಲ್", "মেডিক্যাল"],
    ],
  },
  {
    id: "salim-auto",
    initials: "SA",
    names: {
      en: "Salim Auto",
      hi: "सलीम ऑटो",
      ta: "சலீம் ஆட்டோ",
      te: "సలీం ఆటో",
      kn: "ಸಲೀಂ ಆಟೋ",
      bn: "সেলিম অটো",
    },
    words: [
      ["salim", "saleem", "selim", "सलीम", "சலீம்", "సలీం", "ಸಲೀಂ", "সেলিম", "সালিম"],
      ["auto", "oto", "aato", "rickshaw", "ऑटो", "ஆட்டோ", "ఆటో", "ಆಟೋ", "অটো"],
    ],
  },
];

// Merchants returned by the mock QR scan.
export const MERCHANTS: Payee[] = [
  {
    id: "lakshmi-fruits",
    initials: "LF",
    merchant: true,
    names: {
      en: "Lakshmi Fruits",
      hi: "लक्ष्मी फ्रूट्स",
      ta: "லட்சுமி ஃப்ரூட்ஸ்",
      te: "లక్ష్మి ఫ్రూట్స్",
      kn: "ಲಕ್ಷ್ಮಿ ಫ್ರೂಟ್ಸ್",
      bn: "লক্ষ্মী ফ্রুটস",
    },
    words: [["lakshmi"], ["fruits"]],
  },
  {
    id: "ganesh-kirana",
    initials: "GK",
    merchant: true,
    names: {
      en: "Ganesh Kirana Store",
      hi: "गणेश किराना स्टोर",
      ta: "கணேஷ் கிரானா ஸ்டோர்",
      te: "గణేష్ కిరాణా స్టోర్",
      kn: "ಗಣೇಶ್ ಕಿರಾಣಿ ಸ್ಟೋರ್",
      bn: "গণেশ কিরানা স্টোর",
    },
    words: [["ganesh"], ["kirana"], ["store"]],
  },
];
