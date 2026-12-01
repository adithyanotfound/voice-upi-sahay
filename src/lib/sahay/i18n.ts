// Language packs for Sahay. Every spoken prompt and on-screen label lives here.
// Placeholders use {name} and are filled by `fill()`.

export type Lang = "hi" | "en" | "ta" | "te" | "kn" | "bn";

export interface LangMeta {
  code: Lang;
  bcp47: string;
  english: string;
  native: string;
  hello: string;
}

export const LANGS: LangMeta[] = [
  { code: "hi", bcp47: "hi-IN", english: "Hindi", native: "हिन्दी", hello: "नमस्ते" },
  { code: "en", bcp47: "en-IN", english: "English", native: "English", hello: "Hello" },
  { code: "ta", bcp47: "ta-IN", english: "Tamil", native: "தமிழ்", hello: "வணக்கம்" },
  { code: "te", bcp47: "te-IN", english: "Telugu", native: "తెలుగు", hello: "నమస్కారం" },
  { code: "kn", bcp47: "kn-IN", english: "Kannada", native: "ಕನ್ನಡ", hello: "ನಮಸ್ಕಾರ" },
  { code: "bn", bcp47: "bn-IN", english: "Bengali", native: "বাংলা", hello: "নমস্কার" },
];

export const langMeta = (code: Lang): LangMeta =>
  LANGS.find((l) => l.code === code) ?? LANGS[1];

export type MsgKey =
  | "welcome"
  | "bankLinked"
  | "touchFinger"
  | "fingerSaved"
  | "repeatAfterMe"
  | "voiceSaved"
  | "readyHint"
  | "howMuch"
  | "askAmount"
  | "askPayee"
  | "payeeNotFound"
  | "whichOne"
  | "scanning"
  | "scanned"
  | "voiceFail"
  | "locked"
  | "confirm"
  | "overLimit"
  | "fingerRetry"
  | "processing"
  | "success"
  | "failure"
  | "sayRepeat"
  | "receipt"
  | "receiptFailed"
  | "cancelled"
  | "stillHere"
  | "endSilence"
  | "noisy"
  | "heardAmount"
  | "heardBoth"
  | "heardPayee"
  | "sayAgain"
  | "tooManyFails"
  | "sayAmountAgain"
  | "tooManyCorrections"
  | "sayLanguage"
  | "languageChanged"
  | "micBlocked";

type Messages = Record<MsgKey, string>;

const en: Messages = {
  welcome: "Welcome. Say your language. Hindi, English, Tamil, Telugu, Kannada or Bangla.",
  bankLinked: "Your demo bank account is linked.",
  touchFinger: "Touch the fingerprint button.",
  fingerSaved: "Your fingerprint is saved.",
  repeatAfterMe: "Repeat after me.",
  voiceSaved: "Your voice is saved.",
  readyHint: "To pay, say Hey Sahay, or press the big button.",
  howMuch: "How much, and to whom?",
  askAmount: "How much should I pay?",
  askPayee: "Whom should I pay? You can also say scan.",
  payeeNotFound: "I could not find that name. Say it again, or say scan.",
  whichOne: "I found {a} and {b}. Which one?",
  scanning: "Point the phone at the QR code.",
  scanned: "I found {name}.",
  voiceFail: "I couldn't recognise you. Please say that again.",
  locked: "For your safety I stopped. Press the button to start again.",
  confirm: "Pay {amt} to {payee}. Say yes to confirm, or no to change.",
  overLimit: "That is above the ten thousand rupee limit. Please say a smaller amount.",
  fingerRetry: "The fingerprint did not match. Please touch again.",
  processing: "Sending the payment now.",
  success: "Done. {amt} paid to {payee}.",
  failure: "Payment failed. No money was taken.",
  sayRepeat: "Say repeat for the receipt.",
  receipt: "Receipt. {amt} to {payee} at {time}. Reference ending {ref}.",
  receiptFailed: "Receipt. {amt} to {payee} failed at {time}. No money was taken.",
  cancelled: "Cancelled.",
  stillHere: "I'm still here. Please speak.",
  endSilence: "I will stop for now. Press the button when you need me.",
  noisy: "It's noisy. Please move closer and speak again.",
  heardAmount: "I heard {amt}. Is that right?",
  heardBoth: "I heard {amt} to {payee}. Is that right?",
  heardPayee: "I heard {payee}. Is that right?",
  sayAgain: "Sorry, I didn't catch that. Please say it again.",
  tooManyFails: "I am having trouble understanding. Press the button to try again.",
  sayAmountAgain: "Sorry. Please say the amount again.",
  tooManyCorrections: "There were too many changes, so I cancelled this payment.",
  sayLanguage: "Say your language.",
  languageChanged: "I will speak in English now.",
  micBlocked: "The microphone is blocked. Please allow it, or type in the demo panel.",
};

