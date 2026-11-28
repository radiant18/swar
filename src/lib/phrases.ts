export const LANGS = {
  en: { name: "English", native: "English", locale: "en-IN" },
  hi: { name: "Hindi", native: "हिन्दी", locale: "hi-IN" },
  ta: { name: "Tamil", native: "தமிழ்", locale: "ta-IN" },
  bn: { name: "Bengali", native: "বাংলা", locale: "bn-IN" },
  te: { name: "Telugu", native: "తెలుగు", locale: "te-IN" },
  mr: { name: "Marathi", native: "मराठी", locale: "mr-IN" },
} as const;
export type Lang = keyof typeof LANGS;
export const LANG_CODES = Object.keys(LANGS) as Lang[];

type T = Record<Lang, string>;
export type Starter = { key: string; icon: string; meaning: string; label: T; sentence: T };

// The everyday phrases the family records first. Labels are short (for buttons),
// sentences are what Swar says out loud to the listener.
export const STARTERS: Starter[] = [
  {
    key: "water", icon: "water", meaning: "I need water",
    label: { en: "Water", hi: "पानी", ta: "தண்ணீர்", bn: "জল", te: "నీళ్ళు", mr: "पाणी" },
    sentence: { en: "I need water, please.", hi: "मुझे पानी चाहिए।", ta: "எனக்கு தண்ணீர் வேண்டும்.", bn: "আমার জল চাই।", te: "నాకు నీళ్ళు కావాలి.", mr: "मला पाणी हवं आहे." },
  },
  {
    key: "pain", icon: "pain", meaning: "I am in pain",
    label: { en: "Pain", hi: "दर्द", ta: "வலி", bn: "ব্যথা", te: "నొప్పి", mr: "वेदना" },
    sentence: { en: "I am in pain. Please help me.", hi: "मुझे दर्द हो रहा है, मेरी मदद कीजिए।", ta: "எனக்கு வலிக்கிறது, உதவி செய்யுங்கள்.", bn: "আমার ব্যথা করছে, আমাকে সাহায্য করুন।", te: "నాకు నొప్పిగా ఉంది, సహాయం చేయండి.", mr: "मला दुखत आहे, कृपया मदत करा." },
  },
  {
    key: "son", icon: "call", meaning: "Call my son",
    label: { en: "Call son", hi: "बेटे को फ़ोन", ta: "மகனுக்கு ஃபோன்", bn: "ছেলেকে ফোন", te: "అబ్బాయికి ఫోన్", mr: "मुलाला फोन" },
    sentence: { en: "Please call my son.", hi: "कृपया मेरे बेटे को फ़ोन कीजिए।", ta: "என் மகனுக்கு ஃபோன் பண்ணுங்கள்.", bn: "আমার ছেলেকে ফোন করুন।", te: "మా అబ్బాయికి ఫోన్ చేయండి.", mr: "माझ्या मुलाला फोन करा." },
  },
  {
    key: "medicine", icon: "medicine", meaning: "I need my medicine",
    label: { en: "Medicine", hi: "दवाई", ta: "மருந்து", bn: "ওষুধ", te: "మందులు", mr: "औषध" },
    sentence: { en: "I need my medicine.", hi: "मुझे मेरी दवाई चाहिए।", ta: "எனக்கு என் மருந்து வேண்டும்.", bn: "আমার ওষুধ চাই।", te: "నాకు నా మందులు కావాలి.", mr: "मला माझं औषध हवं आहे." },
  },
  {
    key: "toilet", icon: "toilet", meaning: "I need the toilet",
    label: { en: "Toilet", hi: "शौचालय", ta: "கழிப்பறை", bn: "টয়লেট", te: "టాయిలెట్", mr: "शौचालय" },
    sentence: { en: "I need to use the toilet.", hi: "मुझे शौचालय जाना है।", ta: "நான் கழிப்பறைக்குப் போக வேண்டும்.", bn: "আমি টয়লেটে যাব।", te: "నేను టాయిలెట్‌కి వెళ్ళాలి.", mr: "मला शौचालयात जायचं आहे." },
  },
  {
    key: "food", icon: "food", meaning: "I am hungry",
    label: { en: "Food", hi: "खाना", ta: "சாப்பாடு", bn: "খাবার", te: "భోజనం", mr: "जेवण" },
    sentence: { en: "I am hungry. I need food, please.", hi: "मुझे भूख लगी है, खाना चाहिए।", ta: "எனக்கு பசிக்கிறது, சாப்பாடு வேண்டும்.", bn: "আমার খিদে পেয়েছে, খাবার চাই।", te: "నాకు ఆకలిగా ఉంది, భోజనం కావాలి.", mr: "मला भूक लागली आहे, जेवण हवं आहे." },
  },
  {
    key: "cost", icon: "cost", meaning: "How much does this cost?",
    label: { en: "Price?", hi: "कितने का?", ta: "எவ்வளவு?", bn: "দাম কত?", te: "ఎంత?", mr: "किती?" },
    sentence: { en: "How much does this cost?", hi: "यह कितने का है?", ta: "இது எவ்வளவு?", bn: "এটার দাম কত?", te: "ఇది ఎంత?", mr: "हे किती रुपयांचं आहे?" },
  },
  {
    key: "rest", icon: "rest", meaning: "I want to rest",
    label: { en: "Rest", hi: "आराम", ta: "ஓய்வு", bn: "বিশ্রাম", te: "విశ్రాంతి", mr: "आराम" },
    sentence: { en: "I am tired. I want to rest.", hi: "मुझे आराम करना है।", ta: "எனக்கு ஓய்வு வேண்டும்.", bn: "আমি বিশ্রাম নিতে চাই।", te: "నాకు విశ్రాంతి కావాలి.", mr: "मला आराम करायचा आहे." },
  },
  {
    key: "home", icon: "home", meaning: "I want to go home",
    label: { en: "Go home", hi: "घर", ta: "வீடு", bn: "বাড়ি", te: "ఇల్లు", mr: "घर" },
    sentence: { en: "I want to go home.", hi: "मुझे घर जाना है।", ta: "நான் வீட்டுக்குப் போக வேண்டும்.", bn: "আমি বাড়ি যেতে চাই।", te: "నేను ఇంటికి వెళ్ళాలి.", mr: "मला घरी जायचं आहे." },
  },
  {
    key: "thanks", icon: "thanks", meaning: "Thank you",
    label: { en: "Thank you", hi: "धन्यवाद", ta: "நன்றி", bn: "ধন্যবাদ", te: "ధన్యవాదాలు", mr: "धन्यवाद" },
    sentence: { en: "Thank you so much.", hi: "बहुत-बहुत धन्यवाद।", ta: "மிக்க நன்றி.", bn: "অনেক ধন্যবাদ।", te: "చాలా ధన్యవాదాలు.", mr: "खूप खूप धन्यवाद." },
  },
];

export const HELP: T = {
  en: "I need help. Please help me.",
  hi: "मुझे मदद चाहिए, कृपया मेरी मदद कीजिए।",
  ta: "எனக்கு உதவி வேண்டும், தயவுசெய்து உதவுங்கள்.",
  bn: "আমার সাহায্য দরকার, দয়া করে আমাকে সাহায্য করুন।",
  te: "నాకు సహాయం కావాలి, దయచేసి సహాయం చేయండి.",
  mr: "मला मदत हवी आहे, कृपया मदत करा.",
};

export const CONTEXTS = [
  { key: "home", icon: "home", label: "Home" },
  { key: "hospital", icon: "hospital", label: "Hospital" },
  { key: "pharmacy", icon: "medicine", label: "Pharmacy" },
  { key: "shop", icon: "shop", label: "Shop" },
  { key: "bank", icon: "bank", label: "Bank" },
  { key: "call", icon: "call", label: "On a call" },
] as const;
export type ContextKey = (typeof CONTEXTS)[number]["key"];
