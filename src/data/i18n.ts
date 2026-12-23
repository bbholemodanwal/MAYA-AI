import type { AgentMode, LanguageMode, ResponseTone } from '../types/chat';
import type { MicErrorCode } from '../utils/voiceState';

export interface QuickPrompt {
  id: string;
  label: string;
  detail: string;
  prompt: string;
  agent?: AgentMode;
  useSearch?: boolean;
  action?: 'image';
}

export interface AgentMeta {
  id: AgentMode;
  name: string;
  shortName: string;
  description: string;
}

export const AGENT_OPTIONS: AgentMeta[] = [
  {
    id: 'general',
    name: 'General Assistant',
    shortName: 'General',
    description: 'Balanced everyday conversation in English, Hindi, or Hinglish',
  },
  {
    id: 'research',
    name: 'Research Agent',
    shortName: 'Research',
    description: 'Live web search with reliable source citations and summaries',
  },
  {
    id: 'study',
    name: 'Study Coach',
    shortName: 'Study',
    description: 'Step-by-step lessons, analogies, notes, and quick quizzes',
  },
  {
    id: 'coding',
    name: 'Coding Agent',
    shortName: 'Coding',
    description: 'Clean code generation, debugging, architecture, and explanations',
  },
  {
    id: 'planning',
    name: 'Planning Agent',
    shortName: 'Planning',
    description: 'Actionable schedules, study plans, task lists, and reminders',
  },
];

export interface UIStrings {
  newChat: string;
  searchPlaceholder: string;
  noChatsFound: string;
  noChatsYet: string;
  today: string;
  yesterday: string;
  earlier: string;
  settings: string;
  languageLabel: string;
  languageAuto: string;
  languageEn: string;
  languageHi: string;
  languageHinglish: string;
  toneLabel: string;
  toneDescriptions: Record<ResponseTone, string>;
  toneNames: Record<ResponseTone, string>;
  autoSpeakTitle: string;
  autoSpeakDesc: string;
  autoVoiceOn: string;
  autoVoiceOff: string;
  autoVoiceToggleAria: string;
  continuousVoiceTitle: string;
  continuousVoiceDesc: string;
  handsFreeTitle: string;
  handsFreeShort: string;
  handsFreeOpenAria: string;
  handsFreeEnd: string;
  handsFreePause: string;
  handsFreeResume: string;
  handsFreeSendNow: string;
  handsFreeInterrupt: string;
  handsFreeMicActive: string;
  handsFreeMicOff: string;
  handsFreeHintListening: string;
  handsFreeHintThinking: string;
  handsFreeHintSpeaking: string;
  handsFreeHintPaused: string;
  handsFreeHintPermission: string;
  handsFreeHintIdle: string;
  handsFreeStatusListening: string;
  handsFreeStatusProcessing: string;
  handsFreeStatusThinking: string;
  handsFreeStatusSpeaking: string;
  handsFreeStatusPaused: string;
  handsFreeStatusRequesting: string;
  handsFreeStatusError: string;
  handsFreeStatusIdle: string;
  handsFreeStartBtn: string;
  handsFreePermissionDenied: string;
  handsFreePermissionUnsupported: string;
  handsFreeBackgroundNoticeTitle: string;
  handsFreeBackgroundNoticeBody: string;
  handsFreeNoSpeechTip: string;
  handsFreeBackgroundPausedNote: string;
  handsFreeYouSaidLabel: string;
  handsFreeMayaReplyLabel: string;
  clearHistory: string;
  clearConfirmTitle: string;
  clearConfirmAction: string;
  cancel: string;
  close: string;
  greetingHeading: string;
  greetingSubtitle: string;
  composerPlaceholder: string;
  sendAria: string;
  stopAria: string;
  micStartAria: string;
  micStopAria: string;
  listeningText: string;
  copyAria: string;
  copiedText: string;
  speakAria: string;
  stopSpeakAria: string;
  retryText: string;
  thinkingText: string;
  openHistoryAria: string;
  closeHistoryAria: string;
  deleteChatPrefix: string;
  installApp: string;
  installIOS: string;
  iosGuideTitle: string;
  iosGuideStep1: string;
  iosGuideStep2: string;
  offlineMessage: string;
  micUnsupported: string;
  quickPrompts: QuickPrompt[];
  disclaimer: string;
  micErrorDetails: Record<MicErrorCode, { title: string; message: string; steps: string[] }>;
}