const hi: Messages = {
  welcome: en.welcome,
  bankLinked: "आपका डेमो बैंक खाता जुड़ गया है।",
  touchFinger: "फिंगरप्रिंट बटन को छुएँ।",
  fingerSaved: "आपका फिंगरप्रिंट सेव हो गया है।",
  repeatAfterMe: "मेरे बाद दोहराइए।",
  voiceSaved: "आपकी आवाज़ सेव हो गई है।",
  readyHint: "पैसे भेजने के लिए हे सहाय बोलें, या बड़ा बटन दबाएँ।",
  howMuch: "कितने पैसे, और किसको?",
  askAmount: "कितने रुपये भेजूँ?",
  askPayee: "किसको भेजूँ? आप स्कैन भी बोल सकते हैं।",
  payeeNotFound: "यह नाम नहीं मिला। नाम फिर से बोलें, या स्कैन बोलें।",
  whichOne: "मुझे {a} और {b} मिले। कौन सा?",
  scanning: "फ़ोन को QR कोड की तरफ़ रखें।",
  scanned: "{name} मिल गया।",
  voiceFail: "आपकी आवाज़ पहचानी नहीं गई। कृपया फिर से बोलें।",
  locked: "आपकी सुरक्षा के लिए मैंने रोक दिया है। दोबारा शुरू करने के लिए बटन दबाएँ।",
  confirm: "{payee} को {amt} भेजूँ? पक्का करने के लिए हाँ बोलें, बदलने के लिए ना बोलें।",
  overLimit: "यह दस हज़ार रुपये की सीमा से ज़्यादा है। कृपया कम रकम बोलें।",
  fingerRetry: "फिंगरप्रिंट मेल नहीं खाया। कृपया फिर से छुएँ।",
  processing: "पेमेंट भेजा जा रहा है।",
  success: "हो गया। {payee} को {amt} भेज दिए गए।",
  failure: "पेमेंट नहीं हुआ। कोई पैसा नहीं कटा।",
  sayRepeat: "रसीद सुनने के लिए दोबारा बोलें।",
  receipt: "रसीद। {payee} को {amt}, समय {time}। रेफ़रेंस के आख़िरी अंक {ref}।",
  receiptFailed: "रसीद। {payee} को {amt} का पेमेंट, समय {time}, नहीं हुआ। कोई पैसा नहीं कटा।",
  cancelled: "रद्द कर दिया।",
  stillHere: "मैं यहीं हूँ। कृपया बोलिए।",
  endSilence: "अभी के लिए रुकते हैं। ज़रूरत हो तो बटन दबाएँ।",
  noisy: "यहाँ बहुत शोर है। कृपया पास आकर फिर से बोलें।",
  heardAmount: "मैंने {amt} सुना। क्या यह सही है?",
  heardBoth: "मैंने {payee} को {amt} सुना। क्या यह सही है?",
  heardPayee: "मैंने {payee} सुना। क्या यह सही है?",
  sayAgain: "माफ़ कीजिए, समझ नहीं आया। कृपया फिर से बोलें।",
  tooManyFails: "समझने में दिक्कत हो रही है। फिर से कोशिश के लिए बटन दबाएँ।",
  sayAmountAgain: "माफ़ कीजिए। कृपया रकम फिर से बोलें।",
  tooManyCorrections: "बहुत बदलाव हुए, इसलिए यह पेमेंट रद्द कर दिया।",
  sayLanguage: "अपनी भाषा बोलें।",
  languageChanged: "अब बात हिंदी में होगी।",
  micBlocked: "माइक्रोफ़ोन बंद है। कृपया अनुमति दें, या डेमो पैनल में लिखें।",
};

