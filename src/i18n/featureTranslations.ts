import type { LanguageCode } from '../config/appConfig';

export interface FeatureTranslations {
  fastApproach: string;
  chips: {
    expiry: string;
    color: string;
    receipt: string;
  };
  modes: {
    medicineTitle: string;
    medicineLoading: string;
    colorTitle: string;
    colorLoading: string;
    receiptTitle: string;
    receiptLoading: string;
    locationTitle: string;
    locationLoading: string;
    sosTitle: string;
  };
  announcements: {
    openingEmergencySms: string;
    locationUnavailable: string;
  };
  settings: {
    autoTorch: string;
    autoTorchSub: string;
    emergencyPhone: string;
    emergencyPhonePlaceholder: string;
    emergencyPhoneHint: string;
  };
}

export const FEATURE_TRANSLATIONS: Record<LanguageCode, FeatureTranslations> = {
  'en-US': {
    fastApproach: 'FAST APPROACH!',
    chips: {
      expiry: 'EXPIRY',
      color: 'COLOR',
      receipt: 'RECEIPT',
    },
    modes: {
      medicineTitle: 'MEDICINE & EXPIRY',
      medicineLoading: 'Checking medicine name, dosage, and expiry date…',
      colorTitle: 'COLOR & OUTFIT',
      colorLoading: 'Identifying colors, patterns, and outfit details…',
      receiptTitle: 'BILL & RECEIPT',
      receiptLoading: 'Summarizing store, items, tax, and total…',
      locationTitle: 'WHERE AM I',
      locationLoading: 'Checking GPS coordinates and surroundings…',
      sosTitle: 'EMERGENCY SOS',
    },
    announcements: {
      openingEmergencySms:
        'Opening emergency message with your live GPS location',
      locationUnavailable:
        'Unable to get GPS location. Please enable location services and try again.',
    },
    settings: {
      autoTorch: 'FLASHLIGHT / AUTO-TORCH',
      autoTorchSub: 'Lights dark scenes automatically',
      emergencyPhone: 'Emergency Contact Phone',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'Used for voice SOS emergency SMS',
    },
  },

  'hi-IN': {
    fastApproach: 'तेज़ खतरा पास!',
    chips: {
      expiry: 'समाप्ति',
      color: 'रंग',
      receipt: 'बिल',
    },
    modes: {
      medicineTitle: 'दवा और समाप्ति तिथि',
      medicineLoading: 'दवा का नाम, खुराक और समाप्ति तिथि जाँची जा रही है…',
      colorTitle: 'रंग और पहनावा',
      colorLoading: 'रंग, पैटर्न और कपड़ों की पहचान हो रही है…',
      receiptTitle: 'बिल और रसीद',
      receiptLoading: 'दुकान, सामान, कर और कुल राशि पढ़ी जा रही है…',
      locationTitle: 'मैं कहाँ हूँ',
      locationLoading: 'GPS स्थान और आस-पास का विवरण जाँचा जा रहा है…',
      sosTitle: 'आपातकालीन SOS',
    },
    announcements: {
      openingEmergencySms:
        'आपके लाइव GPS स्थान के साथ आपातकालीन संदेश खोला जा रहा है',
      locationUnavailable:
        'GPS स्थान नहीं मिल सका। कृपया लोकेशन सेवा चालू करें।',
    },
    settings: {
      autoTorch: 'फ़्लैशलाइट / ऑटो-टॉर्च',
      autoTorchSub: 'अंधेरे में अपने आप रोशनी चालू करें',
      emergencyPhone: 'आपातकालीन संपर्क फ़ोन नंबर',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'वॉइस SOS आपातकालीन SMS के लिए उपयोग होता है',
    },
  },

  'ta-IN': {
    fastApproach: 'வேக ஆபத்து!',
    chips: {
      expiry: 'காலாவதி',
      color: 'நிறம்',
      receipt: 'ரசீது',
    },
    modes: {
      medicineTitle: 'மருந்து & காலாவதி',
      medicineLoading: 'மருந்து பெயர், அளவு மற்றும் காலாவதி தேதி பார்க்கிறது…',
      colorTitle: 'நிறம் & உடை',
      colorLoading: 'நிறங்கள், வடிவம் மற்றும் உடை விவரம் அறிகிறது…',
      receiptTitle: 'பில் & ரசீது',
      receiptLoading: 'கடை, பொருட்கள், வரி மற்றும் மொத்த தொகை படிக்கிறது…',
      locationTitle: 'நான் எங்கே',
      locationLoading: 'GPS இடம் மற்றும் சுற்றுப்புறத்தை ஆய்வு செய்கிறது…',
      sosTitle: 'அவசர SOS',
    },
    announcements: {
      openingEmergencySms:
        'உங்கள் நேரடி GPS இடத்துடன் அவசர செய்தி திறக்கப்படுகிறது',
      locationUnavailable:
        'GPS இடம் பெற முடியவில்லை. லொகேஷன் சேவையை இயக்கவும்.',
    },
    settings: {
      autoTorch: 'ஃப்ளாஷ்லைட் / ஆட்டோ-டார்ச்',
      autoTorchSub: 'இருட்டில் தானாக ஒளியை இயக்கும்',
      emergencyPhone: 'அவசர தொடர்பு எண்',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'குரல் SOS அவசர SMSக்கு பயன்படும்',
    },
  },

  'te-IN': {
    fastApproach: 'వేగవంతమైన ముప్పు!',
    chips: {
      expiry: 'గడువు',
      color: 'రంగు',
      receipt: 'బిల్లు',
    },
    modes: {
      medicineTitle: 'మందు & గడువు తేదీ',
      medicineLoading: 'మందు పేరు, మోతాదు మరియు గడువు తేదీ తనిఖీ చేస్తోంది…',
      colorTitle: 'రంగు & దుస్తులు',
      colorLoading: 'రంగులు, నమూనా మరియు దుస్తుల వివరాలు గుర్తిస్తోంది…',
      receiptTitle: 'బిల్లు & రసీదు',
      receiptLoading: 'దుకాణం, వస్తువులు, పన్ను మరియు మొత్తం చదువుతోంది…',
      locationTitle: 'నేను ఎక్కడ ఉన్నాను',
      locationLoading: 'GPS స్థానం మరియు పరిసరాలు తనిఖీ చేస్తోంది…',
      sosTitle: 'అత్యవసర SOS',
    },
    announcements: {
      openingEmergencySms:
        'మీ లైవ్ GPS స్థానంతో అత్యవసర సందేశం తెరవబడుతోంది',
      locationUnavailable:
        'GPS స్థానం పొందలేకపోయాము. దయచేసి లొకేషన్ ఆన్ చేయండి.',
    },
    settings: {
      autoTorch: 'ఫ్లాష్‌లైట్ / ఆటో-టార్చ్',
      autoTorchSub: 'చీకటిలో స్వయంగా లైట్ ఆన్ చేస్తుంది',
      emergencyPhone: 'అత్యవసర సంప్రదింపు ఫోన్ నంబర్',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'వాయిస్ SOS అత్యవసర SMS కోసం ఉపయోగించబడుతుంది',
    },
  },

  'kn-IN': {
    fastApproach: 'ವೇಗದ ಅಪಾಯ!',
    chips: {
      expiry: 'ಅವಧಿ',
      color: 'ಬಣ್ಣ',
      receipt: 'ರಸೀದಿ',
    },
    modes: {
      medicineTitle: 'ಔಷಧಿ ಮತ್ತು ಅವಧಿ',
      medicineLoading: 'ಔಷಧಿ ಹೆಸರು, ಪ್ರಮಾಣ ಮತ್ತು ಮುಕ್ತಾಯ ದಿನಾಂಕ ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
      colorTitle: 'ಬಣ್ಣ ಮತ್ತು ಉಡುಪು',
      colorLoading: 'ಬಣ್ಣಗಳು, ವಿನ್ಯಾಸ ಮತ್ತು ಬಟ್ಟೆಯ ವಿವರ ಗುರುತಿಸುತ್ತಿದೆ…',
      receiptTitle: 'ಬಿಲ್ ಮತ್ತು ರಸೀದಿ',
      receiptLoading: 'ಅಂಗಡಿ, ವಸ್ತುಗಳು, ತೆರಿಗೆ ಮತ್ತು ಒಟ್ಟು ಮೊತ್ತ ಓದುತ್ತಿದೆ…',
      locationTitle: 'ನಾನು ಎಲ್ಲಿದ್ದೇನೆ',
      locationLoading: 'GPS ಸ್ಥಳ ಮತ್ತು ಸುತ್ತಮುತ್ತಲನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
      sosTitle: 'ತುರ್ತು SOS',
    },
    announcements: {
      openingEmergencySms:
        'ನಿಮ್ಮ ಲೈವ್ GPS ಸ್ಥಳದೊಂದಿಗೆ ತುರ್ತು ಸಂದೇಶವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ',
      locationUnavailable:
        'GPS ಸ್ಥಳ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಲೊಕೇಶನ್ ಆನ್ ಮಾಡಿ.',
    },
    settings: {
      autoTorch: 'ಫ್ಲ್ಯಾಶ್‌ಲೈಟ್ / ಆಟೋ-ಟಾರ್ಚ್',
      autoTorchSub: 'ಕತ್ತಲೆಯಲ್ಲಿ ತಾನಾಗಿಯೇ ಬೆಳಕು ಆನ್ ಮಾಡುತ್ತದೆ',
      emergencyPhone: 'ತುರ್ತು ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆ',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'ಧ್ವನಿ SOS ತುರ್ತು SMS ಗಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ',
    },
  },

  'ml-IN': {
    fastApproach: 'വേഗത്തിലുള്ള അപകടം!',
    chips: {
      expiry: 'കാലാവധി',
      color: 'നിറം',
      receipt: 'ബിൽ',
    },
    modes: {
      medicineTitle: 'മരുന്നും കാലാവധിയും',
      medicineLoading: 'മരുന്നിന്റെ പേര്, അളവ്, കാലാവധി എന്നിവ പരിശോധിക്കുന്നു…',
      colorTitle: 'നിറവും വസ്ത്രവും',
      colorLoading: 'നിറങ്ങൾ, പാറ്റേൺ, വസ്ത്ര വിവരങ്ങൾ തിരിച്ചറിയുന്നു…',
      receiptTitle: 'ബില്ലും രസീതും',
      receiptLoading: 'കട, സാധനങ്ങൾ, നികുതി, ആകെ തുക എന്നിവ വായിക്കുന്നു…',
      locationTitle: 'ഞാൻ എവിടെയാണ്',
      locationLoading: 'GPS സ്ഥാനവും ചുറ്റുപാടുകളും പരിശോധിക്കുന്നു…',
      sosTitle: 'അടിയന്തര SOS',
    },
    announcements: {
      openingEmergencySms:
        'നിങ്ങളുടെ ലൈവ് GPS സ്ഥാനത്തോടൊപ്പം അടിയന്തര സന്ദേശം തുറക്കുന്നു',
      locationUnavailable:
        'GPS സ്ഥാനം ലഭിച്ചില്ല. ദയവായി ലൊക്കേഷൻ സേവനം ഓണാക്കുക.',
    },
    settings: {
      autoTorch: 'ഫ്ലാഷ്‌ലൈറ്റ് / ഓട്ടോ-ടോർച്ച്',
      autoTorchSub: 'ഇരുട്ടിൽ സ്വയം ലൈറ്റ് ഓണാക്കുന്നു',
      emergencyPhone: 'അടിയന്തര ഫോൺ നമ്പർ',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'വോയ്സ് SOS അടിയന്തര SMS-നായി ഉപയോഗിക്കുന്നു',
    },
  },
};

export function getFeatureTranslations(
  lang: LanguageCode,
): FeatureTranslations {
  return FEATURE_TRANSLATIONS[lang] ?? FEATURE_TRANSLATIONS['en-US'];
}
