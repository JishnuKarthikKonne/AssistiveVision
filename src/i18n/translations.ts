import type { LanguageCode } from '../config/appConfig';

export type FaceDirectionKey = 'left' | 'ahead' | 'right';
export type ProximityKey = 'nearby' | 'veryClose';

export interface AppTranslations {
  languagePill: string;
  languageName: string;
  header: {
    apiKey: string;
    apiKeySavedAria: string;
    apiKeySetupAria: string;
    settings: string;
    settingsAria: string;
    languageAria: string;
  };
  statusBar: {
    camLabel: string;
    camStarting: string;
    camReady: string;
    camError: string;
    radarLabel: string;
    radarReady: string;
    radarOff: string;
    radarLoading: string;
    radarError: string;
    scanning: string;
    analyzing: string;
  };
  camera: {
    startingCamera: string;
    tapToRetry: string;
    requiresHttps: string;
    permissionDenied: string;
    cameraBusy: string;
    noCamera: string;
    timedOut: string;
    unableToStart: string;
    notReadyFrame: string;
    notReadyPreview: string;
    switchedTo: string;
  };
  radar: {
    onButton: string;
    offButton: string;
    startingButton: string;
    laneLeftShort: string;
    laneCenterShort: string;
    laneRightShort: string;
    laneLeft: string;
    laneCenter: string;
    laneRight: string;
    laneClear: string;
    laneWarning: string;
    laneCritical: string;
    activeSpeech: string;
    pausedSpeech: string;
    errorSpeech: string;
    stepLeft: string;
    stepRight: string;
    stopBlocked: string;
    pathClear: string;
    veryCloseAheadLeft: string;
    veryCloseAheadRight: string;
    nearby: string;
    veryClose: string;
    aheadTag: string;
    onYourLeft: string;
    directlyAhead: string;
    onYourRight: string;
    sideAlertTemplate: string;
    stairsUp: string;
    stairsDown: string;
    curbDrop: string;
    stepHazardHud: string;
    objects: Record<string, string>;
  };
  actions: {
    readThis: string;
    readThisSub: string;
    describe: string;
    describeSub: string;
    voiceAssistant: string;
    voiceAssistantSub: string;
    listening: string;
    listeningSub: string;
    repeat: string;
    close: string;
  };
  captions: {
    textCurrencyTitle: string;
    textCurrencyLoading: string;
    sceneTitle: string;
    sceneLoading: string;
    qaTitle: string;
    qaLoadingPrefix: string;
    apiKeyRequiredTitle: string;
    cameraNotReadyTitle: string;
    analysisErrorTitle: string;
    voiceAssistantTitle: string;
    faceRecTitle: string;
    recognizedPersonTitle: string;
  };
  announcements: {
    tapToStart: string;
    orientation: string;
    stillAnalyzing: string;
    setApiKeyFirst: string;
    nothingToRepeat: string;
    sonarEnabled: string;
    sonarMuted: string;
    wearableEnabled: string;
    wearablePaused: string;
    languageChanged: string;
    voiceUnavailable: string;
    noSavedContactsInFront: string;
    faceRecError: string;
    personDirectionTemplate: string;
    noSpeechHeard: string;
    micDenied: string;
    noMicDetected: string;
    voiceError: string;
  };
  apiModal: {
    title: string;
    closeAria: string;
    description: string;
    inputLabel: string;
    showAria: string;
    hideAria: string;
    saveKey: string;
    testKey: string;
    testing: string;
    clearKey: string;
    close: string;
    enterKeyFirst: string;
    verifiedActive: string;
    savedSpeech: string;
    clearedSpeech: string;
  };
  settingsModal: {
    title: string;
    closeAria: string;
    switchCamera: string;
    activePrefix: string;
    cycle: string;
    stereoSonar: string;
    stereoSonarSub: string;
    wearableControls: string;
    wearableControlsSub: string;
    stepStairAlerts: string;
    stepStairAlertsSub: string;
    savedContacts: string;
    savedContactsSub: string;
    on: string;
    off: string;
    manage: string;
    close: string;
  };
  contactsModal: {
    title: string;
    closeAria: string;
    privacyNotice: string;
    nameLabel: string;
    namePlaceholder: string;
    consentLabel: string;
    captureAndSave: string;
    capturing: string;
    savedContactsHeader: string;
    emptyState: string;
    consentBadge: string;
    deleteBtn: string;
    close: string;
    enterNameFirst: string;
    grantConsentFirst: string;
    savedSuccessTemplate: string;
    removedTemplate: string;
    noClearFace: string;
    multipleFaces: string;
    captureFailed: string;
  };
}

const EN_OBJECTS: Record<string, string> = {
  person: 'person',
  chair: 'chair',
  'dining table': 'table',
  table: 'table',
  couch: 'couch',
  bed: 'bed',
  bench: 'bench',
  bicycle: 'bicycle',
  motorcycle: 'motorcycle',
  car: 'car',
  bus: 'bus',
  truck: 'truck',
  door: 'door',
  stairs: 'stairs',
  bottle: 'bottle',
  water: 'water bottle',
  'cell phone': 'phone',
  phone: 'phone',
  seat: 'chair',
  cup: 'cup',
  book: 'book',
  backpack: 'bag',
  handbag: 'bag',
  suitcase: 'bag',
  bag: 'bag',
  laptop: 'laptop',
  tv: 'TV',
  'potted plant': 'plant',
  dog: 'dog',
  cat: 'cat',
  'stop sign': 'stop sign',
  'traffic light': 'traffic light',
  umbrella: 'umbrella',
  refrigerator: 'fridge',
  obstacle: 'obstacle',
};

const HI_OBJECTS: Record<string, string> = {
  person: 'व्यक्ति',
  chair: 'कुर्सी',
  'dining table': 'मेज़',
  table: 'मेज़',
  couch: 'सोफा',
  bed: 'बिस्तर',
  bench: 'बेंच',
  bicycle: 'साइकिल',
  motorcycle: 'मोटरसाइकिल',
  car: 'कार',
  bus: 'बस',
  truck: 'ट्रक',
  door: 'दरवाज़ा',
  stairs: 'सीढ़ियाँ',
  bottle: 'बोतल',
  water: 'पानी की बोतल',
  'cell phone': 'फ़ोन',
  phone: 'फ़ोन',
  seat: 'कुर्सी',
  cup: 'कप',
  book: 'किताब',
  backpack: 'बैग',
  handbag: 'बैग',
  suitcase: 'सूटकेस',
  bag: 'बैग',
  laptop: 'लैपटॉप',
  tv: 'टीवी',
  'potted plant': 'गमला',
  dog: 'कुत्ता',
  cat: 'बिल्ली',
  'stop sign': 'स्टॉप साइन',
  'traffic light': 'ट्रैफ़िक लाइट',
  umbrella: 'छाता',
  refrigerator: 'फ्रिज',
  obstacle: 'बाधा',
};

const TA_OBJECTS: Record<string, string> = {
  person: 'நபர்',
  chair: 'நாற்காலி',
  'dining table': 'மேசை',
  table: 'மேசை',
  couch: 'சோபா',
  bed: 'படுக்கை',
  bench: 'பெஞ்ச்',
  bicycle: 'சைக்கிள்',
  motorcycle: 'மோட்டார் சைக்கிள்',
  car: 'கார்',
  bus: 'பஸ்',
  truck: 'லாரி',
  door: 'கதவு',
  stairs: 'படிகள்',
  bottle: 'பாட்டில்',
  water: 'தண்ணீர் பாட்டில்',
  'cell phone': 'போன்',
  phone: 'போன்',
  seat: 'நாற்காலி',
  cup: 'கப்',
  book: 'புத்தகம்',
  backpack: 'பை',
  handbag: 'பை',
  suitcase: 'சூட்கேஸ்',
  bag: 'பை',
  laptop: 'மடிக்கணினி',
  tv: 'டிவி',
  'potted plant': 'செடி',
  dog: 'நாய்',
  cat: 'பூனை',
  'stop sign': 'நிறுத்தக் குறி',
  'traffic light': 'போக்குவரத்து விளக்கு',
  umbrella: 'குடை',
  refrigerator: 'குளிர்சாதன பெட்டி',
  obstacle: 'தடை',
};

const TE_OBJECTS: Record<string, string> = {
  person: 'వ్యక్తి',
  chair: 'కుర్చీ',
  'dining table': 'బల్ల',
  table: 'బల్ల',
  couch: 'సోఫా',
  bed: 'మంచం',
  bench: 'బెంచ్',
  bicycle: 'సైకిల్',
  motorcycle: 'మోటార్ సైకిల్',
  car: 'కారు',
  bus: 'బస్సు',
  truck: 'లారీ',
  door: 'తలుపు',
  stairs: 'మెట్లు',
  bottle: 'సీసా',
  water: 'నీళ్ళ సీసా',
  'cell phone': 'ఫోన్',
  phone: 'ఫోన్',
  seat: 'కుర్చీ',
  cup: 'కప్పు',
  book: 'పుస్తకం',
  backpack: 'బ్యాగ్',
  handbag: 'బ్యాగ్',
  suitcase: 'సూట్‌కేస్',
  bag: 'బ్యాగ్',
  laptop: 'ల్యాప్‌టాప్',
  tv: 'టీవీ',
  'potted plant': 'మొక్క',
  dog: 'కుక్క',
  cat: 'పిల్లి',
  'stop sign': 'స్టాప్ గుర్తు',
  'traffic light': 'ట్రాఫిక్ లైట్',
  umbrella: 'గొడుగు',
  refrigerator: 'ఫ్రిజ్',
  obstacle: 'అడ్డంకి',
};

const KN_OBJECTS: Record<string, string> = {
  person: 'ವ್ಯಕ್ತಿ',
  chair: 'ಕುರ್ಚಿ',
  'dining table': 'ಮೇಜು',
  table: 'ಮೇಜು',
  couch: 'ಸೋಫಾ',
  bed: 'ಹಾಸಿಗೆ',
  bench: 'ಬೆಂಚ್',
  bicycle: 'ಸೈಕಲ್',
  motorcycle: 'ಬೈಕ್',
  car: 'ಕಾರು',
  bus: 'ಬಸ್',
  truck: 'ಲಾರಿ',
  door: 'ಬಾಗಿಲು',
  stairs: 'ಮೆಟ್ಟಿಲು',
  bottle: 'ಬಾಟಲಿ',
  water: 'ನೀರಿನ ಬಾಟಲಿ',
  'cell phone': 'ಫೋನ್',
  phone: 'ಫೋನ್',
  seat: 'ಕುರ್ಚಿ',
  cup: 'ಕಪ್',
  book: 'ಪುಸ್ತಕ',
  backpack: 'ಬ್ಯಾಗ್',
  handbag: 'ಬ್ಯಾಗ್',
  suitcase: 'ಸೂಟ್‌ಕೇಸ್',
  bag: 'ಬ್ಯಾಗ್',
  laptop: 'ಲ್ಯಾಪ್‌ಟಾಪ್',
  tv: 'ಟಿವಿ',
  'potted plant': 'ಗಿಡ',
  dog: 'ನಾಯಿ',
  cat: 'ಬೆಕ್ಕು',
  'stop sign': 'ನಿಲುಗಡೆ ಚಿಹ್ನೆ',
  'traffic light': 'ಟ್ರಾಫಿಕ್ ಲೈಟ್',
  umbrella: 'ಕೊಡೆ',
  refrigerator: 'ಫ್ರಿಡ್ಜ್',
  obstacle: 'ಅಡೆತಡೆ',
};