const ta: Messages = {
  welcome: en.welcome,
  bankLinked: "உங்கள் டெமோ வங்கிக் கணக்கு இணைக்கப்பட்டது.",
  touchFinger: "கைரேகை பொத்தானைத் தொடுங்கள்.",
  fingerSaved: "உங்கள் கைரேகை சேமிக்கப்பட்டது.",
  repeatAfterMe: "நான் சொல்வதைத் திரும்பச் சொல்லுங்கள்.",
  voiceSaved: "உங்கள் குரல் சேமிக்கப்பட்டது.",
  readyHint: "பணம் அனுப்ப ஹே சகாய் என்று சொல்லுங்கள், அல்லது பெரிய பொத்தானை அழுத்துங்கள்.",
  howMuch: "எவ்வளவு, யாருக்கு?",
  askAmount: "எவ்வளவு அனுப்ப வேண்டும்?",
  askPayee: "யாருக்கு அனுப்ப வேண்டும்? ஸ்கேன் என்றும் சொல்லலாம்.",
  payeeNotFound: "அந்தப் பெயர் கிடைக்கவில்லை. மீண்டும் சொல்லுங்கள், அல்லது ஸ்கேன் என்று சொல்லுங்கள்.",
  whichOne: "{a}, {b} இரண்டும் கிடைத்தன. எது?",
  scanning: "போனை QR குறியீட்டை நோக்கிப் பிடியுங்கள்.",
  scanned: "{name} கிடைத்தது.",
  voiceFail: "உங்கள் குரலை அடையாளம் காண முடியவில்லை. மீண்டும் சொல்லுங்கள்.",
  locked: "உங்கள் பாதுகாப்புக்காக நிறுத்திவிட்டேன். மீண்டும் தொடங்க பொத்தானை அழுத்துங்கள்.",
  confirm: "{payee} கணக்கிற்கு {amt} அனுப்பவா? உறுதிசெய்ய ஆம் என்றும், மாற்ற இல்லை என்றும் சொல்லுங்கள்.",
  overLimit: "இது பத்தாயிரம் ரூபாய் வரம்பை விட அதிகம். குறைவான தொகையைச் சொல்லுங்கள்.",
  fingerRetry: "கைரேகை பொருந்தவில்லை. மீண்டும் தொடுங்கள்.",
  processing: "பணம் அனுப்பப்படுகிறது.",
  success: "முடிந்தது. {payee} கணக்கிற்கு {amt} அனுப்பப்பட்டது.",
  failure: "பணம் அனுப்புதல் தோல்வி. பணம் எடுக்கப்படவில்லை.",
  sayRepeat: "ரசீதுக்கு மீண்டும் என்று சொல்லுங்கள்.",
  receipt: "ரசீது. {payee} கணக்கிற்கு {amt}, நேரம் {time}. குறிப்பு எண்ணின் கடைசி இலக்கங்கள் {ref}.",
  receiptFailed: "ரசீது. {payee} கணக்கிற்கு {amt}, நேரம் {time}, தோல்வி. பணம் எடுக்கப்படவில்லை.",
  cancelled: "ரத்து செய்யப்பட்டது.",
  stillHere: "நான் இங்கே இருக்கிறேன். பேசுங்கள்.",
  endSilence: "இப்போதைக்கு நிறுத்துகிறேன். தேவைப்படும்போது பொத்தானை அழுத்துங்கள்.",
  noisy: "இங்கே சத்தமாக இருக்கிறது. அருகில் வந்து மீண்டும் பேசுங்கள்.",
  heardAmount: "{amt} என்று கேட்டேன். சரியா?",
  heardBoth: "{payee} கணக்கிற்கு {amt} என்று கேட்டேன். சரியா?",
  heardPayee: "{payee} என்று கேட்டேன். சரியா?",
  sayAgain: "மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள்.",
  tooManyFails: "புரிந்துகொள்ள சிரமமாக உள்ளது. மீண்டும் முயல பொத்தானை அழுத்துங்கள்.",
  sayAmountAgain: "மன்னிக்கவும். தொகையை மீண்டும் சொல்லுங்கள்.",
  tooManyCorrections: "பல மாற்றங்கள் ஆனதால் இந்தப் பணம் அனுப்புதலை ரத்து செய்தேன்.",
  sayLanguage: "உங்கள் மொழியைச் சொல்லுங்கள்.",
  languageChanged: "இனி தமிழில் பேசுகிறேன்.",
  micBlocked: "மைக்ரோஃபோன் அனுமதி இல்லை. அனுமதி கொடுங்கள், அல்லது டெமோ பேனலில் எழுதுங்கள்.",
};