const EN_STRINGS: UIStrings = {
  newChat: 'New chat',
  searchPlaceholder: 'Search conversations',
  noChatsFound: 'No matching chats',
  noChatsYet: 'Your conversations will appear here',
  today: 'Today',
  yesterday: 'Yesterday',
  earlier: 'Earlier',
  settings: 'Settings',
  languageLabel: 'Language',
  languageAuto: 'Auto',
  languageEn: 'English',
  languageHi: 'हिन्दी',
  languageHinglish: 'Hinglish',
  toneLabel: 'Response style',
  toneNames: {
    concise: 'Concise',
    balanced: 'Balanced',
    detailed: 'Detailed',
  },
  toneDescriptions: {
    concise: 'Short, quick answers',
    balanced: 'Clear everyday replies',
    detailed: 'In-depth explanations',
  },
  autoSpeakTitle: 'Auto voice replies',
  autoSpeakDesc: 'Automatically speak every MAYA AI reply aloud without tapping the speaker icon',
  autoVoiceOn: 'Voice On',
  autoVoiceOff: 'Voice Off',
  autoVoiceToggleAria: 'Toggle automatic voice replies',
  continuousVoiceTitle: 'Continuous hands-free loop',
  continuousVoiceDesc: 'Automatically reopen the mic after MAYA finishes speaking',
  handsFreeTitle: 'Hands-Free Voice',
  handsFreeShort: 'Voice',
  handsFreeOpenAria: 'Start hands-free voice conversation',
  handsFreeEnd: 'End',
  handsFreePause: 'Pause',
  handsFreeResume: 'Resume',
  handsFreeSendNow: 'Send now',
  handsFreeInterrupt: 'Speak now',
  handsFreeMicActive: 'Mic on',
  handsFreeMicOff: 'Mic off',
  handsFreeHintListening: 'Speak in English, Hindi, or Hinglish. I will reply when you pause.',
  handsFreeHintThinking: 'Thinking and preparing your reply…',
  handsFreeHintSpeaking: 'Speaking reply aloud. Tap Speak now to interrupt.',
  handsFreeHintPaused: 'Paused. Microphone is completely off.',
  handsFreeHintPermission: 'Tap Allow when your browser asks for microphone access.',
  handsFreeHintIdle: 'Tap Start to begin a hands-free conversation.',
  handsFreeStatusListening: 'Listening',
  handsFreeStatusProcessing: 'Sending speech',
  handsFreeStatusThinking: 'Thinking',
  handsFreeStatusSpeaking: 'Speaking',
  handsFreeStatusPaused: 'Paused',
  handsFreeStatusRequesting: 'Requesting mic',
  handsFreeStatusError: 'Mic unavailable',
  handsFreeStatusIdle: 'Ready',
  handsFreeStartBtn: 'Start Voice Mode',
  handsFreePermissionDenied:
    'Microphone access was blocked. Allow Microphone in Android/browser site settings, then tap Retry.',
  handsFreePermissionUnsupported:
    'Speech recognition is not available in this browser. Try Chrome on Android or desktop.',
  handsFreeBackgroundNoticeTitle: 'Android microphone privacy & limits',
  handsFreeBackgroundNoticeBody:
    'MAYA AI listens only while this screen is open and Voice Mode is active. Locking your screen or switching apps stops the microphone immediately. Always-on 24-hour wake-word listening requires a native Android foreground service and is unavailable in a web browser.',
  handsFreeNoSpeechTip: 'No speech detected. Tap Resume or speak closer to your microphone.',
  handsFreeBackgroundPausedNote: 'Paused automatically because the app moved to the background.',
  handsFreeYouSaidLabel: 'You',
  handsFreeMayaReplyLabel: 'MAYA AI',
  clearHistory: 'Clear all chats',
  clearConfirmTitle: 'Delete every saved conversation on this device?',
  clearConfirmAction: 'Delete all',
  cancel: 'Cancel',
  close: 'Close',
  greetingHeading: 'Hello',
  greetingSubtitle: 'How can I help you today?',
  composerPlaceholder: 'Type your message here...',
  sendAria: 'Send message',
  stopAria: 'Stop generating',
  micStartAria: 'Start voice input',
  micStopAria: 'Stop voice input',
  listeningText: 'Listening…',
  copyAria: 'Copy reply',
  copiedText: 'Copied',
  speakAria: 'Read reply aloud',
  stopSpeakAria: 'Stop reading aloud',
  retryText: 'Retry',
  thinkingText: 'MAYA is thinking',
  openHistoryAria: 'Open menu',
  closeHistoryAria: 'Close menu',
  deleteChatPrefix: 'Delete conversation',
  installApp: 'Install app',
  installIOS: 'Add to Home Screen',
  iosGuideTitle: 'Install MAYA AI on iPhone',
  iosGuideStep1: 'Tap the Share button in Safari.',
  iosGuideStep2: 'Choose Add to Home Screen.',
  offlineMessage: 'You are offline. Saved chats, tasks, and notes are still available.',
  micUnsupported: 'Voice input is not supported in this browser. Try Chrome on Android or desktop.',
  disclaimer: 'MAYA AI stores chats, memories, and tasks locally on your device.',
  quickPrompts: [
    {
      id: 'content-plan',
      label: 'Create a study or work plan',
      detail: 'for this month',
      prompt: 'Create a practical weekly study and productivity plan for this month with daily priorities.',
      agent: 'planning',
    },
    {
      id: 'web-weather',
      label: 'Latest news & live',
      detail: 'web updates today',
      prompt: 'Search the web for today’s top technology and India news headlines with reliable sources.',
      agent: 'research',
      useSearch: true,
    },
    {
      id: 'analyze-image',
      label: 'Analyze an image or',
      detail: 'screenshot with AI',
      prompt: '',
      action: 'image',
    },
    {
      id: 'write-email',
      label: 'Help me write a polite',
      detail: 'message or email',
      prompt: 'Help me write a concise, polite message to my team sharing today’s progress and next steps.',
      agent: 'general',
    },
  ],
  micErrorDetails: {
    'permission-denied': {
      title: 'Microphone permission blocked',
      message: 'Your browser or Android system blocked microphone access for this site.',
      steps: [
        'On Android Chrome: tap the lock/tune icon in the address bar → Permissions → Microphone → Allow.',
        'If still blocked: open Android Settings → Apps → Chrome → Permissions → Microphone → Allow only while using the app.',
        'Reload this page or tap Retry below to request permission again.',
      ],
    },
    'iframe-blocked': {
      title: 'Microphone blocked in embedded preview',
      message:
        'This embedded preview frame cannot access your microphone right now. Open MAYA AI directly in Chrome or check site microphone permissions.',
      steps: [
        'Open the app URL directly in its own Chrome tab (HTTPS required).',
        'Tap Allow when Chrome prompts for Microphone permission.',
        'Return here or tap Retry below after granting access.',
      ],
    },
    'audio-capture': {
      title: 'Microphone is busy or unavailable',
      message: 'Another app (call, recorder, or voice assistant) may be using your microphone.',
      steps: [
        'Close any active voice calls, camera, or recording apps.',
        'Check Bluetooth headsets or wired earbuds if connected.',
        'Tap Retry to reconnect your microphone.',
      ],
    },
    'not-found': {
      title: 'No microphone detected',
      message: 'Your device did not report an available microphone input.',
      steps: [
        'Connect a microphone or headset and verify system audio settings.',
        'Tap Retry once a microphone is connected.',
      ],
    },
    network: {
      title: 'Voice recognition network error',
      message: 'Speech recognition requires an active internet connection in this browser.',
      steps: [
        'Check your Wi-Fi or mobile data connection.',
        'Tap Retry to start listening again.',
      ],
    },
    unsupported: {
      title: 'Speech recognition unavailable',
      message:
        'This browser does not support built-in speech recognition. Google Chrome on Android, Edge, or desktop Chrome is recommended.',
      steps: [
        'Open MAYA AI in Google Chrome on Android or desktop.',
        'You can still type normally and hear automatic spoken replies.',
      ],
    },
    'no-speech': {
      title: 'No speech heard',
      message: 'MAYA paused because no voice was detected.',
      steps: [
        'Speak clearly closer to your phone microphone.',
        'Tap Resume or Retry to listen again.',
      ],
    },
    unknown: {
      title: 'Could not start microphone',
      message: 'An unexpected audio error occurred while starting voice input.',
      steps: [
        'Verify Microphone permission is allowed for this site.',
        'Tap Retry to try again.',
      ],
    },
  },
};