const ML_OBJECTS: Record<string, string> = {
  person: 'ആൾ',
  chair: 'കസേര',
  'dining table': 'മേശ',
  table: 'മേശ',
  couch: 'സോഫ',
  bed: 'കട്ടിൽ',
  bench: 'ബെഞ്ച്',
  bicycle: 'സൈക്കിൾ',
  motorcycle: 'ബൈക്ക്',
  car: 'കാർ',
  bus: 'ബസ്',
  truck: 'ലോറി',
  door: 'വാതിൽ',
  stairs: 'പടികൾ',
  bottle: 'കുപ്പി',
  water: 'വെള്ളക്കുപ്പി',
  'cell phone': 'ഫോൺ',
  phone: 'ഫോൺ',
  seat: 'കസേര',
  cup: 'കപ്പ്',
  book: 'പുസ്തകം',
  backpack: 'ബാഗ്',
  handbag: 'ബാഗ്',
  suitcase: 'സ്യൂട്ട്കേസ്',
  bag: 'ബാഗ്',
  laptop: 'ലാപ്ടോപ്പ്',
  tv: 'ടിവി',
  'potted plant': 'ചെടി',
  dog: 'നായ',
  cat: 'പൂച്ച',
  'stop sign': 'സ്റ്റോപ്പ് ബോർഡ്',
  'traffic light': 'ട്രാഫിക് ലൈറ്റ്',
  umbrella: 'കുട',
  refrigerator: 'ഫ്രിഡ്ജ്',
  obstacle: 'തടസ്സം',
};