const te: Messages = {
  welcome: en.welcome,
  bankLinked: "మీ డెమో బ్యాంక్ ఖాతా లింక్ అయింది.",
  touchFinger: "వేలిముద్ర బటన్‌ను తాకండి.",
  fingerSaved: "మీ వేలిముద్ర సేవ్ అయింది.",
  repeatAfterMe: "నా తర్వాత చెప్పండి.",
  voiceSaved: "మీ గొంతు సేవ్ అయింది.",
  readyHint: "డబ్బు పంపడానికి హే సహాయ్ అనండి, లేదా పెద్ద బటన్ నొక్కండి.",
  howMuch: "ఎంత, ఎవరికి?",
  askAmount: "ఎంత పంపాలి?",
  askPayee: "ఎవరికి పంపాలి? స్కాన్ అని కూడా చెప్పవచ్చు.",
  payeeNotFound: "ఆ పేరు దొరకలేదు. మళ్ళీ చెప్పండి, లేదా స్కాన్ అనండి.",
  whichOne: "{a}, {b} రెండూ దొరికాయి. ఏది?",
  scanning: "ఫోన్‌ను QR కోడ్ వైపు పట్టుకోండి.",
  scanned: "{name} దొరికింది.",
  voiceFail: "మీ గొంతును గుర్తించలేకపోయాను. దయచేసి మళ్ళీ చెప్పండి.",
  locked: "మీ భద్రత కోసం ఆపేశాను. మళ్ళీ మొదలుపెట్టడానికి బటన్ నొక్కండి.",
  confirm: "{payee} ఖాతాకు {amt} పంపాలా? నిర్ధారించడానికి అవును అనండి, మార్చడానికి లేదు అనండి.",
  overLimit: "ఇది పది వేల రూపాయల పరిమితి కంటే ఎక్కువ. దయచేసి తక్కువ మొత్తం చెప్పండి.",
  fingerRetry: "వేలిముద్ర సరిపోలలేదు. దయచేసి మళ్ళీ తాకండి.",
  processing: "చెల్లింపు పంపుతున్నాను.",
  success: "పూర్తయింది. {payee} ఖాతాకు {amt} చెల్లించబడ్డాయి.",
  failure: "చెల్లింపు విఫలమైంది. డబ్బు తీసుకోలేదు.",
  sayRepeat: "రసీదు కోసం మళ్ళీ అనండి.",
  receipt: "రసీదు. {payee} ఖాతాకు {amt}, సమయం {time}. రిఫరెన్స్ చివరి అంకెలు {ref}.",
  receiptFailed: "రసీదు. {payee} ఖాతాకు {amt}, సమయం {time}, విఫలమైంది. డబ్బు తీసుకోలేదు.",
  cancelled: "రద్దు చేయబడింది.",
  stillHere: "నేను ఇక్కడే ఉన్నాను. దయచేసి మాట్లాడండి.",
  endSilence: "ప్రస్తుతానికి ఆపుతున్నాను. అవసరమైనప్పుడు బటన్ నొక్కండి.",
  noisy: "ఇక్కడ చాలా శబ్దం ఉంది. దగ్గరగా వచ్చి మళ్ళీ మాట్లాడండి.",
  heardAmount: "{amt} అని విన్నాను. సరేనా?",
  heardBoth: "{payee} ఖాతాకు {amt} అని విన్నాను. సరేనా?",
  heardPayee: "{payee} అని విన్నాను. సరేనా?",
  sayAgain: "క్షమించండి, అర్థం కాలేదు. దయచేసి మళ్ళీ చెప్పండి.",
  tooManyFails: "అర్థం చేసుకోవడం కష్టంగా ఉంది. మళ్ళీ ప్రయత్నించడానికి బటన్ నొక్కండి.",
  sayAmountAgain: "క్షమించండి. దయచేసి మొత్తం మళ్ళీ చెప్పండి.",
  tooManyCorrections: "చాలా మార్పులు జరిగాయి, కాబట్టి ఈ చెల్లింపును రద్దు చేశాను.",
  sayLanguage: "మీ భాష చెప్పండి.",
  languageChanged: "ఇకపై తెలుగులో మాట్లాడతాను.",
  micBlocked: "మైక్రోఫోన్ అనుమతి లేదు. దయచేసి అనుమతించండి, లేదా డెమో ప్యానెల్‌లో టైప్ చేయండి.",
};