const HI_STRINGS: UIStrings = {
  ...EN_STRINGS,
  newChat: 'नई बातचीत',
  searchPlaceholder: 'बातचीत खोजें',
  noChatsFound: 'कोई बातचीत नहीं मिली',
  noChatsYet: 'आपकी पुरानी बातचीत यहाँ दिखाई देगी',
  today: 'आज',
  yesterday: 'कल',
  earlier: 'पहले',
  settings: 'सेटिंग्स',
  languageLabel: 'भाषा',
  languageAuto: 'ऑटो',
  languageEn: 'English',
  languageHi: 'हिन्दी',
  languageHinglish: 'Hinglish',
  toneLabel: 'जवाब का अंदाज़',
  toneNames: {
    concise: 'संक्षिप्त',
    balanced: 'संतुलित',
    detailed: 'विस्तृत',
  },
  toneDescriptions: {
    concise: 'छोटे और तेज़ जवाब',
    balanced: 'सरल और स्पष्ट उत्तर',
    detailed: 'गहराई से समझाने वाले जवाब',
  },
  autoSpeakTitle: 'अपने आप आवाज़ में जवाब',
  autoSpeakDesc: 'MAYA AI का हर जवाब बिना बटन दबाए बोलकर सुनाया जाए',
  autoVoiceOn: 'आवाज़ चालू',
  autoVoiceOff: 'आवाज़ बंद',
  autoVoiceToggleAria: 'अपने आप बोलकर जवाब चालू या बंद करें',
  continuousVoiceTitle: 'लगातार हैंड्स-फ़्री बातचीत',
  continuousVoiceDesc: 'MAYA का जवाब पूरा होने पर माइक अपने आप फिर खुले',
  handsFreeTitle: 'हैंड्स-फ़्री वॉइस',
  handsFreeShort: 'वॉइस',
  handsFreeOpenAria: 'हैंड्स-फ़्री वॉइस बातचीत शुरू करें',
  handsFreeEnd: 'बंद करें',
  handsFreePause: 'रोकें',
  handsFreeResume: 'फिर शुरू करें',
  handsFreeSendNow: 'अभी भेजें',
  handsFreeInterrupt: 'अब बोलें',
  handsFreeMicActive: 'माइक चालू',
  handsFreeMicOff: 'माइक बंद',
  handsFreeHintListening: 'हिन्दी, English या Hinglish में बोलें। रुकने पर MAYA जवाब देगी।',
  handsFreeHintThinking: 'आपका जवाब तैयार हो रहा है…',
  handsFreeHintSpeaking: 'जवाब बोलकर सुना रही हूँ। बीच में बोलने के लिए "अब बोलें" दबाएँ।',
  handsFreeHintPaused: 'रुका हुआ है। माइक्रोफ़ोन पूरी तरह बंद है।',
  handsFreeHintPermission: 'ब्राउज़र पूछे तो माइक्रोफ़ोन की अनुमति दें।',
  handsFreeStatusListening: 'सुन रही हूँ',
  handsFreeStatusProcessing: 'संदेश भेज रही हूँ',
  handsFreeStatusThinking: 'सोच रही हूँ',
  handsFreeStatusSpeaking: 'बोल रही हूँ',
  handsFreeStatusPaused: 'रुका हुआ',
  handsFreeStatusRequesting: 'माइक अनुमति',
  handsFreeStatusError: 'माइक उपलब्ध नहीं',
  handsFreeStatusIdle: 'तैयार',
  handsFreePermissionDenied:
    'माइक्रोफ़ोन की अनुमति बंद है। Android/ब्राउज़र सेटिंग्स में माइक चालू करें और दोबारा कोशिश करें।',
  handsFreeBackgroundNoticeTitle: 'Android माइक्रोफ़ोन सुरक्षा और सीमाएँ',
  handsFreeBackgroundNoticeBody:
    'MAYA AI केवल तभी सुनती है जब यह स्क्रीन खुली हो। स्क्रीन लॉक या ऐप बदलने पर माइक तुरंत बंद हो जाता है। 24 घंटे बैकग्राउंड वेक-वर्ड के लिए नेटिव Android ऐप ज़रूरी होता है।',
  clearHistory: 'सभी बातचीत हटाएँ',
  clearConfirmTitle: 'क्या आप इस डिवाइस की सभी सहेजी गई बातचीत हटाना चाहते हैं?',
  clearConfirmAction: 'सब हटाएँ',
  cancel: 'रद्द करें',
  close: 'बंद करें',
  greetingHeading: 'नमस्ते',
  greetingSubtitle: 'आज मैं आपकी कैसे मदद कर सकती हूँ?',
  composerPlaceholder: 'यहाँ अपना संदेश लिखें...',
  sendAria: 'संदेश भेजें',
  stopAria: 'रोकें',
  micStartAria: 'बोलकर लिखें',
  micStopAria: 'रिकॉर्डिंग रोकें',
  listeningText: 'सुन रही हूँ…',
  retryText: 'दोबारा कोशिश करें',
  thinkingText: 'MAYA सोच रही है',
  disclaimer: 'MAYA AI आपकी बातचीत, यादें और कार्य इसी डिवाइस पर सहेजती है।',
  quickPrompts: [
    {
      id: 'content-plan',
      label: 'इस महीने का पढ़ाई या काम का',
      detail: 'प्लान बनाओ',
      prompt: 'इस महीने के लिए एक आसान और असरदार पढ़ाई व काम की समय-सारिणी बनाओ।',
      agent: 'planning',
    },
    {
      id: 'web-weather',
      label: 'ताज़ा खबरें और लाइव',
      detail: 'वेब अपडेट खोजो',
      prompt: 'आज की प्रमुख भारत और टेक्नोलॉजी खबरें विश्वसनीय स्रोतों के साथ बताओ।',
      agent: 'research',
      useSearch: true,
    },
    {
      id: 'analyze-image',
      label: 'कोई फोटो या स्क्रीनशॉट',
      detail: 'समझाओ',
      prompt: '',
      action: 'image',
    },
    {
      id: 'write-email',
      label: 'टीम या मैनेजर के लिए विनम्र',
      detail: 'संदेश लिखो',
      prompt: 'कल की छुट्टी के लिए मेरे मैनेजर को भेजने हेतु एक छोटा और विनम्र संदेश लिखो।',
      agent: 'general',
    },
  ],
  micErrorDetails: {
    'permission-denied': {
      title: 'माइक्रोफ़ोन अनुमति बंद है',
      message: 'ब्राउज़र या Android ने माइक्रोफ़ोन की अनुमति रोक दी है।',
      steps: [
        'Android Chrome में एड्रेस बार के लॉक आइकन पर टैप करें → Permissions → Microphone → Allow चुनें।',
        'फिर भी समस्या हो तो Android Settings → Apps → Chrome → Permissions → Microphone चालू करें।',
        'नीचे "दोबारा कोशिश करें" बटन दबाएँ।',
      ],
    },
    'iframe-blocked': {
      title: 'प्रीव्यू फ़्रेम में माइक बंद है',
      message: 'इस एम्बेडेड प्रीव्यू विंडो में माइक ब्लॉक हो सकता है। ऐप को सीधे Chrome टैब में खोलें।',
      steps: [
        'ऐप को सीधे Google Chrome के नए टैब (HTTPS) में खोलें।',
        'माइक अनुमति पूछने पर Allow दबाएँ।',
        'फिर नीचे "दोबारा कोशिश करें" पर टैप करें।',
      ],
    },
    'audio-capture': {
      title: 'माइक्रोफ़ोन किसी दूसरे ऐप में चालू है',
      message: 'कोई कॉल, कैमरा या रिकॉर्डिंग ऐप अभी माइक का उपयोग कर रहा है।',
      steps: ['अन्य ऑडियो/कॉल ऐप बंद करें।', 'नीचे "दोबारा कोशिश करें" दबाएँ।'],
    },
    'not-found': {
      title: 'माइक्रोफ़ोन नहीं मिला',
      message: 'डिवाइस पर कोई सक्रिय माइक्रोफ़ोन नहीं मिला।',
      steps: ['हेडसेट या माइक्रोफ़ोन चेक करें और फिर प्रयास करें।'],
    },
    network: {
      title: 'वॉइस नेटवर्क त्रुटि',
      message: 'वॉइस पहचान के लिए इंटरनेट कनेक्शन आवश्यक है।',
      steps: ['Wi-Fi या मोबाइल डेटा जांचें और दोबारा प्रयास करें।'],
    },
    unsupported: {
      title: 'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं',
      message: 'कृपया Android या डेस्कटॉप पर Google Chrome का उपयोग करें।',
      steps: ['टाइप करके चैट जारी रख सकते हैं, बोलकर जवाब अपने आप मिलेगा।'],
    },
    'no-speech': {
      title: 'आवाज़ नहीं सुनाई दी',
      message: 'कोई आवाज़ न मिलने के कारण माइक रुक गया।',
      steps: ['माइक के थोड़ा पास बोलें और दोबारा शुरू करें।'],
    },
    unknown: {
      title: 'माइक शुरू नहीं हो सका',
      message: 'ऑडियो शुरू करने में अस्थायी समस्या आई।',
      steps: ['माइक्रोफ़ोन अनुमति जांचें और दोबारा प्रयास करें।'],
    },
  },
};

export function getUIStrings(mode: LanguageMode): UIStrings {
  return mode === 'hi' ? HI_STRINGS : EN_STRINGS;
}