export const TRANSLATIONS: Record<LanguageCode, AppTranslations> = {
  'en-US': {
    languagePill: 'LANG: EN',
    languageName: 'English',
    header: {
      apiKey: 'API KEY',
      apiKeySavedAria: 'API Key saved. Tap to manage Gemini API key.',
      apiKeySetupAria: 'Configure Gemini API Key',
      settings: 'SETTINGS',
      settingsAria: 'Open Settings: Camera, Sonar, Wearable, and Saved People',
      languageAria: 'Language English. Tap to switch language.',
    },
    statusBar: {
      camLabel: 'CAM',
      camStarting: 'STARTING',
      camReady: 'CAMERA READY',
      camError: 'CAMERA ERROR',
      radarLabel: 'RADAR',
      radarReady: 'RADAR READY',
      radarOff: 'RADAR OFF',
      radarLoading: 'SCANNING…',
      radarError: 'RADAR ERROR',
      scanning: 'SCANNING…',
      analyzing: 'ANALYZING…',
    },
    camera: {
      startingCamera: 'Starting camera…',
      tapToRetry: 'TAP TO RETRY CAMERA',
      requiresHttps: 'Camera requires HTTPS or localhost',
      permissionDenied: 'Permission denied. Allow camera access and tap retry.',
      cameraBusy: 'Camera in use by another app or hardware busy.',
      noCamera: 'No camera detected on this device.',
      timedOut: 'Camera startup timed out. Tap to retry.',
      unableToStart: 'Unable to start camera stream.',
      notReadyFrame:
        'Camera frame not ready yet. Point camera toward your target and try again.',
      notReadyPreview: 'Camera preview is not ready yet.',
      switchedTo: 'Switched to {label}',
    },
    radar: {
      onButton: 'OBSTACLE RADAR: ON',
      offButton: 'OBSTACLE RADAR: OFF',
      startingButton: 'STARTING RADAR…',
      laneLeftShort: 'L',
      laneCenterShort: 'C',
      laneRightShort: 'R',
      laneLeft: 'Left',
      laneCenter: 'Center',
      laneRight: 'Right',
      laneClear: 'clear',
      laneWarning: 'nearby obstacle',
      laneCritical: 'critical obstacle',
      activeSpeech: 'Obstacle radar active',
      pausedSpeech: 'Obstacle radar paused',
      errorSpeech: 'Unable to start offline obstacle radar.',
      stepLeft: 'Obstacle ahead, step left',
      stepRight: 'Obstacle ahead, step right',
      stopBlocked: 'Path blocked ahead, stop',
      pathClear: 'Path clear',
      veryCloseAheadLeft: '{object} ahead, step left',
      veryCloseAheadRight: '{object} ahead, step right',
      nearby: 'nearby',
      veryClose: 'very close',
      aheadTag: 'AHEAD',
      onYourLeft: 'on your left',
      directlyAhead: 'directly ahead',
      onYourRight: 'on your right',
      sideAlertTemplate: '{object} {proximity} {direction}',
      stairsUp: 'Caution, stairs going up ahead',
      stairsDown: 'Caution, stairs going down ahead',
      curbDrop: 'Caution, step or curb ahead',
      stepHazardHud: 'Step / stair edge ahead',
      objects: EN_OBJECTS,
    },
    actions: {
      readThis: 'READ THIS',
      readThisSub: 'Text & Currency',
      describe: 'DESCRIBE',
      describeSub: 'Surroundings',
      voiceAssistant: 'VOICE ASSISTANT',
      voiceAssistantSub: 'Ask anything or say a command',
      listening: 'LISTENING…',
      listeningSub: 'Speak in {lang} (tap to stop)',
      repeat: 'REPEAT',
      close: 'CLOSE',
    },
    captions: {
      textCurrencyTitle: 'TEXT & CURRENCY',
      textCurrencyLoading: 'Reading text and counting currency…',
      sceneTitle: 'SCENE DESCRIPTION',
      sceneLoading: 'Analyzing your surroundings…',
      qaTitle: 'VISUAL Q&A',
      qaLoadingPrefix: 'Answering',
      apiKeyRequiredTitle: 'API KEY REQUIRED',
      cameraNotReadyTitle: 'CAMERA NOT READY',
      analysisErrorTitle: 'ANALYSIS ERROR',
      voiceAssistantTitle: 'VOICE ASSISTANT',
      faceRecTitle: 'FACE RECOGNITION',
      recognizedPersonTitle: 'RECOGNIZED PERSON',
    },
    announcements: {
      tapToStart: 'Tap anywhere to start audio guidance.',
      orientation:
        'Assistive Vision ready. Top half toggles obstacle radar. Bottom left reads text and currency. Bottom right describes your surroundings.',
      stillAnalyzing: 'Still analyzing, please wait',
      setApiKeyFirst: 'Please set your Google API key first',
      nothingToRepeat: 'Nothing to repeat yet.',
      sonarEnabled: 'Spatial sonar enabled',
      sonarMuted: 'Spatial sonar muted',
      wearableEnabled: 'Wearable hands-free controls enabled',
      wearablePaused: 'Wearable hands-free controls paused',
      languageChanged: 'English selected',
      voiceUnavailable:
        'Voice recognition is unavailable in this browser. Use Read This or Describe buttons.',
      noSavedContactsInFront: 'No saved contacts recognized in front of you',
      faceRecError: 'Unable to run on-device face recognition.',
      personDirectionTemplate: '{name} is {direction}',
      noSpeechHeard: 'No speech heard. Tap Voice Assistant and try again.',
      micDenied: 'Microphone permission denied. Please allow microphone access.',
      noMicDetected: 'No microphone detected on this device.',
      voiceError: 'Could not recognize voice command. Please try again.',
    },
    apiModal: {
      title: 'GEMINI API KEY',
      closeAria: 'Close API key modal',
      description:
        'Stored locally on this device for currency reading, medicine labels, scene descriptions, and visual Q&A.',
      inputLabel: 'Google Gemini API Key',
      showAria: 'Show API key',
      hideAria: 'Hide API key',
      saveKey: 'SAVE KEY',
      testKey: 'TEST KEY',
      testing: 'TESTING…',
      clearKey: 'CLEAR KEY',
      close: 'CLOSE',
      enterKeyFirst: 'Enter an API key first before testing.',
      verifiedActive: 'API key verified and active',
      savedSpeech: 'API key saved',
      clearedSpeech: 'API key cleared',
    },
    settingsModal: {
      title: 'SETTINGS',
      closeAria: 'Close settings modal',
      switchCamera: 'SWITCH CAMERA',
      activePrefix: 'Active',
      cycle: 'CYCLE',
      stereoSonar: 'STEREO SONAR',
      stereoSonarSub: 'Spatial left, center, and right audio pulses',
      wearableControls: 'WEARABLE CONTROLS',
      wearableControlsSub: 'Bluetooth earbuds & shutter shortcuts',
      stepStairAlerts: 'STEP & STAIR ALERTS',
      stepStairAlertsSub: 'Detects stairs, steps, and curb drop-offs ahead',
      savedContacts: 'SAVED CONTACTS / FACE ID',
      savedContactsSub: 'On-Device • {count} saved',
      on: 'ON',
      off: 'OFF',
      manage: 'MANAGE',
      close: 'CLOSE',
    },
    contactsModal: {
      title: 'SAVED PEOPLE',
      closeAria: 'Close saved people modal',
      privacyNotice: '100% On-Device • Never uploaded to cloud',
      nameLabel: 'Person’s Name',
      namePlaceholder: 'e.g. Rahul, Mom, Priya',
      consentLabel: 'Explicit Consent Granted',
      captureAndSave: 'CAPTURE & SAVE FACE',
      capturing: 'CAPTURING FACE…',
      savedContactsHeader: 'SAVED CONTACTS',
      emptyState:
        'No contacts saved yet. Point camera at a person’s face with consent to enroll.',
      consentBadge: 'Consent Granted • On-Device',
      deleteBtn: 'DELETE',
      close: 'CLOSE',
      enterNameFirst: 'Enter a person’s name first.',
      grantConsentFirst:
        'Explicit consent must be granted before saving a face.',
      savedSuccessTemplate: 'Saved {name} on this device.',
      removedTemplate: 'Removed {name}',
      noClearFace:
        'No clear face detected. Position one face clearly in front of the camera.',
      multipleFaces:
        'Multiple faces detected. Ensure only one person is in frame to enroll.',
      captureFailed: 'Could not capture facial features. Try moving closer.',
    },
  },

  'hi-IN': {
    languagePill: 'भाषा: हिं',
    languageName: 'हिन्दी',
    header: {
      apiKey: 'API कुंजी',
      apiKeySavedAria: 'API कुंजी सहेजी गई। बदलने के लिए टैप करें।',
      apiKeySetupAria: 'Gemini API कुंजी सेट करें',
      settings: 'सेटिंग्स',
      settingsAria: 'सेटिंग्स खोलें: कैमरा, सोनार, वियरेबल और संपर्क',
      languageAria: 'भाषा हिन्दी। भाषा बदलने के लिए टैप करें।',
    },
    statusBar: {
      camLabel: 'कैमरा',
      camStarting: 'शुरू हो रहा…',
      camReady: 'कैमरा तैयार',
      camError: 'कैमरा त्रुटि',
      radarLabel: 'रडार',
      radarReady: 'रडार तैयार',
      radarOff: 'रडार बंद',
      radarLoading: 'स्कैन हो रहा…',
      radarError: 'रडार त्रुटि',
      scanning: 'स्कैन हो रहा…',
      analyzing: 'विश्लेषण…',
    },
    camera: {
      startingCamera: 'कैमरा शुरू हो रहा है…',
      tapToRetry: 'कैमरा पुनः प्रयास करें',
      requiresHttps: 'कैमरे के लिए HTTPS या localhost आवश्यक है',
      permissionDenied: 'अनुमति अस्वीकृत। कैमरा अनुमति दें और पुनः प्रयास करें।',
      cameraBusy: 'कैमरा किसी अन्य ऐप द्वारा उपयोग में है।',
      noCamera: 'इस डिवाइस पर कोई कैमरा नहीं मिला।',
      timedOut: 'कैमरा शुरू होने में समय समाप्त। पुनः प्रयास करें।',
      unableToStart: 'कैमरा स्ट्रीम शुरू नहीं हो सकी।',
      notReadyFrame:
        'कैमरा फ्रेम अभी तैयार नहीं है। कृपया कैमरा लक्ष्य की ओर रखें।',
      notReadyPreview: 'कैमरा प्रीव्यू अभी तैयार नहीं है।',
      switchedTo: '{label} पर बदला गया',
    },
    radar: {
      onButton: 'बाधा रडार: चालू',
      offButton: 'बाधा रडार: बंद',
      startingButton: 'रडार शुरू हो रहा…',
      laneLeftShort: 'बाएँ',
      laneCenterShort: 'मध्य',
      laneRightShort: 'दाएँ',
      laneLeft: 'बायां',
      laneCenter: 'मध्य',
      laneRight: 'दायां',
      laneClear: 'साफ़',
      laneWarning: 'पास में बाधा',
      laneCritical: 'अत्यंत निकट बाधा',
      activeSpeech: 'बाधा रडार चालू है',
      pausedSpeech: 'बाधा रडार बंद है',
      errorSpeech: 'ऑफ़लाइन बाधा रडार शुरू नहीं हो सका।',
      stepLeft: 'आगे बाधा है, बाएँ चलें',
      stepRight: 'आगे बाधा है, दाएँ चलें',
      stopBlocked: 'आगे रास्ता बंद है, रुकें',
      pathClear: 'रास्ता साफ़ है',
      veryCloseAheadLeft: 'आगे {object} है, बाएँ चलें',
      veryCloseAheadRight: 'आगे {object} है, दाएँ चलें',
      nearby: 'पास में',
      veryClose: 'बहुत पास',
      aheadTag: 'आगे',
      onYourLeft: 'आपके बाएँ ओर',
      directlyAhead: 'ठीक सामने',
      onYourRight: 'आपके दाएँ ओर',
      sideAlertTemplate: '{direction} {object} {proximity} है',
      stairsUp: 'सावधान, आगे ऊपर जाने वाली सीढ़ियाँ हैं',
      stairsDown: 'सावधान, आगे नीचे जाने वाली सीढ़ियाँ हैं',
      curbDrop: 'सावधान, आगे सीढ़ी या किनारा है',
      stepHazardHud: 'आगे सीढ़ी / किनारा',
      objects: HI_OBJECTS,
    },
    actions: {
      readThis: 'यह पढ़ें',
      readThisSub: 'लिखावट और नोट',
      describe: 'दृश्य बताएं',
      describeSub: 'आस-पास का हाल',
      voiceAssistant: 'वॉइस असिस्टेंट',
      voiceAssistantSub: 'कुछ भी पूछें या बोलें',
      listening: 'सुन रहा हूँ…',
      listeningSub: '{lang} में बोलें (रोकने को टैप करें)',
      repeat: 'दोहराएं',
      close: 'बंद करें',
    },
    captions: {
      textCurrencyTitle: 'लिखावट और मुद्रा',
      textCurrencyLoading: 'लिखावट और नोट पढ़े जा रहे हैं…',
      sceneTitle: 'दृश्य विवरण',
      sceneLoading: 'आस-पास का विश्लेषण हो रहा है…',
      qaTitle: 'दृश्य प्रश्नोत्तर',
      qaLoadingPrefix: 'उत्तर खोजा जा रहा है',
      apiKeyRequiredTitle: 'API कुंजी आवश्यक',
      cameraNotReadyTitle: 'कैमरा तैयार नहीं',
      analysisErrorTitle: 'विश्लेषण त्रुटि',
      voiceAssistantTitle: 'वॉइस असिस्टेंट',
      faceRecTitle: 'चेहरा पहचान',
      recognizedPersonTitle: 'पहचाने गए व्यक्ति',
    },
    announcements: {
      tapToStart: 'ऑडियो मार्गदर्शन शुरू करने के लिए कहीं भी टैप करें।',
      orientation:
        'असिस्टिव विज़न तैयार है। ऊपरी भाग से बाधा रडार चालू या बंद होता है। नीचे बाएँ से लिखावट और नोट पढ़े जाते हैं। नीचे दाएँ से आस-पास का दृश्य बताया जाता है।',
      stillAnalyzing: 'अभी विश्लेषण चल रहा है, कृपया प्रतीक्षा करें',
      setApiKeyFirst: 'कृपया पहले अपनी Google API कुंजी दर्ज करें',
      nothingToRepeat: 'दोहराने के लिए अभी कुछ नहीं है।',
      sonarEnabled: 'स्पेशल सोनार चालू है',
      sonarMuted: 'स्पेशल सोनार म्यूट है',
      wearableEnabled: 'वियरेबल हैंड्स-फ़्री नियंत्रण चालू है',
      wearablePaused: 'वियरेबल हैंड्स-फ़्री नियंत्रण बंद है',
      languageChanged: 'हिन्दी चुनी गई',
      voiceUnavailable:
        'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया बटन का उपयोग करें।',
      noSavedContactsInFront: 'सामने कोई सहेजा गया व्यक्ति नहीं मिला',
      faceRecError: 'चेहरा पहचान चलाने में समस्या आई।',
      personDirectionTemplate: '{name} {direction} हैं',
      noSpeechHeard: 'आवाज़ सुनाई नहीं दी। फिर से प्रयास करें।',
      micDenied: 'माइक्रोफ़ोन अनुमति अस्वीकृत है। कृपया अनुमति दें।',
      noMicDetected: 'इस डिवाइस पर माइक्रोफ़ोन नहीं मिला।',
      voiceError: 'आवाज़ समझ नहीं आई। कृपया फिर से बोलें।',
    },
    apiModal: {
      title: 'GEMINI API कुंजी',
      closeAria: 'API कुंजी विंडो बंद करें',
      description:
        'नोट गिनने, दवा लेबल पढ़ने, दृश्य बताने और प्रश्नोत्तर के लिए इस डिवाइस पर सुरक्षित सहेजा जाता है।',
      inputLabel: 'Google Gemini API कुंजी',
      showAria: 'कुंजी दिखाएं',
      hideAria: 'कुंजी छुपाएं',
      saveKey: 'कुंजी सहेजें',
      testKey: 'कुंजी जांचें',
      testing: 'जांच जारी…',
      clearKey: 'कुंजी हटाएं',
      close: 'बंद करें',
      enterKeyFirst: 'जांचने से पहले API कुंजी दर्ज करें।',
      verifiedActive: 'API कुंजी सत्यापित और सक्रिय है',
      savedSpeech: 'API कुंजी सहेजी गई',
      clearedSpeech: 'API कुंजी हटाई गई',
    },
    settingsModal: {
      title: 'सेटिंग्स',
      closeAria: 'सेटिंग्स बंद करें',
      switchCamera: 'कैमरा बदलें',
      activePrefix: 'सक्रिय',
      cycle: 'बदलें',
      stereoSonar: 'स्टीरियो सोनार',
      stereoSonarSub: 'बाएँ, मध्य और दाएँ ध्वनि संकेत',
      wearableControls: 'वियरेबल नियंत्रण',
      wearableControlsSub: 'ब्लूटूथ ईयरबड और शटर शॉर्टकट',
      stepStairAlerts: 'सीढ़ी और किनारा अलर्ट',
      stepStairAlertsSub: 'आगे सीढ़ियाँ, कदम और किनारा पहचानता है',
      savedContacts: 'सहेजे गए लोग / फेस आईडी',
      savedContactsSub: 'डिवाइस पर • {count} सहेजे गए',
      on: 'चालू',
      off: 'बंद',
      manage: 'प्रबंधित करें',
      close: 'बंद करें',
    },
    contactsModal: {
      title: 'सहेजे गए लोग',
      closeAria: 'सहेजे गए लोग बंद करें',
      privacyNotice: '100% डिवाइस पर • क्लाउड पर कभी अपलोड नहीं',
      nameLabel: 'व्यक्ति का नाम',
      namePlaceholder: 'जैसे राहुल, माँ, प्रिया',
      consentLabel: 'स्पष्ट सहमति प्राप्त है',
      captureAndSave: 'चेहरा कैप्चर करें और सहेजें',
      capturing: 'चेहरा सहेजा जा रहा…',
      savedContactsHeader: 'सहेजे गए संपर्क',
      emptyState:
        'अभी कोई संपर्क सहेजा नहीं गया है। सहमति से एक व्यक्ति का चेहरा कैमरे के सामने रखें।',
      consentBadge: 'सहमति प्राप्त • डिवाइस पर',
      deleteBtn: 'हटाएं',
      close: 'बंद करें',
      enterNameFirst: 'कृपया पहले व्यक्ति का नाम लिखें।',
      grantConsentFirst: 'चेहरा सहेजने से पहले स्पष्ट सहमति आवश्यक है।',
      savedSuccessTemplate: '{name} को इस डिवाइस पर सहेजा गया।',
      removedTemplate: '{name} को हटाया गया',
      noClearFace: 'स्पष्ट चेहरा नहीं दिखा। एक व्यक्ति का चेहरा सामने लाएं।',
      multipleFaces:
        'एक से अधिक चेहरे दिखे। सहेजने के लिए केवल एक व्यक्ति सामने रखें।',
      captureFailed: 'चेहरा कैप्चर नहीं हो सका। थोड़ा पास लाएं।',
    },
  },

  'ta-IN': {
    languagePill: 'மொழி: தமி',
    languageName: 'தமிழ்',
    header: {
      apiKey: 'API சாவி',
      apiKeySavedAria: 'API சாவி சேமிக்கப்பட்டது. மாற்ற தட்டவும்.',
      apiKeySetupAria: 'Gemini API சாவியை அமைக்கவும்',
      settings: 'அமைப்புகள்',
      settingsAria: 'அமைப்புகளைத் திற: கேமரா, சோனார், அணியக்கூடியது, நபர்கள்',
      languageAria: 'மொழி தமிழ். மொழியை மாற்ற தட்டவும்.',
    },
    statusBar: {
      camLabel: 'கேமரா',
      camStarting: 'தொடங்குகிறது…',
      camReady: 'கேமரா தயார்',
      camError: 'கேமரா பிழை',
      radarLabel: 'ரேடார்',
      radarReady: 'ரேடார் தயார்',
      radarOff: 'ரேடார் நிறுத்தம்',
      radarLoading: 'ஸ்கேன்…',
      radarError: 'ரேடார் பிழை',
      scanning: 'ஸ்கேன்…',
      analyzing: 'ஆய்வு…',
    },
    camera: {
      startingCamera: 'கேமரா தொடங்குகிறது…',
      tapToRetry: 'மீண்டும் முயற்சிக்கவும்',
      requiresHttps: 'கேமராவிற்கு HTTPS அல்லது localhost தேவை',
      permissionDenied:
        'அனுமதி மறுக்கப்பட்டது. கேமரா அனுமதி அளித்து மீண்டும் முயற்சிக்கவும்.',
      cameraBusy: 'கேமரா வேறொரு செயலியில் பயன்பாட்டில் உள்ளது.',
      noCamera: 'இந்த சாதனத்தில் கேமரா இல்லை.',
      timedOut: 'கேமரா தொடங்க நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்.',
      unableToStart: 'கேமராவைத் தொடங்க முடியவில்லை.',
      notReadyFrame:
        'கேமரா படம் இன்னும் தயாராகவில்லை. கேமராவை நேராகப் பிடிக்கவும்.',
      notReadyPreview: 'கேமரா முன்னோட்டம் இன்னும் தயாராகவில்லை.',
      switchedTo: '{label} க்கு மாற்றப்பட்டது',
    },
    radar: {
      onButton: 'தடை ரேடார்: இயக்கம்',
      offButton: 'தடை ரேடார்: நிறுத்தம்',
      startingButton: 'ரேடார் தொடங்குகிறது…',
      laneLeftShort: 'இட',
      laneCenterShort: 'நடு',
      laneRightShort: 'வல',
      laneLeft: 'இடது',
      laneCenter: 'நடு',
      laneRight: 'வலது',
      laneClear: 'தெளிவு',
      laneWarning: 'அருகில் தடை',
      laneCritical: 'மிக அருகில் தடை',
      activeSpeech: 'தடை ரேடார் இயக்கத்தில் உள்ளது',
      pausedSpeech: 'தடை ரேடார் நிறுத்தப்பட்டது',
      errorSpeech: 'ஆஃப்லைன் தடை ரேடாரைத் தொடங்க முடியவில்லை.',
      stepLeft: 'முன்னால் தடை உள்ளது, இடதுபுறம் செல்லவும்',
      stepRight: 'முன்னால் தடை உள்ளது, வலதுபுறம் செல்லவும்',
      stopBlocked: 'முன்னால் பாதை அடைக்கப்பட்டுள்ளது, நிற்கவும்',
      pathClear: 'பாதை தெளிவாக உள்ளது',
      veryCloseAheadLeft: 'முன்னால் {object} உள்ளது, இடதுபுறம் செல்லவும்',
      veryCloseAheadRight:
        'முன்னால் {object} உள்ளது, வலதுபுறம் செல்லவும்',
      nearby: 'அருகில்',
      veryClose: 'மிக அருகில்',
      aheadTag: 'முன்னால்',
      onYourLeft: 'உங்கள் இடதுபுறம்',
      directlyAhead: 'நேர் முன்னால்',
      onYourRight: 'உங்கள் வலதுபுறம்',
      sideAlertTemplate: '{direction} {object} {proximity} உள்ளது',
      stairsUp: 'கவனம், முன்னால் மேலே செல்லும் படிகள் உள்ளன',
      stairsDown: 'கவனம், முன்னால் கீழே இறங்கும் படிகள் உள்ளன',
      curbDrop: 'கவனம், முன்னால் படி அல்லது விளிம்பு உள்ளது',
      stepHazardHud: 'முன்னால் படி / விளிம்பு',
      objects: TA_OBJECTS,
    },
    actions: {
      readThis: 'இதைப் படி',
      readThisSub: 'எழுத்து & பணம்',
      describe: 'விவரி',
      describeSub: 'சுற்றுப்புறம்',
      voiceAssistant: 'குரல் உதவியாளர்',
      voiceAssistantSub: 'எதையும் கேட்கவும்',
      listening: 'கேட்கிறது…',
      listeningSub: '{lang} மொழியில் பேசவும் (நிறுத்த தட்டவும்)',
      repeat: 'மீண்டும்',
      close: 'மூடு',
    },
    captions: {
      textCurrencyTitle: 'எழுத்து & பணம்',
      textCurrencyLoading: 'எழுத்து மற்றும் பணத்தை படிக்கிறது…',
      sceneTitle: 'சுற்றுப்புற விளக்கம்',
      sceneLoading: 'சுற்றுப்புறத்தை ஆய்வு செய்கிறது…',
      qaTitle: 'காட்சி கேள்வி-பதில்',
      qaLoadingPrefix: 'பதில் தேடுகிறது',
      apiKeyRequiredTitle: 'API சாவி தேவை',
      cameraNotReadyTitle: 'கேமரா தயாரில்லை',
      analysisErrorTitle: 'ஆய்வு பிழை',
      voiceAssistantTitle: 'குரல் உதவியாளர்',
      faceRecTitle: 'முக அடையாளம்',
      recognizedPersonTitle: 'அடையாளம் காணப்பட்டவர்',
    },
    announcements: {
      tapToStart: 'குரல் வழிகாட்டலைத் தொடங்க எங்கும் தட்டவும்.',
      orientation:
        'அசிஸ்டிவ் விஷன் தயார். மேல் பகுதி தடை ரேடாரை மாற்றும். கீழ் இடது எழுத்து மற்றும் பணத்தைப் படிக்கும். கீழ் வலது சுற்றுப்புறத்தை விவரிக்கும்.',
      stillAnalyzing: 'இன்னும் ஆய்வு செய்கிறது, சற்று காத்திருக்கவும்',
      setApiKeyFirst: 'முதலில் உங்கள் Google API சாவியை அமைக்கவும்',
      nothingToRepeat: 'மீண்டும் சொல்ல இப்போது எதுவும் இல்லை.',
      sonarEnabled: 'ஸ்பேஷியல் சோனார் இயக்கப்பட்டது',
      sonarMuted: 'ஸ்பேஷியல் சோனார் நிறுத்தப்பட்டது',
      wearableEnabled: 'அணியக்கூடிய கை-இல்லாத கட்டுப்பாடு இயக்கப்பட்டது',
      wearablePaused: 'அணியக்கூடிய கட்டுப்பாடு நிறுத்தப்பட்டது',
      languageChanged: 'தமிழ் தேர்ந்தெடுக்கப்பட்டது',
      voiceUnavailable:
        'இந்த உலாவியில் குரல் அறிதல் இல்லை. பொத்தான்களைப் பயன்படுத்தவும்.',
      noSavedContactsInFront: 'சேமித்த நபர்கள் யாரும் முன்னால் இல்லை',
      faceRecError: 'முக அடையாளம் இயக்க முடியவில்லை.',
      personDirectionTemplate: '{name} {direction} உள்ளார்',
      noSpeechHeard: 'குரல் கேட்கவில்லை. மீண்டும் முயற்சிக்கவும்.',
      micDenied: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது.',
      noMicDetected: 'மைக்ரோஃபோன் கண்டறியப்படவில்லை.',
      voiceError: 'குரல் கட்டளையை அடையாளம் காண முடியவில்லை.',
    },
    apiModal: {
      title: 'GEMINI API சாவி',
      closeAria: 'API சாவி சாளரத்தை மூடு',
      description:
        'பணம் எண்ணுதல், மருந்து விவரம், சுற்றுப்புற விளக்கம் ஆகியவற்றிற்கு இந்த சாதனத்தில் சேமிக்கப்படும்.',
      inputLabel: 'Google Gemini API சாவி',
      showAria: 'சாவியைக் காட்டு',
      hideAria: 'சாவியை மறை',
      saveKey: 'சாவியைச் சேமி',
      testKey: 'சாவியைச் சோதி',
      testing: 'சோதனை…',
      clearKey: 'சாவியை நீக்கு',
      close: 'மூடு',
      enterKeyFirst: 'சோதிப்பதற்கு முன் API சாவியை உள்ளிடவும்.',
      verifiedActive: 'API சாவி சரிபார்க்கப்பட்டு செயலில் உள்ளது',
      savedSpeech: 'API சாவி சேமிக்கப்பட்டது',
      clearedSpeech: 'API சாவி நீக்கப்பட்டது',
    },
    settingsModal: {
      title: 'அமைப்புகள்',
      closeAria: 'அமைப்புகளை மூடு',
      switchCamera: 'கேமராவை மாற்று',
      activePrefix: 'செயலில்',
      cycle: 'மாற்று',
      stereoSonar: 'ஸ்டீரியோ சோனார்',
      stereoSonarSub: 'இடது, நடு, வலது ஒலி எச்சரிக்கை',
      wearableControls: 'அணியக்கூடிய கட்டுப்பாடு',
      wearableControlsSub: 'புளூடூத் இயர்பட் & ஷட்டர் விசைகள்',
      stepStairAlerts: 'படி & படிக்கட்டு எச்சரிக்கை',
      stepStairAlertsSub: 'முன்னால் படிகள் மற்றும் விளிம்புகளைக் கண்டறியும்',
      savedContacts: 'சேமித்த நபர்கள் / முக ஐடி',
      savedContactsSub: 'சாதனத்தில் • {count} சேமிப்பு',
      on: 'இயக்கம்',
      off: 'நிறுத்தம்',
      manage: 'நிர்வகி',
      close: 'மூடு',
    },
    contactsModal: {
      title: 'சேமித்த நபர்கள்',
      closeAria: 'சேமித்த நபர்கள் சாளரத்தை மூடு',
      privacyNotice: '100% சாதனத்தில் • மேகக்கணியில் பதிவேற்றப்படாது',
      nameLabel: 'நபரின் பெயர்',
      namePlaceholder: 'எ.கா. ராகுல், அம்மா, பிரியா',
      consentLabel: 'வெளிப்படையான ஒப்புதல் வழங்கப்பட்டது',
      captureAndSave: 'முகத்தைப் பிடித்து சேமி',
      capturing: 'சேமிக்கிறது…',
      savedContactsHeader: 'சேமித்த தொடர்புகள்',
      emptyState:
        'தொடர்புகள் இன்னும் சேமிக்கப்படவில்லை. ஒப்புதலுடன் ஒரு முகத்தை கேமரா முன் வைக்கவும்.',
      consentBadge: 'ஒப்புதல் • சாதனத்தில்',
      deleteBtn: 'நீக்கு',
      close: 'மூடு',
      enterNameFirst: 'முதலில் நபரின் பெயரை உள்ளிடவும்.',
      grantConsentFirst: 'முகத்தைச் சேமிக்க வெளிப்படையான ஒப்புதல் தேவை.',
      savedSuccessTemplate: '{name} இந்த சாதனத்தில் சேமிக்கப்பட்டார்.',
      removedTemplate: '{name} நீக்கப்பட்டார்',
      noClearFace: 'தெளிவான முகம் தெரியவில்லை. ஒரு முகத்தை நேராக வைக்கவும்.',
      multipleFaces:
        'பல முகங்கள் தெரிகின்றன. சேமிக்க ஒரு நபர் மட்டும் இருக்க வேண்டும்.',
      captureFailed: 'முக அடையாளத்தைப் பிடிக்க முடியவில்லை.',
    },
  },

  'te-IN': {
    languagePill: 'భాష: తెలు',
    languageName: 'తెలుగు',
    header: {
      apiKey: 'API కీ',
      apiKeySavedAria: 'API కీ సేవ్ చేయబడింది. మార్చడానికి నొక్కండి.',
      apiKeySetupAria: 'Gemini API కీని సెట్ చేయండి',
      settings: 'సెట్టింగ్స్',
      settingsAria: 'సెట్టింగ్స్ తెరవండి: కెమెరా, సోనార్, వేరబుల్, వ్యక్తులు',
      languageAria: 'భాష తెలుగు. భాష మార్చడానికి నొక్కండి.',
    },
    statusBar: {
      camLabel: 'కెమెరా',
      camStarting: 'ప్రారంభం…',
      camReady: 'కెమెరా సిద్ధం',
      camError: 'కెమెరా లోపం',
      radarLabel: 'రాడార్',
      radarReady: 'రాడార్ సిద్ధం',
      radarOff: 'రాడార్ ఆఫ్',
      radarLoading: 'స్కానింగ్…',
      radarError: 'రాడార్ లోపం',
      scanning: 'స్కానింగ్…',
      analyzing: 'విశ్లేషణ…',
    },
    camera: {
      startingCamera: 'కెమెరా ప్రారంభమవుతోంది…',
      tapToRetry: 'మళ్ళీ ప్రయత్నించండి',
      requiresHttps: 'కెమెరాకు HTTPS లేదా localhost అవసరం',
      permissionDenied:
        'అనుమతి నిరాకరించబడింది. కెమెరా అనుమతి ఇచ్చి మళ్ళీ ప్రయత్నించండి.',
      cameraBusy: 'కెమెరా వేరే యాప్‌లో ఉపయోగంలో ఉంది.',
      noCamera: 'ఈ పరికరంలో కెమెరా కనుగొనబడలేదు.',
      timedOut: 'కెమెరా ప్రారంభ సమయం ముగిసింది. మళ్ళీ ప్రయత్నించండి.',
      unableToStart: 'కెమెరా స్ట్రీమ్ ప్రారంభించలేకపోయాము.',
      notReadyFrame:
        'కెమెరా ఫ్రేమ్ ఇంకా సిద్ధంగా లేదు. కెమెరాను లక్ష్యం వైపు ఉంచండి.',
      notReadyPreview: 'కెమెరా ప్రివ్యూ ఇంకా సిద్ధంగా లేదు.',
      switchedTo: '{label}కు మార్చబడింది',
    },
    radar: {
      onButton: 'అడ్డంకి రాడార్: ఆన్',
      offButton: 'అడ్డంకి రాడార్: ఆఫ్',
      startingButton: 'రాడార్ ప్రారంభం…',
      laneLeftShort: 'ఎడ',
      laneCenterShort: 'మధ్య',
      laneRightShort: 'కుడి',
      laneLeft: 'ఎడమ',
      laneCenter: 'మధ్య',
      laneRight: 'కుడి',
      laneClear: 'ఖాళీ',
      laneWarning: 'దగ్గరలో అడ్డంకి',
      laneCritical: 'అతి దగ్గరలో అడ్డంకి',
      activeSpeech: 'అడ్డంకి రాడార్ ఆన్ చేయబడింది',
      pausedSpeech: 'అడ్డంకి రాడార్ ఆపివేయబడింది',
      errorSpeech: 'ఆఫ్‌లైన్ అడ్డంకి రాడార్ ప్రారంభించలేకపోయాము.',
      stepLeft: 'ముందు అడ్డంకి ఉంది, ఎడమవైపు నడవండి',
      stepRight: 'ముందు అడ్డంకి ఉంది, కుడివైపు నడవండి',
      stopBlocked: 'ముందు దారి మూసుకుపోయింది, ఆగండి',
      pathClear: 'దారి స్పష్టంగా ఉంది',
      veryCloseAheadLeft: 'ముందు {object} ఉంది, ఎడమవైపు వెళ్ళండి',
      veryCloseAheadRight:
        'ముందు {object} ఉంది, కుడివైపు వెళ్ళండి',
      nearby: 'దగ్గరలో',
      veryClose: 'చాలా దగ్గరగా',
      aheadTag: 'ముందు',
      onYourLeft: 'మీ ఎడమవైపు',
      directlyAhead: 'సరిగ్గా మీ ముందు',
      onYourRight: 'మీ కుడివైపు',
      sideAlertTemplate: '{direction} {object} {proximity} ఉంది',
      stairsUp: 'జాగ్రత్త, ముందు పైకి వెళ్ళే మెట్లు ఉన్నాయి',
      stairsDown: 'జాగ్రత్త, ముందు కిందకు వెళ్ళే మెట్లు ఉన్నాయి',
      curbDrop: 'జాగ్రత్త, ముందు మెట్టు లేదా అంచు ఉంది',
      stepHazardHud: 'ముందు మెట్టు / అంచు',
      objects: TE_OBJECTS,
    },
    actions: {
      readThis: 'ఇది చదువు',
      readThisSub: 'టెక్స్ట్ & కరెన్సీ',
      describe: 'వివరించు',
      describeSub: 'పరిసరాలు',
      voiceAssistant: 'వాయిస్ అసిస్టెంట్',
      voiceAssistantSub: 'ఏదైనా అడగండి లేదా చెప్పండి',
      listening: 'వింటున్నాను…',
      listeningSub: '{lang}లో మాట్లాడండి (ఆపడానికి నొక్కండి)',
      repeat: 'మళ్ళీ చెప్పు',
      close: 'మూసివేయి',
    },
    captions: {
      textCurrencyTitle: 'టెక్స్ట్ & కరెన్సీ',
      textCurrencyLoading: 'టెక్స్ట్ మరియు నోట్లను చదువుతోంది…',
      sceneTitle: 'పరిసరాల వివరణ',
      sceneLoading: 'మీ పరిసరాలను విశ్లేషిస్తోంది…',
      qaTitle: 'దృశ్య ప్రశ్నోత్తరాలు',
      qaLoadingPrefix: 'సమాధానం వెతుకుతోంది',
      apiKeyRequiredTitle: 'API కీ అవసరం',
      cameraNotReadyTitle: 'కెమెరా సిద్ధంగా లేదు',
      analysisErrorTitle: 'విశ్లేషణ లోపం',
      voiceAssistantTitle: 'వాయిస్ అసిస్టెంట్',
      faceRecTitle: 'ముఖ గుర్తింపు',
      recognizedPersonTitle: 'గుర్తించబడిన వ్యక్తి',
    },
    announcements: {
      tapToStart: 'వాయిస్ మార్గదర్శనం ప్రారంభించడానికి ఎక్కడైనా నొక్కండి.',
      orientation:
        'అసిస్టివ్ విజన్ సిద్ధం. పై భాగం అడ్డంకి రాడార్‌ను ఆన్ లేదా ఆఫ్ చేస్తుంది. కింద ఎడమవైపు టెక్స్ట్ మరియు నోట్లను చదువుతుంది. కింద కుడివైపు పరిసరాలను వివరిస్తుంది.',
      stillAnalyzing: 'ఇంకా విశ్లేషిస్తోంది, దయచేసి వేచి ఉండండి',
      setApiKeyFirst: 'దయచేసి ముందుగా మీ Google API కీని నమోదు చేయండి',
      nothingToRepeat: 'మళ్ళీ చెప్పడానికి ఇంకా ఏమీ లేదు.',
      sonarEnabled: 'స్పేషియల్ సోనార్ ఆన్ చేయబడింది',
      sonarMuted: 'స్పేషియల్ సోనార్ మ్యూట్ చేయబడింది',
      wearableEnabled: 'వేరబుల్ హ్యాండ్స్-ఫ్రీ నియంత్రణ ఆన్ చేయబడింది',
      wearablePaused: 'వేరబుల్ నియంత్రణ ఆపివేయబడింది',
      languageChanged: 'తెలుగు ఎంచుకోబడింది',
      voiceUnavailable:
        'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. బటన్లను వాడండి.',
      noSavedContactsInFront: 'సేవ్ చేసిన వ్యక్తులు ఎవరూ ముందు లేరు',
      faceRecError: 'ముఖ గుర్తింపు అమలు చేయలేకపోయాము.',
      personDirectionTemplate: '{name} {direction} ఉన్నారు',
      noSpeechHeard: 'మాట వినిపించలేదు. మళ్ళీ ప్రయత్నించండి.',
      micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది.',
      noMicDetected: 'మైక్రోఫోన్ కనుగొనబడలేదు.',
      voiceError: 'వాయిస్ ఆదేశాన్ని గుర్తించలేకపోయాము.',
    },
    apiModal: {
      title: 'GEMINI API కీ',
      closeAria: 'API కీ విండో మూసివేయి',
      description:
        'కరెన్సీ లెక్కింపు, మందుల వివరాలు, పరిసరాల వివరణ కోసం ఈ పరికరంలో భద్రంగా సేవ్ చేయబడుతుంది.',
      inputLabel: 'Google Gemini API కీ',
      showAria: 'కీ చూపించు',
      hideAria: 'కీ దాచు',
      saveKey: 'కీ సేవ్ చేయి',
      testKey: 'కీ పరీక్షించు',
      testing: 'పరీక్షిస్తోంది…',
      clearKey: 'కీ తొలగించు',
      close: 'మూసివేయి',
      enterKeyFirst: 'పరీక్షించే ముందు API కీని నమోదు చేయండి.',
      verifiedActive: 'API కీ ధృవీకరించబడింది మరియు సక్రియంగా ఉంది',
      savedSpeech: 'API కీ సేవ్ చేయబడింది',
      clearedSpeech: 'API కీ తొలగించబడింది',
    },
    settingsModal: {
      title: 'సెట్టింగ్స్',
      closeAria: 'సెట్టింగ్స్ మూసివేయి',
      switchCamera: 'కెమెరా మార్చు',
      activePrefix: 'సక్రియం',
      cycle: 'మార్చు',
      stereoSonar: 'స్టీరియో సోనార్',
      stereoSonarSub: 'ఎడమ, మధ్య, కుడి ఆడియో సంకేతాలు',
      wearableControls: 'వేరబుల్ నియంత్రణలు',
      wearableControlsSub: 'బ్లూటూత్ ఇయర్‌బడ్ & షట్టర్ షార్ట్‌కట్లు',
      stepStairAlerts: 'మెట్లు & అంచు హెచ్చరికలు',
      stepStairAlertsSub: 'ముందున్న మెట్లు మరియు అంచులను గుర్తిస్తుంది',
      savedContacts: 'సేవ్ చేసిన వ్యక్తులు / ఫేస్ ఐడీ',
      savedContactsSub: 'పరికరంలో • {count} సేవ్ చేయబడ్డాయి',
      on: 'ఆన్',
      off: 'ఆఫ్',
      manage: 'నిర్వహించు',
      close: 'మూసివేయి',
    },
    contactsModal: {
      title: 'సేవ్ చేసిన వ్యక్తులు',
      closeAria: 'సేవ్ చేసిన వ్యక్తుల విండో మూసివేయి',
      privacyNotice: '100% పరికరంలోనే • క్లౌడ్‌కు అప్‌లోడ్ చేయబడదు',
      nameLabel: 'వ్యక్తి పేరు',
      namePlaceholder: 'ఉదా. రాహుల్, అమ్మ, ప్రియ',
      consentLabel: 'స్పష్టమైన అనుమతి ఇవ్వబడింది',
      captureAndSave: 'ముఖం క్యాప్చర్ చేసి సేవ్ చేయి',
      capturing: 'సేవ్ చేస్తోంది…',
      savedContactsHeader: 'సేవ్ చేసిన పరిచయాలు',
      emptyState:
        'ఇంకా పరిచయాలు సేవ్ కాలేదు. అనుమతితో ఒక వ్యక్తి ముఖాన్ని కెమెరా ముందు ఉంచండి.',
      consentBadge: 'అనుమతి ఉంది • పరికరంలోనే',
      deleteBtn: 'తొలగించు',
      close: 'మూసివేయి',
      enterNameFirst: 'ముందుగా వ్యక్తి పేరును నమోదు చేయండి.',
      grantConsentFirst: 'ముఖాన్ని సేవ్ చేయడానికి స్పష్టమైన అనుమతి అవసరం.',
      savedSuccessTemplate: '{name} ఈ పరికరంలో సేవ్ చేయబడ్డారు.',
      removedTemplate: '{name} తొలగించబడ్డారు',
      noClearFace:
        'స్పష్టమైన ముఖం కనిపించలేదు. ఒక వ్యక్తి ముఖాన్ని కెమెరా ముందు ఉంచండి.',
      multipleFaces:
        'ఒకటి కంటే ఎక్కువ ముఖాలు ఉన్నాయి. సేవ్ చేయడానికి ఒక్కరే ఉండాలి.',
      captureFailed: 'ముఖ లక్షణాలను క్యాప్చర్ చేయలేకపోయాము.',
    },
  },

  'kn-IN': {
    languagePill: 'ಭಾಷೆ: ಕನ್ನ',
    languageName: 'ಕನ್ನಡ',
    header: {
      apiKey: 'API ಕೀ',
      apiKeySavedAria: 'API ಕೀ ಉಳಿಸಲಾಗಿದೆ. ಬದಲಾಯಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ.',
      apiKeySetupAria: 'Gemini API ಕೀ ಹೊಂದಿಸಿ',
      settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      settingsAria: 'ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಿರಿ: ಕ್ಯಾಮೆರಾ, ಸೋನಾರ್, ವೇರಬಲ್, ಜನರು',
      languageAria: 'ಭಾಷೆ ಕನ್ನಡ. ಭಾಷೆ ಬದಲಾಯಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ.',
    },
    statusBar: {
      camLabel: 'ಕ್ಯಾಮೆರಾ',
      camStarting: 'ಪ್ರಾರಂಭ…',
      camReady: 'ಕ್ಯಾಮೆರಾ ಸಿದ್ಧ',
      camError: 'ಕ್ಯಾಮೆರಾ ದೋಷ',
      radarLabel: 'ರೇಡಾರ್',
      radarReady: 'ರೇಡಾರ್ ಸಿದ್ಧ',
      radarOff: 'ರೇಡಾರ್ ಆಫ್',
      radarLoading: 'ಸ್ಕ್ಯಾನ್…',
      radarError: 'ರೇಡಾರ್ ದೋಷ',
      scanning: 'ಸ್ಕ್ಯಾನ್…',
      analyzing: 'ವಿಶ್ಲೇಷಣೆ…',
    },
    camera: {
      startingCamera: 'ಕ್ಯಾಮೆರಾ ಪ್ರಾರಂಭವಾಗುತ್ತಿದೆ…',
      tapToRetry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
      requiresHttps: 'ಕ್ಯಾಮೆರಾಗೆ HTTPS ಅಥವಾ localhost ಅಗತ್ಯವಿದೆ',
      permissionDenied:
        'ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      cameraBusy: 'ಕ್ಯಾಮೆರಾ ಬೇರೆ ಆ್ಯಪ್‌ನಲ್ಲಿ ಬಳಕೆಯಲ್ಲಿದೆ.',
      noCamera: 'ಈ ಸಾಧನದಲ್ಲಿ ಕ್ಯಾಮೆರಾ ಕಂಡುಬಂದಿಲ್ಲ.',
      timedOut: 'ಕ್ಯಾಮೆರಾ ಪ್ರಾರಂಭ ಸಮಯ ಮೀರಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      unableToStart: 'ಕ್ಯಾಮೆರಾ ಸ್ಟ್ರೀಮ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
      notReadyFrame:
        'ಕ್ಯಾಮೆರಾ ಫ್ರೇಮ್ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಗುರಿಯತ್ತ ಹಿಡಿಯಿರಿ.',
      notReadyPreview: 'ಕ್ಯಾಮೆರಾ ಪೂರ್ವವೀಕ್ಷಣೆ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ.',
      switchedTo: '{label} ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ',
    },
    radar: {
      onButton: 'ಅಡೆತಡೆ ರೇಡಾರ್: ಆನ್',
      offButton: 'ಅಡೆತಡೆ ರೇಡಾರ್: ಆಫ್',
      startingButton: 'ರೇಡಾರ್ ಪ್ರಾರಂಭ…',
      laneLeftShort: 'ಎಡ',
      laneCenterShort: 'ಮಧ್ಯ',
      laneRightShort: 'ಬಲ',
      laneLeft: 'ಎಡ',
      laneCenter: 'ಮಧ್ಯ',
      laneRight: 'ಬಲ',
      laneClear: 'ಖಾಲಿ',
      laneWarning: 'ಹತ್ತಿರದಲ್ಲಿ ಅಡೆತಡೆ',
      laneCritical: 'ಅತಿ ಹತ್ತಿರದ ಅಡೆತಡೆ',
      activeSpeech: 'ಅಡೆತಡೆ ರೇಡಾರ್ ಸಕ್ರಿಯವಾಗಿದೆ',
      pausedSpeech: 'ಅಡೆತಡೆ ರೇಡಾರ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ',
      errorSpeech: 'ಆಫ್‌ಲೈನ್ ಅಡೆತಡೆ ರೇಡಾರ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
      stepLeft: 'ಮುಂದೆ ಅಡೆತಡೆ ಇದೆ, ಎಡಕ್ಕೆ ಸರಿಯಿರಿ',
      stepRight: 'ಮುಂದೆ ಅಡೆತಡೆ ಇದೆ, ಬಲಕ್ಕೆ ಸರಿಯಿರಿ',
      stopBlocked: 'ಮುಂದೆ ದಾರಿ ಮುಚ್ಚಿದೆ, ನಿಲ್ಲಿರಿ',
      pathClear: 'ದಾರಿ ಸ್ಪಷ್ಟವಾಗಿದೆ',
      veryCloseAheadLeft: 'ಮುಂದೆ {object} ಇದೆ, ಎಡಕ್ಕೆ ಸರಿಯಿರಿ',
      veryCloseAheadRight: 'ಮುಂದೆ {object} ಇದೆ, ಬಲಕ್ಕೆ ಸರಿಯಿರಿ',
      nearby: 'ಹತ್ತಿರದಲ್ಲಿದೆ',
      veryClose: 'ಅತಿ ಹತ್ತಿರದಲ್ಲಿದೆ',
      aheadTag: 'ಮುಂದೆ',
      onYourLeft: 'ನಿಮ್ಮ ಎಡಭಾಗದಲ್ಲಿ',
      directlyAhead: 'ನೇರವಾಗಿ ನಿಮ್ಮ ಮುಂದೆ',
      onYourRight: 'ನಿಮ್ಮ ಬಲಭಾಗದಲ್ಲಿ',
      sideAlertTemplate: '{direction} {object} {proximity}',
      stairsUp: 'ಎಚ್ಚರಿಕೆ, ಮುಂದೆ ಮೇಲಕ್ಕೆ ಹತ್ತುವ ಮೆಟ್ಟಿಲುಗಳಿವೆ',
      stairsDown: 'ಎಚ್ಚರಿಕೆ, ಮುಂದೆ ಕೆಳಗೆ ಇಳಿಯುವ ಮೆಟ್ಟಿಲುಗಳಿವೆ',
      curbDrop: 'ಎಚ್ಚರಿಕೆ, ಮುಂದೆ ಮೆಟ್ಟಿಲು ಅಥವಾ ಅಂಚು ಇದೆ',
      stepHazardHud: 'ಮುಂದೆ ಮೆಟ್ಟಿಲು / ಅಂಚು',
      objects: KN_OBJECTS,
    },
    actions: {
      readThis: 'ಇದನ್ನು ಓದು',
      readThisSub: 'ಪಠ್ಯ ಮತ್ತು ಹಣ',
      describe: 'ವಿವರಿಸು',
      describeSub: 'ಸುತ್ತಮುತ್ತಲಿನ ದೃಶ್ಯ',
      voiceAssistant: 'ಧ್ವನಿ ಸಹಾಯಕ',
      voiceAssistantSub: 'ಏನಾದರೂ ಕೇಳಿ ಅಥವಾ ಆಜ್ಞೆ ನೀಡಿ',
      listening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…',
      listeningSub: '{lang} ದಲ್ಲಿ ಮಾತನಾಡಿ (ನಿಲ್ಲಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ)',
      repeat: 'ಮತ್ತೆ ಹೇಳು',
      close: 'ಮುಚ್ಚಿ',
    },
    captions: {
      textCurrencyTitle: 'ಪಠ್ಯ ಮತ್ತು ಹಣ',
      textCurrencyLoading: 'ಪಠ್ಯ ಮತ್ತು ನೋಟುಗಳನ್ನು ಓದುತ್ತಿದೆ…',
      sceneTitle: 'ಸುತ್ತಮುತ್ತಲಿನ ವಿವರಣೆ',
      sceneLoading: 'ನಿಮ್ಮ ಸುತ್ತಮುತ್ತಲನ್ನು ವಿಶ್ಲೇಷಿಸುತ್ತಿದೆ…',
      qaTitle: 'ದೃಶ್ಯ ಪ್ರಶ್ನೋತ್ತರ',
      qaLoadingPrefix: 'ಉತ್ತರ ಹುಡುಕುತ್ತಿದೆ',
      apiKeyRequiredTitle: 'API ಕೀ ಅಗತ್ಯವಿದೆ',
      cameraNotReadyTitle: 'ಕ್ಯಾಮೆರಾ ಸಿದ್ಧವಾಗಿಲ್ಲ',
      analysisErrorTitle: 'ವಿಶ್ಲೇಷಣೆ ದೋಷ',
      voiceAssistantTitle: 'ಧ್ವನಿ ಸಹಾಯಕ',
      faceRecTitle: 'ಮುಖ ಗುರುತಿಸುವಿಕೆ',
      recognizedPersonTitle: 'ಗುರುತಿಸಿದ ವ್ಯಕ್ತಿ',
    },
    announcements: {
      tapToStart: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ ಪ್ರಾರಂಭಿಸಲು ಎಲ್ಲಿಯಾದರೂ ಟ್ಯಾಪ್ ಮಾಡಿ.',
      orientation:
        'ಅಸಿಸ್ಟಿವ್ ವಿಷನ್ ಸಿದ್ಧವಾಗಿದೆ. ಮೇಲ್ಭಾಗವು ಅಡೆತಡೆ ರೇಡಾರ್ ಅನ್ನು ಆನ್ ಅಥವಾ ಆಫ್ ಮಾಡುತ್ತದೆ. ಕೆಳ ಎಡಭಾಗವು ಪಠ್ಯ ಮತ್ತು ಹಣವನ್ನು ಓದುತ್ತದೆ. ಕೆಳ ಬಲಭಾಗವು ಸುತ್ತಮುತ್ತಲಿನ ದೃಶ್ಯವನ್ನು ವಿವರಿಸುತ್ತದೆ.',
      stillAnalyzing: 'ಇನ್ನೂ ವಿಶ್ಲೇಷಿಸುತ್ತಿದೆ, ದಯವಿಟ್ಟು ಕಾಯಿರಿ',
      setApiKeyFirst: 'ದಯವಿಟ್ಟು ಮೊದಲು ನಿಮ್ಮ Google API ಕೀಯನ್ನು ನಮೂದಿಸಿ',
      nothingToRepeat: 'ಮತ್ತೆ ಹೇಳಲು ಇನ್ನೂ ಏನೂ ಇಲ್ಲ.',
      sonarEnabled: 'ಸ್ಪೇಷಿಯಲ್ ಸೋನಾರ್ ಸಕ್ರಿಯವಾಗಿದೆ',
      sonarMuted: 'ಸ್ಪೇಷಿಯಲ್ ಸೋನಾರ್ ಮ್ಯೂಟ್ ಆಗಿದೆ',
      wearableEnabled: 'ವೇರಬಲ್ ಹ್ಯಾಂಡ್ಸ್-ಫ್ರೀ ನಿಯಂತ್ರಣ ಸಕ್ರಿಯವಾಗಿದೆ',
      wearablePaused: 'ವೇರಬಲ್ ನಿಯಂತ್ರಣ ನಿಲ್ಲಿಸಲಾಗಿದೆ',
      languageChanged: 'ಕನ್ನಡ ಆಯ್ಕೆಯಾಗಿದೆ',
      voiceUnavailable:
        'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಬಟನ್ ಬಳಸಿ.',
      noSavedContactsInFront: 'ಉಳಿಸಿದ ಸಂಪರ್ಕಗಳು ಯಾರೂ ಮುಂದೆ ಕಂಡುಬಂದಿಲ್ಲ',
      faceRecError: 'ಮುಖ ಗುರುತಿಸುವಿಕೆ ನಡೆಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
      personDirectionTemplate: '{name} {direction} ಇದ್ದಾರೆ',
      noSpeechHeard: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      micDenied: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ.',
      noMicDetected: 'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ.',
      voiceError: 'ಧ್ವನಿ ಆಜ್ಞೆಯನ್ನು ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
    apiModal: {
      title: 'GEMINI API ಕೀ',
      closeAria: 'API ಕೀ ವಿಂಡೋ ಮುಚ್ಚಿ',
      description:
        'ನೋಟು ಎಣಿಕೆ, ಔಷಧಿ ಲೇಬಲ್, ದೃಶ್ಯ ವಿವರಣೆ ಮತ್ತು ಪ್ರಶ್ನೋತ್ತರಕ್ಕಾಗಿ ಈ ಸಾಧನದಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲಾಗುತ್ತದೆ.',
      inputLabel: 'Google Gemini API ಕೀ',
      showAria: 'ಕೀ ತೋರಿಸಿ',
      hideAria: 'ಕೀ ಮರೆಮಾಡಿ',
      saveKey: 'ಕೀ ಉಳಿಸಿ',
      testKey: 'ಕೀ ಪರೀಕ್ಷಿಸಿ',
      testing: 'ಪರೀಕ್ಷೆ…',
      clearKey: 'ಕೀ ಅಳಿಸಿ',
      close: 'ಮುಚ್ಚಿ',
      enterKeyFirst: 'ಪರೀಕ್ಷಿಸುವ ಮೊದಲು API ಕೀಯನ್ನು ನಮೂದಿಸಿ.',
      verifiedActive: 'API ಕೀ ಪರಿಶೀಲಿಸಲಾಗಿದೆ ಮತ್ತು ಸಕ್ರಿಯವಾಗಿದೆ',
      savedSpeech: 'API ಕೀ ಉಳಿಸಲಾಗಿದೆ',
      clearedSpeech: 'API ಕೀ ಅಳಿಸಲಾಗಿದೆ',
    },
    settingsModal: {
      title: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      closeAria: 'ಸೆಟ್ಟಿಂಗ್ಸ್ ಮುಚ್ಚಿ',
      switchCamera: 'ಕ್ಯಾಮೆರಾ ಬದಲಿಸಿ',
      activePrefix: 'ಸಕ್ರಿಯ',
      cycle: 'ಬದಲಿಸಿ',
      stereoSonar: 'ಸ್ಟೀರಿಯೋ ಸೋನಾರ್',
      stereoSonarSub: 'ಎಡ, ಮಧ್ಯ, ಬಲ ಧ್ವನಿ ಸಂಕೇತಗಳು',
      wearableControls: 'ವೇರಬಲ್ ನಿಯಂತ್ರಣಗಳು',
      wearableControlsSub: 'ಬ್ಲೂಟೂತ್ ಇಯರ್‌ಬಡ್ ಮತ್ತು ಶಟರ್ ಶಾರ್ಟ್‌ಕಟ್',
      stepStairAlerts: 'ಮೆಟ್ಟಿಲು ಮತ್ತು ಅಂಚಿನ ಎಚ್ಚರಿಕೆಗಳು',
      stepStairAlertsSub: 'ಮುಂದಿರುವ ಮೆಟ್ಟಿಲುಗಳು ಮತ್ತು ಅಂಚುಗಳನ್ನು ಗುರುತಿಸುತ್ತದೆ',
      savedContacts: 'ಉಳಿಸಿದ ಜನರು / ಫೇಸ್ ಐಡಿ',
      savedContactsSub: 'ಸಾಧನದಲ್ಲಿ • {count} ಉಳಿಸಲಾಗಿದೆ',
      on: 'ಆನ್',
      off: 'ಆಫ್',
      manage: 'ನಿರ್ವಹಿಸಿ',
      close: 'ಮುಚ್ಚಿ',
    },
    contactsModal: {
      title: 'ಉಳಿಸಿದ ಜನರು',
      closeAria: 'ಉಳಿಸಿದ ಜನರ ವಿಂಡೋ ಮುಚ್ಚಿ',
      privacyNotice: '100% ಸಾಧನದಲ್ಲೇ • ಕ್ಲೌಡ್‌ಗೆ ಅಪ್‌ಲೋಡ್ ಆಗುವುದಿಲ್ಲ',
      nameLabel: 'ವ್ಯಕ್ತಿಯ ಹೆಸರು',
      namePlaceholder: 'ಉದಾ. ರಾಹುಲ್, ಅಮ್ಮ, ಪ್ರಿಯಾ',
      consentLabel: 'ಸ್ಪಷ್ಟ ಸಮ್ಮತಿ ನೀಡಲಾಗಿದೆ',
      captureAndSave: 'ಮುಖ ಸೆರೆಹಿಡಿದು ಉಳಿಸಿ',
      capturing: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
      savedContactsHeader: 'ಉಳಿಸಿದ ಸಂಪರ್ಕಗಳು',
      emptyState:
        'ಇನ್ನೂ ಯಾವುದೇ ಸಂಪರ್ಕ ಉಳಿಸಿಲ್ಲ. ಸಮ್ಮತಿಯೊಂದಿಗೆ ಒಬ್ಬ ವ್ಯಕ್ತಿಯ ಮುಖವನ್ನು ಕ್ಯಾಮೆರಾ ಮುಂದೆ ಇರಿಸಿ.',
      consentBadge: 'ಸಮ್ಮತಿ ಇದೆ • ಸಾಧನದಲ್ಲೇ',
      deleteBtn: 'ಅಳಿಸಿ',
      close: 'ಮುಚ್ಚಿ',
      enterNameFirst: 'ಮೊದಲು ವ್ಯಕ್ತಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
      grantConsentFirst: 'ಮುಖವನ್ನು ಉಳಿಸಲು ಸ್ಪಷ್ಟ ಸಮ್ಮತಿ ಅಗತ್ಯವಿದೆ.',
      savedSuccessTemplate: '{name} ಅವರನ್ನು ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.',
      removedTemplate: '{name} ಅವರನ್ನು ತೆಗೆದುಹಾಕಲಾಗಿದೆ',
      noClearFace:
        'ಸ್ಪಷ್ಟ ಮುಖ ಕಂಡುಬಂದಿಲ್ಲ. ಒಬ್ಬ ವ್ಯಕ್ತಿಯ ಮುಖವನ್ನು ನೇರವಾಗಿ ಇರಿಸಿ.',
      multipleFaces:
        'ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಮುಖಗಳು ಕಂಡಿವೆ. ಉಳಿಸಲು ಒಬ್ಬರು ಮಾತ್ರ ಇರಬೇಕು.',
      captureFailed: 'ಮುಖದ ವಿವರ ಸೆರೆಹಿಡಿಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
  },

  'ml-IN': {
    languagePill: 'ഭാഷ: മല',
    languageName: 'മലയാളം',
    header: {
      apiKey: 'API കീ',
      apiKeySavedAria: 'API കീ സേവ് ചെയ്തു. മാറ്റാൻ ടാപ്പ് ചെയ്യുക.',
      apiKeySetupAria: 'Gemini API കീ സജ്ജമാക്കുക',
      settings: 'സെറ്റിംഗ്സ്',
      settingsAria: 'സെറ്റിംഗ്സ് തുറക്കുക: ക്യാമറ, സോണാർ, വെയറബിൾ, ആളുകൾ',
      languageAria: 'ഭാഷ മലയാളം. ഭാഷ മാറ്റാൻ ടാപ്പ് ചെയ്യുക.',
    },
    statusBar: {
      camLabel: 'ക്യാമറ',
      camStarting: 'തുടങ്ങുന്നു…',
      camReady: 'ക്യാമറ സജ്ജം',
      camError: 'ക്യാമറ പിശക്',
      radarLabel: 'റഡാർ',
      radarReady: 'റഡാർ സജ്ജം',
      radarOff: 'റഡാർ ഓഫ്',
      radarLoading: 'സ്കാൻ…',
      radarError: 'റഡാർ പിശക്',
      scanning: 'സ്കാൻ…',
      analyzing: 'വിശകലനം…',
    },
    camera: {
      startingCamera: 'ക്യാമറ തുടങ്ങുന്നു…',
      tapToRetry: 'വീണ്ടും ശ്രമിക്കുക',
      requiresHttps: 'ക്യാമറയ്ക്ക് HTTPS അല്ലെങ്കിൽ localhost ആവശ്യമാണ്',
      permissionDenied:
        'അനുമതി നിഷേധിച്ചു. ക്യാമറ അനുമതി നൽകി വീണ്ടും ശ്രമിക്കുക.',
      cameraBusy: 'ക്യാമറ മറ്റൊരു ആപ്പിൽ ഉപയോഗത്തിലാണ്.',
      noCamera: 'ഈ ഉപകരണത്തിൽ ക്യാമറ കണ്ടെത്താനായില്ല.',
      timedOut: 'ക്യാമറ തുടങ്ങാൻ സമയമെടുത്തു. വീണ്ടും ശ്രമിക്കുക.',
      unableToStart: 'ക്യാമറ സ്ട്രീം തുടങ്ങാൻ കഴിഞ്ഞില്ല.',
      notReadyFrame:
        'ക്യാമറ ഫ്രെയിം തയ്യാറായിട്ടില്ല. ക്യാമറ ലക്ഷ്യത്തിലേക്ക് പിടിക്കുക.',
      notReadyPreview: 'ക്യാമറ പ്രിവ്യൂ തയ്യാറായിട്ടില്ല.',
      switchedTo: '{label} ലേക്ക് മാറ്റി',
    },
    radar: {
      onButton: 'തടസ്സ റഡാർ: ഓൺ',
      offButton: 'തടസ്സ റഡാർ: ഓഫ്',
      startingButton: 'റഡാർ തുടങ്ങുന്നു…',
      laneLeftShort: 'ഇട',
      laneCenterShort: 'നടു',
      laneRightShort: 'വല',
      laneLeft: 'ഇടത്',
      laneCenter: 'നടുവിൽ',
      laneRight: 'വലത്',
      laneClear: 'വഴി തുറന്നിരിക്കുന്നു',
      laneWarning: 'അടുത്ത് തടസ്സം',
      laneCritical: 'വളരെ അടുത്ത് തടസ്സം',
      activeSpeech: 'തടസ്സ റഡാർ ഓൺ ചെയ്തു',
      pausedSpeech: 'തടസ്സ റഡാർ ഓഫ് ചെയ്തു',
      errorSpeech: 'ഓഫ്‌ലൈൻ തടസ്സ റഡാർ തുടങ്ങാൻ കഴിഞ്ഞില്ല.',
      stepLeft: 'മുന്നിൽ തടസ്സമുണ്ട്, ഇടത്തോട്ട് മാറുക',
      stepRight: 'മുന്നിൽ തടസ്സമുണ്ട്, വലത്തോട്ട് മാറുക',
      stopBlocked: 'മുന്നിൽ വഴി അടഞ്ഞിരിക്കുന്നു, നിൽക്കുക',
      pathClear: 'വഴി തെളിഞ്ഞിരിക്കുന്നു',
      veryCloseAheadLeft: 'മുന്നിൽ {object} ഉണ്ട്, ഇടത്തോട്ട് മാറുക',
      veryCloseAheadRight: 'മുന്നിൽ {object} ഉണ്ട്, വലത്തോട്ട് മാറുക',
      nearby: 'അടുത്തുണ്ട്',
      veryClose: 'വളരെ അടുത്തുണ്ട്',
      aheadTag: 'മുന്നിൽ',
      onYourLeft: 'നിങ്ങളുടെ ഇടതുവശത്ത്',
      directlyAhead: 'നേരെ മുന്നിൽ',
      onYourRight: 'നിങ്ങളുടെ വലതുവശത്ത്',
      sideAlertTemplate: '{direction} {object} {proximity}',
      stairsUp: 'സൂക്ഷിക്കുക, മുന്നിൽ മുകളിലേക്കുള്ള പടികളുണ്ട്',
      stairsDown: 'സൂക്ഷിക്കുക, മുന്നിൽ താഴേക്കുള്ള പടികളുണ്ട്',
      curbDrop: 'സൂക്ഷിക്കുക, മുന്നിൽ പടിയോ അരികുകളോ ഉണ്ട്',
      stepHazardHud: 'മുന്നിൽ പടി / അരിക്',
      objects: ML_OBJECTS,
    },
    actions: {
      readThis: 'ഇത് വായിക്കൂ',
      readThisSub: 'എഴുത്തും പണവും',
      describe: 'വിവരിക്കൂ',
      describeSub: 'ചുറ്റുപാടുകൾ',
      voiceAssistant: 'വോയ്സ് അസിസ്റ്റന്റ്',
      voiceAssistantSub: 'എന്തും ചോദിക്കാം',
      listening: 'കേൾക്കുന്നു…',
      listeningSub: '{lang} ൽ സംസാരിക്കുക (നിർത്താൻ ടാപ്പ് ചെയ്യുക)',
      repeat: 'വീണ്ടും പറയൂ',
      close: 'അടയ്ക്കുക',
    },
    captions: {
      textCurrencyTitle: 'എഴുത്തും പണവും',
      textCurrencyLoading: 'എഴുത്തും നോട്ടുകളും വായിക്കുന്നു…',
      sceneTitle: 'ചുറ്റുപാട് വിവരണം',
      sceneLoading: 'നിങ്ങളുടെ ചുറ്റുപാടുകൾ വിശകലനം ചെയ്യുന്നു…',
      qaTitle: 'ദൃശ്യ ചോദ്യോത്തരം',
      qaLoadingPrefix: 'ഉത്തരം തേടുന്നു',
      apiKeyRequiredTitle: 'API കീ ആവശ്യമാണ്',
      cameraNotReadyTitle: 'ക്യാമറ തയ്യാറല്ല',
      analysisErrorTitle: 'വിശകലന പിശക്',
      voiceAssistantTitle: 'വോയ്സ് അസിസ്റ്റന്റ്',
      faceRecTitle: 'മുഖം തിരിച്ചറിയൽ',
      recognizedPersonTitle: 'തിരിച്ചറിഞ്ഞ ആൾ',
    },
    announcements: {
      tapToStart: 'ശബ്ദ മാർഗ്ഗനിർദ്ദേശം തുടങ്ങാൻ എവിടെയെങ്കിലും ടാപ്പ് ചെയ്യുക.',
      orientation:
        'അസിസ്റ്റീവ് വിഷൻ തയ്യാറാണ്. മുകൾ ഭാഗം തടസ്സ റഡാർ ഓണും ഓഫുമാക്കും. താഴെ ഇടതുഭാഗം എഴുത്തും പണവും വായിക്കും. താഴെ വലതുഭാഗം ചുറ്റുപാടുകൾ വിവരിക്കും.',
      stillAnalyzing: 'ഇപ്പോഴും വിശകലനം ചെയ്യുന്നു, ദയവായി കാത്തിരിക്കുക',
      setApiKeyFirst: 'ദയവായി ആദ്യം നിങ്ങളുടെ Google API കീ നൽകുക',
      nothingToRepeat: 'വീണ്ടും പറയാൻ ഒന്നും ഇല്ല.',
      sonarEnabled: 'സ്പേഷ്യൽ സോണാർ ഓൺ ചെയ്തു',
      sonarMuted: 'സ്പേഷ്യൽ സോണാർ മ്യൂട്ട് ചെയ്തു',
      wearableEnabled: 'വെയറബിൾ ഹാൻഡ്‌സ്-ഫ്രീ നിയന്ത്രണം ഓൺ ചെയ്തു',
      wearablePaused: 'വെയറബിൾ നിയന്ത്രണം നിർത്തി',
      languageChanged: 'മലയാളം തിരഞ്ഞെടുത്തു',
      voiceUnavailable:
        'ഈ ബ്രൗസറിൽ ശബ്ദ തിരിച്ചറിയൽ ലഭ്യമല്ല. ബട്ടണുകൾ ഉപയോഗിക്കുക.',
      noSavedContactsInFront: 'സേവ് ചെയ്ത ആളുകളാരും മുന്നിൽ ഇല്ല',
      faceRecError: 'മുഖം തിരിച്ചറിയൽ പ്രവർത്തിപ്പിക്കാനായില്ല.',
      personDirectionTemplate: '{name} {direction} ഉണ്ട്',
      noSpeechHeard: 'ശബ്ദം കേട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.',
      micDenied: 'മൈക്രോഫോൺ അനുമതി നിഷേധിച്ചു.',
      noMicDetected: 'മൈക്രോഫോൺ കണ്ടെത്താനായില്ല.',
      voiceError: 'ശബ്ദ നിർദ്ദേശം തിരിച്ചറിയാനായില്ല.',
    },
    apiModal: {
      title: 'GEMINI API കീ',
      closeAria: 'API കീ വിൻഡോ അടയ്ക്കുക',
      description:
        'നോട്ടുകൾ എണ്ണാനും മരുന്ന് ലേബൽ വായിക്കാനും ചുറ്റുപാടുകൾ വിവരിക്കാനും ഈ ഉപകരണത്തിൽ സുരക്ഷിതമായി സൂക്ഷിക്കുന്നു.',
      inputLabel: 'Google Gemini API കീ',
      showAria: 'കീ കാണിക്കുക',
      hideAria: 'കീ മറയ്ക്കുക',
      saveKey: 'കീ സേവ് ചെയ്യുക',
      testKey: 'കീ പരിശോധിക്കുക',
      testing: 'പരിശോധിക്കുന്നു…',
      clearKey: 'കീ നീക്കം ചെയ്യുക',
      close: 'അടയ്ക്കുക',
      enterKeyFirst: 'പരിശോധിക്കുന്നതിന് മുമ്പ് API കീ നൽകുക.',
      verifiedActive: 'API കീ സ്ഥിരീകരിച്ചു, സജീവമാണ്',
      savedSpeech: 'API കീ സേവ് ചെയ്തു',
      clearedSpeech: 'API കീ നീക്കം ചെയ്തു',
    },
    settingsModal: {
      title: 'സെറ്റിംഗ്സ്',
      closeAria: 'സെറ്റിംഗ്സ് അടയ്ക്കുക',
      switchCamera: 'ക്യാമറ മാറ്റുക',
      activePrefix: 'സജീവം',
      cycle: 'മാറ്റുക',
      stereoSonar: 'സ്റ്റീരിയോ സോണാർ',
      stereoSonarSub: 'ഇടത്, നടു, വലത് ശബ്ദ സൂചനകൾ',
      wearableControls: 'വെയറബിൾ നിയന്ത്രണങ്ങൾ',
      wearableControlsSub: 'ബ്ലൂടൂത്ത് ഇയർബഡ് & ഷട്ടർ കുറുക്കുവഴികൾ',
      stepStairAlerts: 'പടി & സ്റ്റെയർ മുന്നറിയിപ്പ്',
      stepStairAlertsSub: 'മുന്നിലുള്ള പടികളും അരികുകളും തിരിച്ചറിയുന്നു',
      savedContacts: 'സേവ് ചെയ്ത ആളുകൾ / ഫേസ് ഐഡി',
      savedContactsSub: 'ഉപകരണത്തിൽ • {count} സേവ് ചെയ്തു',
      on: 'ഓൺ',
      off: 'ഓഫ്',
      manage: 'നിയന്ത്രിക്കുക',
      close: 'അടയ്ക്കുക',
    },
    contactsModal: {
      title: 'സേവ് ചെയ്ത ആളുകൾ',
      closeAria: 'സേവ് ചെയ്ത ആളുകൾ അടയ്ക്കുക',
      privacyNotice: '100% ഉപകരണത്തിൽ • ക്ലൗഡിലേക്ക് അപ്‌ലോഡ് ചെയ്യില്ല',
      nameLabel: 'വ്യക്തിയുടെ പേര്',
      namePlaceholder: 'ഉദാ. രാഹുൽ, അമ്മ, പ്രിയ',
      consentLabel: 'വ്യക്തമായ സമ്മതം നൽകിയിട്ടുണ്ട്',
      captureAndSave: 'മുഖം പകർത്തി സേവ് ചെയ്യുക',
      capturing: 'സേവ് ചെയ്യുന്നു…',
      savedContactsHeader: 'സേവ് ചെയ്ത കോൺടാക്റ്റുകൾ',
      emptyState:
        'ഇതുവരെ കോൺടാക്റ്റുകൾ സേവ് ചെയ്തിട്ടില്ല. സമ്മതത്തോടെ ഒരാളുടെ മുഖം ക്യാമറയ്ക്ക് മുന്നിൽ പിടിക്കുക.',
      consentBadge: 'സമ്മതം നൽകി • ഉപകരണത്തിൽ',
      deleteBtn: 'നീക്കം ചെയ്യുക',
      close: 'അടയ്ക്കുക',
      enterNameFirst: 'ആദ്യം വ്യക്തിയുടെ പേര് നൽകുക.',
      grantConsentFirst: 'മുഖം സേവ് ചെയ്യാൻ വ്യക്തമായ സമ്മതം ആവശ്യമാണ്.',
      savedSuccessTemplate: '{name} ഈ ഉപകരണത്തിൽ സേവ് ചെയ്തു.',
      removedTemplate: '{name} നീക്കം ചെയ്തു',
      noClearFace: 'വ്യക്തമായ മുഖം കണ്ടില്ല. ഒരു മുഖം ക്യാമറയ്ക്ക് നേരെ പിടിക്കുക.',
      multipleFaces:
        'ഒന്നിലധികം മുഖങ്ങൾ ഉണ്ട്. സേവ് ചെയ്യാൻ ഒരാൾ മാത്രം മതി.',
      captureFailed: 'മുഖത്തിന്റെ വിവരങ്ങൾ പകർത്താനായില്ല.',
    },
  },
};

export function getTranslations(lang: LanguageCode): AppTranslations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS['en-US'];
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{${key}}`, String(value));
  }
  return result;
}

export function translateObjectLabel(
  rawLabel: string,
  lang: LanguageCode,
): string {
  const dict = getTranslations(lang).radar.objects;
  const normalized = rawLabel.trim().toLowerCase();
  return dict[normalized] ?? rawLabel;
}

export function translateFaceDirection(
  direction: 'on your left' | 'directly ahead' | 'on your right',
  lang: LanguageCode,
): string {
  const r = getTranslations(lang).radar;
  if (direction === 'on your left') return r.onYourLeft;
  if (direction === 'on your right') return r.onYourRight;
  return r.directlyAhead;
}