const kn: Messages = {
  welcome: en.welcome,
  bankLinked: "ನಿಮ್ಮ ಡೆಮೊ ಬ್ಯಾಂಕ್ ಖಾತೆ ಜೋಡಣೆಯಾಗಿದೆ.",
  touchFinger: "ಬೆರಳಚ್ಚು ಬಟನ್ ಮುಟ್ಟಿ.",
  fingerSaved: "ನಿಮ್ಮ ಬೆರಳಚ್ಚು ಉಳಿಸಲಾಗಿದೆ.",
  repeatAfterMe: "ನನ್ನ ನಂತರ ಹೇಳಿ.",
  voiceSaved: "ನಿಮ್ಮ ಧ್ವನಿ ಉಳಿಸಲಾಗಿದೆ.",
  readyHint: "ಹಣ ಕಳುಹಿಸಲು ಹೇ ಸಹಾಯ್ ಎನ್ನಿ, ಅಥವಾ ದೊಡ್ಡ ಬಟನ್ ಒತ್ತಿ.",
  howMuch: "ಎಷ್ಟು, ಯಾರಿಗೆ?",
  askAmount: "ಎಷ್ಟು ಕಳುಹಿಸಬೇಕು?",
  askPayee: "ಯಾರಿಗೆ ಕಳುಹಿಸಬೇಕು? ಸ್ಕ್ಯಾನ್ ಎಂದೂ ಹೇಳಬಹುದು.",
  payeeNotFound: "ಆ ಹೆಸರು ಸಿಗಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ, ಅಥವಾ ಸ್ಕ್ಯಾನ್ ಎನ್ನಿ.",
  whichOne: "{a} ಮತ್ತು {b} ಸಿಕ್ಕಿವೆ. ಯಾವುದು?",
  scanning: "ಫೋನ್ ಅನ್ನು QR ಕೋಡ್ ಕಡೆಗೆ ಹಿಡಿಯಿರಿ.",
  scanned: "{name} ಸಿಕ್ಕಿದೆ.",
  voiceFail: "ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಗುರುತಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.",
  locked: "ನಿಮ್ಮ ಸುರಕ್ಷತೆಗಾಗಿ ನಿಲ್ಲಿಸಿದ್ದೇನೆ. ಮತ್ತೆ ಶುರು ಮಾಡಲು ಬಟನ್ ಒತ್ತಿ.",
  confirm: "{payee} ಖಾತೆಗೆ {amt} ಕಳುಹಿಸಲೇ? ಖಚಿತಪಡಿಸಲು ಹೌದು ಎನ್ನಿ, ಬದಲಿಸಲು ಇಲ್ಲ ಎನ್ನಿ.",
  overLimit: "ಇದು ಹತ್ತು ಸಾವಿರ ರೂಪಾಯಿ ಮಿತಿಗಿಂತ ಹೆಚ್ಚು. ದಯವಿಟ್ಟು ಕಡಿಮೆ ಮೊತ್ತ ಹೇಳಿ.",
  fingerRetry: "ಬೆರಳಚ್ಚು ಹೊಂದಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಮುಟ್ಟಿ.",
  processing: "ಪಾವತಿ ಕಳುಹಿಸುತ್ತಿದ್ದೇನೆ.",
  success: "ಆಯಿತು. {payee} ಖಾತೆಗೆ {amt} ಪಾವತಿಯಾಗಿದೆ.",
  failure: "ಪಾವತಿ ವಿಫಲವಾಗಿದೆ. ಯಾವುದೇ ಹಣ ಕಡಿತವಾಗಿಲ್ಲ.",
  sayRepeat: "ರಸೀದಿಗಾಗಿ ಮತ್ತೆ ಎನ್ನಿ.",
  receipt: "ರಸೀದಿ. {payee} ಖಾತೆಗೆ {amt}, ಸಮಯ {time}. ರೆಫರೆನ್ಸ್ ಕೊನೆಯ ಅಂಕೆಗಳು {ref}.",
  receiptFailed: "ರಸೀದಿ. {payee} ಖಾತೆಗೆ {amt}, ಸಮಯ {time}, ವಿಫಲ. ಯಾವುದೇ ಹಣ ಕಡಿತವಾಗಿಲ್ಲ.",
  cancelled: "ರದ್ದು ಮಾಡಲಾಗಿದೆ.",
  stillHere: "ನಾನು ಇಲ್ಲೇ ಇದ್ದೇನೆ. ದಯವಿಟ್ಟು ಮಾತನಾಡಿ.",
  endSilence: "ಸದ್ಯಕ್ಕೆ ನಿಲ್ಲಿಸುತ್ತಿದ್ದೇನೆ. ಬೇಕಾದಾಗ ಬಟನ್ ಒತ್ತಿ.",
  noisy: "ಇಲ್ಲಿ ತುಂಬಾ ಶಬ್ದ ಇದೆ. ಹತ್ತಿರ ಬಂದು ಮತ್ತೆ ಮಾತನಾಡಿ.",
  heardAmount: "{amt} ಎಂದು ಕೇಳಿಸಿತು. ಸರಿಯೇ?",
  heardBoth: "{payee} ಖಾತೆಗೆ {amt} ಎಂದು ಕೇಳಿಸಿತು. ಸರಿಯೇ?",
  heardPayee: "{payee} ಎಂದು ಕೇಳಿಸಿತು. ಸರಿಯೇ?",
  sayAgain: "ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.",
  tooManyFails: "ಅರ್ಥ ಮಾಡಿಕೊಳ್ಳಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲು ಬಟನ್ ಒತ್ತಿ.",
  sayAmountAgain: "ಕ್ಷಮಿಸಿ. ದಯವಿಟ್ಟು ಮೊತ್ತವನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
  tooManyCorrections: "ತುಂಬಾ ಬದಲಾವಣೆಗಳಾದ್ದರಿಂದ ಈ ಪಾವತಿಯನ್ನು ರದ್ದು ಮಾಡಿದೆ.",
  sayLanguage: "ನಿಮ್ಮ ಭಾಷೆ ಹೇಳಿ.",
  languageChanged: "ಇನ್ನು ಮುಂದೆ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡುತ್ತೇನೆ.",
  micBlocked: "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ಡೆಮೊ ಪ್ಯಾನೆಲ್‌ನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ.",
};

const bn: Messages = {
  welcome: en.welcome,
  bankLinked: "আপনার ডেমো ব্যাংক অ্যাকাউন্ট যুক্ত হয়েছে।",
  touchFinger: "ফিঙ্গারপ্রিন্ট বোতামটি ছুঁয়ে দিন।",
  fingerSaved: "আপনার ফিঙ্গারপ্রিন্ট সেভ হয়েছে।",
  repeatAfterMe: "আমার পরে বলুন।",
  voiceSaved: "আপনার কণ্ঠস্বর সেভ হয়েছে।",
  readyHint: "টাকা পাঠাতে হে সহায় বলুন, অথবা বড় বোতাম টিপুন।",
  howMuch: "কত টাকা, আর কাকে?",
  askAmount: "কত টাকা পাঠাব?",
  askPayee: "কাকে পাঠাব? আপনি স্ক্যানও বলতে পারেন।",
  payeeNotFound: "এই নামটি পাইনি। আবার বলুন, অথবা স্ক্যান বলুন।",
  whichOne: "{a} আর {b} দুটোই পেয়েছি। কোনটি?",
  scanning: "ফোনটি QR কোডের দিকে ধরুন।",
  scanned: "{name} পাওয়া গেছে।",
  voiceFail: "আপনার কণ্ঠস্বর চিনতে পারিনি। দয়া করে আবার বলুন।",
  locked: "আপনার নিরাপত্তার জন্য থামিয়েছি। আবার শুরু করতে বোতাম টিপুন।",
  confirm: "{payee}-কে {amt} পাঠাব? নিশ্চিত করতে হ্যাঁ বলুন, বদলাতে না বলুন।",
  overLimit: "এটি দশ হাজার টাকার সীমার বেশি। দয়া করে কম টাকা বলুন।",
  fingerRetry: "ফিঙ্গারপ্রিন্ট মেলেনি। দয়া করে আবার ছুঁয়ে দিন।",
  processing: "টাকা পাঠানো হচ্ছে।",
  success: "হয়ে গেছে। {payee}-কে {amt} পাঠানো হয়েছে।",
  failure: "পেমেন্ট ব্যর্থ হয়েছে। কোনো টাকা কাটা হয়নি।",
  sayRepeat: "রসিদের জন্য আবার বলুন।",
  receipt: "রসিদ। {payee}-কে {amt}, সময় {time}। রেফারেন্সের শেষ সংখ্যা {ref}।",
  receiptFailed: "রসিদ। {payee}-কে {amt}, সময় {time}, ব্যর্থ। কোনো টাকা কাটা হয়নি।",
  cancelled: "বাতিল করা হয়েছে।",
  stillHere: "আমি এখানেই আছি। দয়া করে বলুন।",
  endSilence: "এখনকার মতো থামছি। দরকার হলে বোতাম টিপুন।",
  noisy: "এখানে খুব আওয়াজ। কাছে এসে আবার বলুন।",
  heardAmount: "আমি শুনলাম {amt}। ঠিক আছে?",
  heardBoth: "আমি শুনলাম {payee}-কে {amt}। ঠিক আছে?",
  heardPayee: "আমি শুনলাম {payee}। ঠিক আছে?",
  sayAgain: "দুঃখিত, বুঝতে পারিনি। দয়া করে আবার বলুন।",
  tooManyFails: "বুঝতে অসুবিধা হচ্ছে। আবার চেষ্টা করতে বোতাম টিপুন।",
  sayAmountAgain: "দুঃখিত। দয়া করে টাকার পরিমাণ আবার বলুন।",
  tooManyCorrections: "অনেকবার বদল হয়েছে, তাই এই পেমেন্ট বাতিল করেছি।",
  sayLanguage: "আপনার ভাষা বলুন।",
  languageChanged: "এখন থেকে বাংলায় কথা বলব।",
  micBlocked: "মাইক্রোফোনের অনুমতি নেই। দয়া করে অনুমতি দিন, অথবা ডেমো প্যানেলে লিখুন।",
};

export const MESSAGES: Record<Lang, Messages> = { en, hi, ta, te, kn, bn };

export function fill(template: string, params: Record<string, string> = {}): string {
  return template
    .replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? "")
    .replace(/(^|[.?!]\s+)([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase());
}

// ---------------------------------------------------------------------------
// On-screen labels (never spoken). Kept short and at least 24px in the UI.

export type UiKey =
  | "tapToBegin"
  | "pressToTalk"
  | "listening"
  | "speaking"
  | "checking"
  | "doneSpeaking"
  | "cancel"
  | "yes"
  | "no"
  | "orSay"
  | "touchSensor"
  | "paid"
  | "failed"
  | "noMoneyTaken"
  | "youSaid"
  | "lastPayment"
  | "startAgain"
  | "sayYourLanguage"
  | "repeatAfterMe"
  | "demoBank"
  | "scanTitle"
  | "receiptHint"
  | "to"
  | "pay";

type Ui = Record<UiKey, string>;

const uiEn: Ui = {
  tapToBegin: "Tap anywhere to begin",
  pressToTalk: "Press to talk",
  listening: "Listening",
  speaking: "Sahay is speaking",
  checking: "Checking what you said",
  doneSpeaking: "I'm done speaking",
  cancel: "Cancel",
  yes: "Yes",
  no: "No",
  orSay: "or say",
  touchSensor: "Touch the sensor",
  paid: "Paid",
  failed: "Payment failed",
  noMoneyTaken: "No money was taken",
  youSaid: "You said",
  lastPayment: "Last payment",
  startAgain: "Start again",
  sayYourLanguage: "Say your language",
  repeatAfterMe: "Repeat after me",
  demoBank: "Demo Bank savings account",
  scanTitle: "Looking for a QR code",
  receiptHint: "Say repeat for the receipt",
  to: "to",
  pay: "Pay",
};

const uiHi: Ui = {
  tapToBegin: "शुरू करने के लिए कहीं भी छुएँ",
  pressToTalk: "बोलने के लिए दबाएँ",
  listening: "सुन रहे हैं",
  speaking: "सहाय बोल रहा है",
  checking: "आपकी बात समझ रहे हैं",
  doneSpeaking: "मेरी बात पूरी हुई",
  cancel: "रद्द करें",
  yes: "हाँ",
  no: "ना",
  orSay: "या बोलें",
  touchSensor: "सेंसर को छुएँ",
  paid: "भेज दिए",
  failed: "पेमेंट नहीं हुआ",
  noMoneyTaken: "कोई पैसा नहीं कटा",
  youSaid: "आपने कहा",
  lastPayment: "पिछला पेमेंट",
  startAgain: "फिर से शुरू करें",
  sayYourLanguage: "अपनी भाषा बोलें",
  repeatAfterMe: "मेरे बाद दोहराइए",
  demoBank: "डेमो बैंक बचत खाता",
  scanTitle: "QR कोड ढूँढ रहे हैं",
  receiptHint: "रसीद के लिए दोबारा बोलें",
  to: "को",
  pay: "भेजें",
};

const uiTa: Ui = {
  tapToBegin: "தொடங்க எங்கும் தொடுங்கள்",
  pressToTalk: "பேச அழுத்துங்கள்",
  listening: "கேட்கிறேன்",
  speaking: "சகாய் பேசுகிறது",
  checking: "நீங்கள் சொன்னதைச் சரிபார்க்கிறேன்",
  doneSpeaking: "பேசி முடித்தேன்",
  cancel: "ரத்து செய்",
  yes: "ஆம்",
  no: "இல்லை",
  orSay: "அல்லது சொல்லுங்கள்",
  touchSensor: "சென்சாரைத் தொடுங்கள்",
  paid: "அனுப்பப்பட்டது",
  failed: "பணம் அனுப்புதல் தோல்வி",
  noMoneyTaken: "பணம் எடுக்கப்படவில்லை",
  youSaid: "நீங்கள் சொன்னது",
  lastPayment: "கடைசி பணம்",
  startAgain: "மீண்டும் தொடங்கு",
  sayYourLanguage: "உங்கள் மொழியைச் சொல்லுங்கள்",
  repeatAfterMe: "திரும்பச் சொல்லுங்கள்",
  demoBank: "டெமோ வங்கி சேமிப்புக் கணக்கு",
  scanTitle: "QR குறியீட்டைத் தேடுகிறேன்",
  receiptHint: "ரசீதுக்கு மீண்டும் என்று சொல்லுங்கள்",
  to: "பெறுபவர்",
  pay: "அனுப்பு",
};

const uiTe: Ui = {
  tapToBegin: "మొదలుపెట్టడానికి ఎక్కడైనా తాకండి",
  pressToTalk: "మాట్లాడడానికి నొక్కండి",
  listening: "వింటున్నాను",
  speaking: "సహాయ్ మాట్లాడుతోంది",
  checking: "మీరు చెప్పింది చూస్తున్నాను",
  doneSpeaking: "నా మాట అయిపోయింది",
  cancel: "రద్దు చేయి",
  yes: "అవును",
  no: "లేదు",
  orSay: "లేదా ఇలా అనండి",
  touchSensor: "సెన్సార్‌ను తాకండి",
  paid: "చెల్లించబడింది",
  failed: "చెల్లింపు విఫలమైంది",
  noMoneyTaken: "డబ్బు తీసుకోలేదు",
  youSaid: "మీరు అన్నది",
  lastPayment: "చివరి చెల్లింపు",
  startAgain: "మళ్ళీ మొదలుపెట్టు",
  sayYourLanguage: "మీ భాష చెప్పండి",
  repeatAfterMe: "నా తర్వాత చెప్పండి",
  demoBank: "డెమో బ్యాంక్ పొదుపు ఖాతా",
  scanTitle: "QR కోడ్ కోసం చూస్తున్నాను",
  receiptHint: "రసీదు కోసం మళ్ళీ అనండి",
  to: "ఎవరికి",
  pay: "పంపు",
};

const uiKn: Ui = {
  tapToBegin: "ಶುರು ಮಾಡಲು ಎಲ್ಲಿಯಾದರೂ ಮುಟ್ಟಿ",
  pressToTalk: "ಮಾತನಾಡಲು ಒತ್ತಿ",
  listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ",
  speaking: "ಸಹಾಯ್ ಮಾತನಾಡುತ್ತಿದೆ",
  checking: "ನೀವು ಹೇಳಿದ್ದನ್ನು ನೋಡುತ್ತಿದ್ದೇನೆ",
  doneSpeaking: "ನನ್ನ ಮಾತು ಮುಗಿಯಿತು",
  cancel: "ರದ್ದು ಮಾಡಿ",
  yes: "ಹೌದು",
  no: "ಇಲ್ಲ",
  orSay: "ಅಥವಾ ಹೀಗೆ ಹೇಳಿ",
  touchSensor: "ಸೆನ್ಸರ್ ಮುಟ್ಟಿ",
  paid: "ಪಾವತಿಯಾಗಿದೆ",
  failed: "ಪಾವತಿ ವಿಫಲವಾಗಿದೆ",
  noMoneyTaken: "ಯಾವುದೇ ಹಣ ಕಡಿತವಾಗಿಲ್ಲ",
  youSaid: "ನೀವು ಹೇಳಿದ್ದು",
  lastPayment: "ಕೊನೆಯ ಪಾವತಿ",
  startAgain: "ಮತ್ತೆ ಶುರು ಮಾಡಿ",
  sayYourLanguage: "ನಿಮ್ಮ ಭಾಷೆ ಹೇಳಿ",
  repeatAfterMe: "ನನ್ನ ನಂತರ ಹೇಳಿ",
  demoBank: "ಡೆಮೊ ಬ್ಯಾಂಕ್ ಉಳಿತಾಯ ಖಾತೆ",
  scanTitle: "QR ಕೋಡ್ ಹುಡುಕುತ್ತಿದ್ದೇನೆ",
  receiptHint: "ರಸೀದಿಗಾಗಿ ಮತ್ತೆ ಎನ್ನಿ",
  to: "ಯಾರಿಗೆ",
  pay: "ಕಳುಹಿಸಿ",
};

const uiBn: Ui = {
  tapToBegin: "শুরু করতে যেকোনো জায়গায় ছুঁয়ে দিন",
  pressToTalk: "কথা বলতে টিপুন",
  listening: "শুনছি",
  speaking: "সহায় বলছে",
  checking: "আপনার কথা বুঝছি",
  doneSpeaking: "আমার বলা শেষ",
  cancel: "বাতিল",
  yes: "হ্যাঁ",
  no: "না",
  orSay: "অথবা বলুন",
  touchSensor: "সেন্সর ছুঁয়ে দিন",
  paid: "পাঠানো হয়েছে",
  failed: "পেমেন্ট ব্যর্থ হয়েছে",
  noMoneyTaken: "কোনো টাকা কাটা হয়নি",
  youSaid: "আপনি বললেন",
  lastPayment: "শেষ পেমেন্ট",
  startAgain: "আবার শুরু করুন",
  sayYourLanguage: "আপনার ভাষা বলুন",
  repeatAfterMe: "আমার পরে বলুন",
  demoBank: "ডেমো ব্যাংক সেভিংস অ্যাকাউন্ট",
  scanTitle: "QR কোড খুঁজছি",
  receiptHint: "রসিদের জন্য আবার বলুন",
  to: "প্রাপক",
  pay: "পাঠান",
};

export const UI: Record<Lang, Ui> = { en: uiEn, hi: uiHi, ta: uiTa, te: uiTe, kn: uiKn, bn: uiBn };

// Five short phrases for the owner's voice profile (setup step S4).
export const ENROL_PHRASES: Record<Lang, string[]> = {
  en: [
    "My voice is my key.",
    "Sahay, pay the shopkeeper.",
    "Today is a good day.",
    "I trust my own voice.",
    "Hey Sahay, help me pay.",
  ],
  hi: [
    "मेरी आवाज़ मेरी पहचान है।",
    "सहाय, दुकानदार को पैसे दो।",
    "आज का दिन अच्छा है।",
    "मुझे अपनी आवाज़ पर भरोसा है।",
    "हे सहाय, मेरी मदद करो।",
  ],
  ta: [
    "என் குரல் என் அடையாளம்.",
    "சகாய், கடைக்காரருக்குப் பணம் கொடு.",
    "இன்று நல்ல நாள்.",
    "என் குரலை நான் நம்புகிறேன்.",
    "ஹே சகாய், எனக்கு உதவு.",
  ],
  te: [
    "నా గొంతే నా గుర్తింపు.",
    "సహాయ్, దుకాణదారుకు డబ్బు ఇవ్వు.",
    "ఈ రోజు మంచి రోజు.",
    "నా గొంతును నేను నమ్ముతాను.",
    "హే సహాయ్, నాకు సహాయం చెయ్యి.",
  ],
  kn: [
    "ನನ್ನ ಧ್ವನಿಯೇ ನನ್ನ ಗುರುತು.",
    "ಸಹಾಯ್, ಅಂಗಡಿಯವರಿಗೆ ಹಣ ಕೊಡು.",
    "ಇಂದು ಒಳ್ಳೆಯ ದಿನ.",
    "ನನ್ನ ಧ್ವನಿಯನ್ನು ನಾನು ನಂಬುತ್ತೇನೆ.",
    "ಹೇ ಸಹಾಯ್, ನನಗೆ ಸಹಾಯ ಮಾಡು.",
  ],
  bn: [
    "আমার কণ্ঠই আমার পরিচয়।",
    "সহায়, দোকানদারকে টাকা দাও।",
    "আজ একটা ভালো দিন।",
    "আমি আমার কণ্ঠে ভরসা করি।",
    "হে সহায়, আমাকে সাহায্য করো।",
  ],
};

// "Hey Sahay" written in each script, used by the rotating wake-word hint.
export const WAKE_WORDS = ["Hey Sahay", "हे सहाय", "ஹே சகாய்", "హే సహాయ్", "ಹೇ ಸಹಾಯ್", "হে সহায়"];
