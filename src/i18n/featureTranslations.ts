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
    galleryReadTitle: string;
    galleryDescribeTitle: string;
    galleryLoading: string;
    findTitle: string;
  };
  announcements: {
    openingEmergencySms: string;
    locationUnavailable: string;
    blurryOrDarkFrame: string;
    galleryError: string;
    speechRateUpdated: string;
  };
  findObject: {
    searchingStatus: string;
    spottedHud: string;
    spottedSpeech: string;
    notVisibleYet: string;
    stoppedSpeech: string;
    stopFind: string;
    sectionTitle: string;
    sectionSub: string;
    placeholder: string;
    startBtn: string;
    presets: {
      phone: string;
      bag: string;
      bottle: string;
      chair: string;
    };
    clock: {
      ten: string;
      eleven: string;
      twelve: string;
      one: string;
      two: string;
    };
    distance: {
      armsReach: string;
      fewSteps: string;
      acrossRoom: string;
    };
  };
  settings: {
    autoTorch: string;
    autoTorchSub: string;
    collisionVoice: string;
    collisionVoiceSub: string;
    emergencyPhone: string;
    emergencyPhonePlaceholder: string;
    emergencyPhoneHint: string;
    speechRateTitle: string;
    speechRateSub: string;
    speechRateSlow: string;
    speechRateNormal: string;
    speechRateFast: string;
    speechRateRapid: string;
    inspectGallery: string;
    inspectGallerySub: string;
    recentScansTitle: string;
    recentScansEmpty: string;
    replay: string;
    copy: string;
    copied: string;
    clearHistory: string;
  };
  contactsUpgrade: {
    relationshipLabel: string;
    relationshipPlaceholder: string;
    chooseGalleryPhoto: string;
    exportBackup: string;
    importBackup: string;
    exportedSuccessTemplate: string;
    importedSuccessTemplate: string;
    importFailed: string;
    verifyingOnline: string;
    consentDbBadge: string;
    defaultRelationship: string;
  };
  sightProfile: {
    sectionTitle: string;
    sectionSub: string;
    modeToggle: string;
    headerNoSpecsOn: string;
    headerNoSpecsOff: string;
    diopterLabel: string;
    diopterDecreaseAria: string;
    diopterIncreaseAria: string;
    presets: {
      mild: string;
      moderate: string;
      high: string;
      reading: string;
    };
    polarityLabel: string;
    themeStandard: string;
    themeYellowBlack: string;
    themeWhiteBlack: string;
    previewTitle: string;
    previewSample: string;
    previewMetaTemplate: string;
    zoomBadgeTemplate: string;
    wideBadge: string;
    modeOnAnnouncement: string;
    modeOffAnnouncement: string;
    touchConfirm: {
      readThis: string;
      describe: string;
      radarOn: string;
      radarOff: string;
      voice: string;
    };
  };
  sosAutomation: {
    autoCall: string;
    autoSms: string;
    autoWhatsapp: string;
    testPermissions: string;
    permCall: string;
    permSms: string;
    permLocation: string;
    granted: string;
    needed: string;
    dispatchedAnnouncement: string;
    smsSentStatus: string;
    callPlacedStatus: string;
    dialerFallbackStatus: string;
    whatsappLaunchedStatus: string;
    whatsappFailedStatus: string;
    statusBackgroundSms: string;
    statusDirectCall: string;
    statusWhatsappAuto: string;
    enableWhatsappAutoSend: string;
    activeBadge: string;
    offBadge: string;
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
      galleryReadTitle: 'PHOTO TEXT & CURRENCY',
      galleryDescribeTitle: 'PHOTO DESCRIPTION',
      galleryLoading: 'Inspecting selected gallery image…',
      findTitle: 'FIND OBJECT RADAR',
    },
    announcements: {
      openingEmergencySms:
        'Opening emergency message with your live GPS location',
      locationUnavailable:
        'Unable to get GPS location. Please enable location services and try again.',
      blurryOrDarkFrame:
        'Image is too blurry or dark. Hold steady and try again',
      galleryError: 'Unable to read the selected image. Please choose another photo.',
      speechRateUpdated: 'Voice speed set to {rate} times',
    },
    findObject: {
      searchingStatus: 'FINDING: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} found at {clock}, {distance}',
      notVisibleYet: '{target} is not in view yet. Pan the camera slowly.',
      stoppedSpeech: 'Stopped searching for {target}',
      stopFind: 'STOP FIND',
      sectionTitle: 'FIND OBJECT RADAR',
      sectionSub: 'Directional clock-face & haptic lock-on',
      placeholder: 'e.g. phone, bottle, bag, chair',
      startBtn: 'FIND',
      presets: {
        phone: 'Phone',
        bag: 'Bag',
        bottle: 'Bottle',
        chair: 'Chair',
      },
      clock: {
        ten: "10 o'clock",
        eleven: "11 o'clock",
        twelve: "12 o'clock, straight ahead",
        one: "1 o'clock",
        two: "2 o'clock",
      },
      distance: {
        armsReach: "within arm's reach",
        fewSteps: 'a few steps away',
        acrossRoom: 'across the room',
      },
    },
    settings: {
      autoTorch: 'FLASHLIGHT / AUTO-TORCH',
      autoTorchSub: 'Lights dark scenes automatically',
      collisionVoice: 'COLLISION VOICE ALERTS',
      collisionVoiceSub: 'Spoken steering only when impact is imminent',
      emergencyPhone: 'Emergency Contact Phone',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'Used for voice SOS emergency SMS',
      speechRateTitle: 'VOICE SPEECH SPEED',
      speechRateSub: 'Controls AI spoken playback speed',
      speechRateSlow: 'Slow',
      speechRateNormal: 'Normal',
      speechRateFast: 'Fast',
      speechRateRapid: 'Rapid',
      inspectGallery: 'INSPECT PHOTO FROM GALLERY',
      inspectGallerySub: 'Read text or notes from saved/WhatsApp photos',
      recentScansTitle: 'RECENT SCANS',
      recentScansEmpty: 'No recent scans saved yet.',
      replay: 'Replay',
      copy: 'Copy',
      copied: 'Copied',
      clearHistory: 'Clear',
    },
    contactsUpgrade: {
      relationshipLabel: 'Relationship (optional)',
      relationshipPlaceholder: 'e.g. Mom, Friend, Doctor',
      chooseGalleryPhoto: 'Choose Photo from Gallery',
      exportBackup: 'Export Backup',
      importBackup: 'Import Backup',
      exportedSuccessTemplate: 'Exported {count} contact(s) backup JSON.',
      importedSuccessTemplate: 'Imported backup ({count} contact(s) total).',
      importFailed: 'Invalid contact backup file.',
      verifyingOnline: 'Checking saved faces…',
      consentDbBadge: 'Consent granted • IndexedDB',
      defaultRelationship: 'Saved Contact',
    },
    sightProfile: {
      sectionTitle: 'NO-SPECTACLES / SIGHT INDEX',
      sectionSub: 'Adapts UI scale, sharpness & digital zoom to your diopter',
      modeToggle: 'NO-SPECTACLES MODE',
      headerNoSpecsOn: 'NO SPECS: ON',
      headerNoSpecsOff: 'NO SPECS: OFF',
      diopterLabel: 'Sight Index (Diopter)',
      diopterDecreaseAria: 'Decrease diopter by 0.25',
      diopterIncreaseAria: 'Increase diopter by 0.25',
      presets: {
        mild: 'Mild -1.50 D',
        moderate: 'Mod -3.50 D',
        high: 'High -6.00 D',
        reading: 'Read +2.50 D',
      },
      polarityLabel: 'Contrast Polarity',
      themeStandard: 'Gold / Black',
      themeYellowBlack: 'Yellow / Black',
      themeWhiteBlack: 'White / Black',
      previewTitle: 'LIVE CALIBRATION PREVIEW',
      previewSample: 'Sample text • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • Cam Zoom {zoom}× • Sharp {sharpen}',
      zoomBadgeTemplate: 'Zoom {zoom}×',
      wideBadge: '1× Wide',
      modeOnAnnouncement: 'No spectacles mode enabled',
      modeOffAnnouncement: 'No spectacles mode turned off',
      touchConfirm: {
        readThis: 'Reading text and currency',
        describe: 'Describing surroundings',
        radarOn: 'Obstacle radar on',
        radarOff: 'Obstacle radar off',
        voice: 'Voice assistant listening',
      },
    },
    sosAutomation: {
      autoCall: 'Direct Auto-Call',
      autoSms: 'Background Auto-SMS',
      autoWhatsapp: 'Auto-WhatsApp',
      testPermissions: 'TEST SOS PERMISSIONS',
      permCall: 'CALL_PHONE',
      permSms: 'SEND_SMS',
      permLocation: 'LOCATION',
      granted: 'OK',
      needed: 'CHECK',
      dispatchedAnnouncement:
        'Emergency SOS triggered with background SMS, WhatsApp, and direct call.',
      smsSentStatus: 'Background SMS sent',
      callPlacedStatus: 'direct call placed',
      dialerFallbackStatus: 'phone permission requested and dialer opened',
      whatsappLaunchedStatus: 'WhatsApp emergency message opened',
      whatsappFailedStatus: 'Could not open WhatsApp emergency message',
      statusBackgroundSms: 'Background SMS',
      statusDirectCall: 'Direct Call',
      statusWhatsappAuto: 'WhatsApp Auto-Send',
      enableWhatsappAutoSend: 'ENABLE WHATSAPP AUTO-SEND',
      activeBadge: 'ACTIVE',
      offBadge: 'OFF',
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
      galleryReadTitle: 'फ़ोटो पाठ और मुद्रा',
      galleryDescribeTitle: 'फ़ोटो विवरण',
      galleryLoading: 'चुनी हुई फ़ोटो की जाँच हो रही है…',
      findTitle: 'वस्तु खोज रडार',
    },
    announcements: {
      openingEmergencySms:
        'आपके लाइव GPS स्थान के साथ आपातकालीन संदेश खोला जा रहा है',
      locationUnavailable:
        'GPS स्थान नहीं मिल सका। कृपया लोकेशन सेवा चालू करें।',
      blurryOrDarkFrame:
        'तस्वीर बहुत धुंधली या अंधेरी है। हाथ स्थिर रखकर फिर से कोशिश करें',
      galleryError: 'चुनी गई फ़ोटो पढ़ी नहीं जा सकी। कृपया दूसरी फ़ोटो चुनें।',
      speechRateUpdated: 'बोलने की गति {rate} गुना सेट की गई',
    },
    findObject: {
      searchingStatus: 'खोज: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} {clock} दिशा में मिला, {distance}',
      notVisibleYet: '{target} अभी दिखाई नहीं दे रहा। कैमरा धीरे घुमाएँ।',
      stoppedSpeech: '{target} की खोज बंद की गई',
      stopFind: 'खोज रोकें',
      sectionTitle: 'वस्तु खोज रडार',
      sectionSub: 'घड़ी-दिशा और वाइब्रेशन लॉक-ऑन',
      placeholder: 'जैसे फ़ोन, बोतल, बैग, कुर्सी',
      startBtn: 'खोजें',
      presets: {
        phone: 'फ़ोन',
        bag: 'बैग',
        bottle: 'बोतल',
        chair: 'कुर्सी',
      },
      clock: {
        ten: '10 बजे की दिशा',
        eleven: '11 बजे की दिशा',
        twelve: '12 बजे की दिशा, बिल्कुल सामने',
        one: '1 बजे की दिशा',
        two: '2 बजे की दिशा',
      },
      distance: {
        armsReach: 'हाथ की पहुँच में',
        fewSteps: 'कुछ कदम दूर',
        acrossRoom: 'कमरे के पार',
      },
    },
    settings: {
      autoTorch: 'फ़्लैशलाइट / ऑटो-टॉर्च',
      autoTorchSub: 'अंधेरे में अपने आप रोशनी चालू करें',
      collisionVoice: 'टकराव वॉइस अलर्ट',
      collisionVoiceSub: 'टक्कर से ठीक पहले ही रास्ता निर्देश बोलता है',
      emergencyPhone: 'आपातकालीन संपर्क फ़ोन नंबर',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'वॉइस SOS आपातकालीन SMS के लिए उपयोग होता है',
      speechRateTitle: 'बोलने की गति',
      speechRateSub: 'AI आवाज़ की गति नियंत्रित करता है',
      speechRateSlow: 'धीमी',
      speechRateNormal: 'सामान्य',
      speechRateFast: 'तेज़',
      speechRateRapid: 'अति तेज़',
      inspectGallery: 'गैलरी से फ़ोटो जाँचें',
      inspectGallerySub: 'WhatsApp या गैलरी फ़ोटो से लिखा हुआ पढ़े',
      recentScansTitle: 'हाल के स्कैन',
      recentScansEmpty: 'अभी कोई हालिया स्कैन सहेजा नहीं गया है।',
      replay: 'फिर सुनें',
      copy: 'कॉपी',
      copied: 'कॉपी हुआ',
      clearHistory: 'साफ़ करें',
    },
    contactsUpgrade: {
      relationshipLabel: 'रिश्ता (वैकल्पिक)',
      relationshipPlaceholder: 'जैसे माँ, दोस्त, डॉक्टर',
      chooseGalleryPhoto: 'गैलरी से फ़ोटो चुनें',
      exportBackup: 'बैकअप एक्सपोर्ट करें',
      importBackup: 'बैकअप इम्पोर्ट करें',
      exportedSuccessTemplate: '{count} संपर्क का बैकअप JSON एक्सपोर्ट हुआ।',
      importedSuccessTemplate: 'बैकअप इम्पोर्ट हुआ (कुल {count} संपर्क)।',
      importFailed: 'अमान्य संपर्क बैकअप फ़ाइल।',
      verifyingOnline: 'सहेजे गए चेहरे जाँचे जा रहे हैं…',
      consentDbBadge: 'सहमति प्राप्त • IndexedDB',
      defaultRelationship: 'सहेजा गया संपर्क',
    },
    sightProfile: {
      sectionTitle: 'बिना चश्मे का मोड / दृष्टि सूचकांक',
      sectionSub: 'आपके नंबर (डायोप्टर) के अनुसार आकार, शार्पनेस और ज़ूम सेट करता है',
      modeToggle: 'बिना चश्मे का मोड',
      headerNoSpecsOn: 'चश्मा: ऑन',
      headerNoSpecsOff: 'चश्मा: ऑफ',
      diopterLabel: 'दृष्टि सूचकांक (डायोप्टर)',
      diopterDecreaseAria: 'डायोप्टर 0.25 घटाएँ',
      diopterIncreaseAria: 'डायोप्टर 0.25 बढ़ाएँ',
      presets: {
        mild: 'हल्का -1.50 D',
        moderate: 'मध्यम -3.50 D',
        high: 'उच्च -6.00 D',
        reading: 'पढ़ाई +2.50 D',
      },
      polarityLabel: 'कॉन्ट्रास्ट थीम',
      themeStandard: 'गोल्ड / ब्लैक',
      themeYellowBlack: 'पीला / काला',
      themeWhiteBlack: 'सफ़ेद / काला',
      previewTitle: 'लाइव कैलिब्रेशन पूर्वावलोकन',
      previewSample: 'नमूना पाठ • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • ज़ूम {zoom}× • शार्प {sharpen}',
      zoomBadgeTemplate: 'ज़ूम {zoom}×',
      wideBadge: '1× वाइड',
      modeOnAnnouncement: 'बिना चश्मे का मोड चालू किया गया',
      modeOffAnnouncement: 'बिना चश्मे का मोड बंद किया गया',
      touchConfirm: {
        readThis: 'लिखावट और नोट पढ़ रहे हैं',
        describe: 'आस-पास का दृश्य बता रहे हैं',
        radarOn: 'बाधा रडार चालू',
        radarOff: 'बाधा रडार बंद',
        voice: 'वॉइस असिस्टेंट सुन रहा है',
      },
    },
    sosAutomation: {
      autoCall: 'सीधी ऑटो-कॉल',
      autoSms: 'बैकग्राउंड ऑटो-SMS',
      autoWhatsapp: 'ऑटो-WhatsApp',
      testPermissions: 'SOS अनुमति जाँचें',
      permCall: 'कॉल',
      permSms: 'SMS',
      permLocation: 'लोकेशन',
      granted: 'ठीक',
      needed: 'जाँचें',
      dispatchedAnnouncement:
        'बैकग्राउंड SMS, WhatsApp और सीधी कॉल के साथ आपातकालीन SOS शुरू किया गया।',
      smsSentStatus: 'बैकग्राउंड SMS भेजा गया',
      callPlacedStatus: 'सीधी कॉल लगाई गई',
      dialerFallbackStatus: 'कॉल अनुमति माँगी गई और डायलर खोला गया',
      whatsappLaunchedStatus: 'WhatsApp आपातकालीन संदेश खोला गया',
      whatsappFailedStatus: 'WhatsApp आपातकालीन संदेश नहीं खुल सका',
      statusBackgroundSms: 'बैकग्राउंड SMS',
      statusDirectCall: 'सीधी कॉल',
      statusWhatsappAuto: 'WhatsApp ऑटो-सेंड',
      enableWhatsappAutoSend: 'WHATSAPP ऑटो-सेंड चालू करें',
      activeBadge: 'चालू',
      offBadge: 'बंद',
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
      galleryReadTitle: 'புகைப்பட உரை & பணம்',
      galleryDescribeTitle: 'புகைப்பட விளக்கம்',
      galleryLoading: 'தேர்ந்தெடுத்த படத்தை ஆய்வு செய்கிறது…',
      findTitle: 'பொருள் தேடல் ரேடார்',
    },
    announcements: {
      openingEmergencySms:
        'உங்கள் நேரடி GPS இடத்துடன் அவசர செய்தி திறக்கப்படுகிறது',
      locationUnavailable:
        'GPS இடம் பெற முடியவில்லை. லொகேஷன் சேவையை இயக்கவும்.',
      blurryOrDarkFrame:
        'படம் மிகவும் மங்கலாகவோ இருட்டாகவோ உள்ளது. அசையாமல் பிடித்து மீண்டும் முயற்சிக்கவும்',
      galleryError: 'தேர்ந்தெடுத்த படத்தைப் படிக்க முடியவில்லை. வேறு படத்தைத் தேர்வு செய்யவும்.',
      speechRateUpdated: 'பேச்சு வேகம் {rate} மடங்காக அமைக்கப்பட்டது',
    },
    findObject: {
      searchingStatus: 'தேடல்: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} {clock} திசையில் உள்ளது, {distance}',
      notVisibleYet: '{target} இன்னும் தெரியவில்லை. கேமராவை மெதுவாக திருப்பவும்.',
      stoppedSpeech: '{target} தேடல் நிறுத்தப்பட்டது',
      stopFind: 'தேடல் நிறுத்து',
      sectionTitle: 'பொருள் தேடல் ரேடார்',
      sectionSub: 'கடிகார திசை & அதிர்வு வழிகாட்டி',
      placeholder: 'எ.கா. போன், பாட்டில், பை, நாற்காலி',
      startBtn: 'தேடு',
      presets: {
        phone: 'போன்',
        bag: 'பை',
        bottle: 'பாட்டில்',
        chair: 'நாற்காலி',
      },
      clock: {
        ten: '10 மணி திசை',
        eleven: '11 மணி திசை',
        twelve: '12 மணி திசை, நேர் முன்னால்',
        one: '1 மணி திசை',
        two: '2 மணி திசை',
      },
      distance: {
        armsReach: 'கை எட்டும் தூரத்தில்',
        fewSteps: 'சில அடிகள் தூரத்தில்',
        acrossRoom: 'அறையின் மறுபுறத்தில்',
      },
    },
    settings: {
      autoTorch: 'ஃப்ளாஷ்லைட் / ஆட்டோ-டார்ச்',
      autoTorchSub: 'இருட்டில் தானாக ஒளியை இயக்கும்',
      collisionVoice: 'மோதல் குரல் எச்சரிக்கை',
      collisionVoiceSub: 'மோதல் அபாயம் நெருங்கும்போது மட்டுமே வழிகாட்டும்',
      emergencyPhone: 'அவசர தொடர்பு எண்',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'குரல் SOS அவசர SMSக்கு பயன்படும்',
      speechRateTitle: 'குரல் பேச்சு வேகம்',
      speechRateSub: 'AI குரல் வேகத்தை மாற்றும்',
      speechRateSlow: 'மெதுவு',
      speechRateNormal: 'சாதாரணம்',
      speechRateFast: 'வேகம்',
      speechRateRapid: 'அதிவேகம்',
      inspectGallery: 'கேலரி படத்தை ஆய்வு செய்',
      inspectGallerySub: 'WhatsApp அல்லது கேலரி படங்களின் எழுத்தைப் படிக்க',
      recentScansTitle: 'சமீபத்திய ஸ்கேன்கள்',
      recentScansEmpty: 'சமீபத்திய ஸ்கேன்கள் இன்னும் இல்லை.',
      replay: 'மீண்டும் கேள்',
      copy: 'நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது',
      clearHistory: 'அழி',
    },
    contactsUpgrade: {
      relationshipLabel: 'உறவு (விருப்பமானது)',
      relationshipPlaceholder: 'எ.கா. அம்மா, நண்பர், மருத்துவர்',
      chooseGalleryPhoto: 'கேலரியில் இருந்து படம் தேர்வு செய்',
      exportBackup: 'பேக்கப் ஏற்றுமதி',
      importBackup: 'பேக்கப் இறக்குமதி',
      exportedSuccessTemplate: '{count} தொடர்பு பேக்கப் JSON ஏற்றுமதியானது.',
      importedSuccessTemplate: 'பேக்கப் இறக்குமதியானது (மொத்தம் {count}).',
      importFailed: 'தவறான தொடர்பு பேக்கப் கோப்பு.',
      verifyingOnline: 'சேமித்த முகங்களைச் சரிபார்க்கிறது…',
      consentDbBadge: 'சம்மதம் பெற்றது • IndexedDB',
      defaultRelationship: 'சேமித்த நபர்',
    },
    sightProfile: {
      sectionTitle: 'கண்ணாடி இல்லாத பயன்முறை / பார்வை எண்',
      sectionSub: 'உங்கள் பார்வை அளவிற்கு ஏற்ப எழுத்து, தெளிவு & ஜூம் மாற்றும்',
      modeToggle: 'கண்ணாடி இல்லாத பயன்முறை',
      headerNoSpecsOn: 'கண்: ஆன்',
      headerNoSpecsOff: 'கண்: ஆஃப்',
      diopterLabel: 'பார்வை அளவு (Diopter)',
      diopterDecreaseAria: 'Diopter 0.25 குறைக்கவும்',
      diopterIncreaseAria: 'Diopter 0.25 அதிகரிக்கவும்',
      presets: {
        mild: 'குறைவு -1.50 D',
        moderate: 'நடுத்தரம் -3.50 D',
        high: 'அதிகம் -6.00 D',
        reading: 'படிப்பு +2.50 D',
      },
      polarityLabel: 'மாறுபாடு வண்ணம்',
      themeStandard: 'தங்கம் / கருப்பு',
      themeYellowBlack: 'மஞ்சள் / கருப்பு',
      themeWhiteBlack: 'வெள்ளை / கருப்பு',
      previewTitle: 'நேரடி அளவீட்டு முன்னோட்டம்',
      previewSample: 'மாதிரி உரை • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • ஜூம் {zoom}× • தெளிவு {sharpen}',
      zoomBadgeTemplate: 'ஜூம் {zoom}×',
      wideBadge: '1× அகலம்',
      modeOnAnnouncement: 'கண்ணாடி இல்லாத பயன்முறை இயக்கப்பட்டது',
      modeOffAnnouncement: 'கண்ணாடி இல்லாத பயன்முறை நிறுத்தப்பட்டது',
      touchConfirm: {
        readThis: 'எழுத்து மற்றும் பணத்தைப் படிக்கிறது',
        describe: 'சுற்றுப்புறத்தை விவரிக்கிறது',
        radarOn: 'தடை ரேடார் இயக்கம்',
        radarOff: 'தடை ரேடார் நிறுத்தம்',
        voice: 'குரல் உதவியாளர் கேட்கிறது',
      },
    },
    sosAutomation: {
      autoCall: 'நேரடி ஆட்டோ-கால்',
      autoSms: 'பின்னணி ஆட்டோ-SMS',
      autoWhatsapp: 'ஆட்டோ-WhatsApp',
      testPermissions: 'SOS அனுமதிகள் சோதனை',
      permCall: 'அழைப்பு',
      permSms: 'SMS',
      permLocation: 'இடம்',
      granted: 'சரி',
      needed: 'பார்க்க',
      dispatchedAnnouncement:
        'பின்னணி SMS, WhatsApp மற்றும் நேரடி அழைப்புடன் அவசர SOS அனுப்பப்பட்டது.',
      smsSentStatus: 'பின்னணி SMS அனுப்பப்பட்டது',
      callPlacedStatus: 'நேரடி அழைப்பு இணைக்கப்பட்டது',
      dialerFallbackStatus: 'அழைப்பு அனுமதி கேட்கப்பட்டு டயலர் திறக்கப்பட்டது',
      whatsappLaunchedStatus: 'WhatsApp அவசர செய்தி திறக்கப்பட்டது',
      whatsappFailedStatus: 'WhatsApp அவசர செய்தியைத் திறக்க முடியவில்லை',
      statusBackgroundSms: 'பின்னணி SMS',
      statusDirectCall: 'நேரடி அழைப்பு',
      statusWhatsappAuto: 'WhatsApp ஆட்டோ-அனுப்பு',
      enableWhatsappAutoSend: 'WHATSAPP ஆட்டோ-அனுப்பு இயக்கு',
      activeBadge: 'செயலில்',
      offBadge: 'ஆஃப்',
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
      galleryReadTitle: 'ఫోటో టెక్స్ట్ & కరెన్సీ',
      galleryDescribeTitle: 'ఫోటో వివరణ',
      galleryLoading: 'ఎంచుకున్న గ్యాలరీ ఫోటోను పరిశీలిస్తోంది…',
      findTitle: 'వస్తువు శోధన రాడార్',
    },
    announcements: {
      openingEmergencySms:
        'మీ లైవ్ GPS స్థానంతో అత్యవసర సందేశం తెరవబడుతోంది',
      locationUnavailable:
        'GPS స్థానం పొందలేకపోయాము. దయచేసి లొకేషన్ ఆన్ చేయండి.',
      blurryOrDarkFrame:
        'చిత్రం మసకగా లేదా చీకటిగా ఉంది. కెమెరాను స్థిరంగా పట్టుకుని మళ్ళీ ప్రయత్నించండి',
      galleryError: 'ఎంచుకున్న ఫోటోను చదవలేకపోయాము. దయచేసి మరొక ఫోటో ఎంచుకోండి.',
      speechRateUpdated: 'మాట వేగం {rate} రెట్లుగా సెట్ చేయబడింది',
    },
    findObject: {
      searchingStatus: 'వెతుకుతోంది: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} {clock} దిశలో ఉంది, {distance}',
      notVisibleYet: '{target} ఇంకా కనిపించడం లేదు. కెమెరాను మెల్లగా తిప్పండి.',
      stoppedSpeech: '{target} శోధన ఆపివేయబడింది',
      stopFind: 'శోధన ఆపు',
      sectionTitle: 'వస్తువు శోధన రాడార్',
      sectionSub: 'గడియార దిశ & వైబ్రేషన్ లాక్-ఆన్',
      placeholder: 'ఉదా. ఫోన్, సీసా, బ్యాగ్, కుర్చీ',
      startBtn: 'వెతుకు',
      presets: {
        phone: 'ఫోన్',
        bag: 'బ్యాగ్',
        bottle: 'సీసా',
        chair: 'కుర్చీ',
      },
      clock: {
        ten: '10 గంటల దిశలో',
        eleven: '11 గంటల దిశలో',
        twelve: '12 గంటల దిశలో, సరిగ్గా ముందు',
        one: '1 గంట దిశలో',
        two: '2 గంటల దిశలో',
      },
      distance: {
        armsReach: 'చేతికి అందే దూరంలో',
        fewSteps: 'కొన్ని అడుగుల దూరంలో',
        acrossRoom: 'గది అవతలి వైపు',
      },
    },
    settings: {
      autoTorch: 'ఫ్లాష్‌లైట్ / ఆటో-టార్చ్',
      autoTorchSub: 'చీకటిలో స్వయంగా లైట్ ఆన్ చేస్తుంది',
      collisionVoice: 'ఢీకొనడం వాయిస్ హెచ్చరికలు',
      collisionVoiceSub: 'ప్రమాదం చాలా దగ్గరగా ఉన్నప్పుడే దారి చెబుతుంది',
      emergencyPhone: 'అత్యవసర సంప్రదింపు ఫోన్ నంబర్',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'వాయిస్ SOS అత్యవసర SMS కోసం ఉపయోగించబడుతుంది',
      speechRateTitle: 'వాయిస్ వేగం',
      speechRateSub: 'AI మాట్లాడే వేగాన్ని నియంత్రిస్తుంది',
      speechRateSlow: 'నెమ్మది',
      speechRateNormal: 'సాధారణం',
      speechRateFast: 'వేగం',
      speechRateRapid: 'అతి వేగం',
      inspectGallery: 'గ్యాలరీ నుండి ఫోటో పరిశీలించు',
      inspectGallerySub: 'WhatsApp లేదా సేవ్ చేసిన ఫోటోలలోని టెక్స్ట్ చదువుతుంది',
      recentScansTitle: 'ఇటీవలి స్కాన్‌లు',
      recentScansEmpty: 'ఇటీవలి స్కాన్‌లు ఇంకా లేవు.',
      replay: 'మళ్ళీ విను',
      copy: 'కాపీ',
      copied: 'కాపీ అయింది',
      clearHistory: 'క్లియర్',
    },
    contactsUpgrade: {
      relationshipLabel: 'సంబంధం (ఐచ్ఛికం)',
      relationshipPlaceholder: 'ఉదా. అమ్మ, స్నేహితుడు, డాక్టర్',
      chooseGalleryPhoto: 'గ్యాలరీ నుండి ఫోటో ఎంచుకోండి',
      exportBackup: 'బ్యాకప్ ఎగుమతి',
      importBackup: 'బ్యాకప్ దిగుమతి',
      exportedSuccessTemplate: '{count} పరిచయాల బ్యాకప్ JSON ఎగుమతి అయింది.',
      importedSuccessTemplate: 'బ్యాకప్ దిగుమతి అయింది (మొత్తం {count}).',
      importFailed: 'చెల్లని పరిచయాల బ్యాకప్ ఫైల్.',
      verifyingOnline: 'సేవ్ చేసిన ముఖాలను తనిఖీ చేస్తోంది…',
      consentDbBadge: 'అనుమతి ఉంది • IndexedDB',
      defaultRelationship: 'సేవ్ చేసిన పరిచయం',
    },
    sightProfile: {
      sectionTitle: 'కళ్ళజోడు లేని మోడ్ / సైట్ ఇండెక్స్',
      sectionSub: 'మీ డయోప్టర్ ప్రకారం ఫాంట్, స్పష్టత & జూమ్ మారుస్తుంది',
      modeToggle: 'కళ్ళజోడు లేని మోడ్',
      headerNoSpecsOn: 'కళ్ళ: ఆన్',
      headerNoSpecsOff: 'కళ్ళ: ఆఫ్',
      diopterLabel: 'సైట్ ఇండెక్స్ (డయోప్టర్)',
      diopterDecreaseAria: 'డయోప్టర్ 0.25 తగ్గించండి',
      diopterIncreaseAria: 'డయోప్టర్ 0.25 పెంచండి',
      presets: {
        mild: 'స్వల్పం -1.50 D',
        moderate: 'మధ్యస్థం -3.50 D',
        high: 'అధికం -6.00 D',
        reading: 'చదువు +2.50 D',
      },
      polarityLabel: 'కాంట్రాస్ట్ థీమ్',
      themeStandard: 'గోల్డ్ / బ్లాక్',
      themeYellowBlack: 'పసుపు / నలుపు',
      themeWhiteBlack: 'తెలుపు / నలుపు',
      previewTitle: 'లైవ్ కాలిబ్రేషన్ ప్రివ్యూ',
      previewSample: 'నమూనా టెక్స్ట్ • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • జూమ్ {zoom}× • షార్ప్ {sharpen}',
      zoomBadgeTemplate: 'జూమ్ {zoom}×',
      wideBadge: '1× వైడ్',
      modeOnAnnouncement: 'కళ్ళజోడు లేని మోడ్ ఆన్ చేయబడింది',
      modeOffAnnouncement: 'కళ్ళజోడు లేని మోడ్ ఆఫ్ చేయబడింది',
      touchConfirm: {
        readThis: 'టెక్స్ట్ మరియు కరెన్సీ చదువుతోంది',
        describe: 'పరిసరాలు వివరిస్తోంది',
        radarOn: 'అడ్డంకి రాడార్ ఆన్',
        radarOff: 'అడ్డంకి రాడార్ ఆఫ్',
        voice: 'వాయిస్ అసిస్టెంట్ వింటోంది',
      },
    },
    sosAutomation: {
      autoCall: 'నేరుగా ఆటో-కాల్',
      autoSms: 'బ్యాక్‌గ్రౌండ్ ఆటో-SMS',
      autoWhatsapp: 'ఆటో-WhatsApp',
      testPermissions: 'SOS అనుమతులు పరీక్షించు',
      permCall: 'కాల్',
      permSms: 'SMS',
      permLocation: 'స్థానం',
      granted: 'సరే',
      needed: 'తనిఖీ',
      dispatchedAnnouncement:
        'బ్యాక్‌గ్రౌండ్ SMS, WhatsApp మరియు నేరుగా కాల్‌తో అత్యవసర SOS ప్రారంభించబడింది.',
      smsSentStatus: 'బ్యాక్‌గ్రౌండ్ SMS పంపబడింది',
      callPlacedStatus: 'నేరుగా కాల్ చేయబడింది',
      dialerFallbackStatus: 'కాల్ అనుమతి అడిగి డయలర్ తెరవబడింది',
      whatsappLaunchedStatus: 'WhatsApp అత్యవసర సందేశం తెరవబడింది',
      whatsappFailedStatus: 'WhatsApp అత్యవసర సందేశం తెరవలేకపోయాము',
      statusBackgroundSms: 'బ్యాక్‌గ్రౌండ్ SMS',
      statusDirectCall: 'నేరుగా కాల్',
      statusWhatsappAuto: 'WhatsApp ఆటో-పంపు',
      enableWhatsappAutoSend: 'WHATSAPP ఆటో-పంపు ఆన్ చేయండి',
      activeBadge: 'ఆన్',
      offBadge: 'ఆఫ్',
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
      galleryReadTitle: 'ಫೋಟೋ ಪಠ್ಯ ಮತ್ತು ಹಣ',
      galleryDescribeTitle: 'ಫೋಟೋ ವಿವರಣೆ',
      galleryLoading: 'ಆಯ್ದ ಗ್ಯಾಲರಿ ಚಿತ್ರವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
      findTitle: 'ವಸ್ತು ಹುಡುಕಾಟ ರೇಡಾರ್',
    },
    announcements: {
      openingEmergencySms:
        'ನಿಮ್ಮ ಲೈವ್ GPS ಸ್ಥಳದೊಂದಿಗೆ ತುರ್ತು ಸಂದೇಶವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ',
      locationUnavailable:
        'GPS ಸ್ಥಳ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಲೊಕೇಶನ್ ಆನ್ ಮಾಡಿ.',
      blurryOrDarkFrame:
        'ಚಿತ್ರವು ತುಂಬಾ ಮಸುಕಾಗಿದೆ ಅಥವಾ ಕತ್ತಲಾಗಿದೆ. ಸ್ಥಿರವಾಗಿ ಹಿಡಿದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
      galleryError: 'ಆಯ್ದ ಚಿತ್ರವನ್ನು ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ.',
      speechRateUpdated: 'ಧ್ವನಿ ವೇಗವನ್ನು {rate} ಪಟ್ಟು ಹೊಂದಿಸಲಾಗಿದೆ',
    },
    findObject: {
      searchingStatus: 'ಹುಡುಕಾಟ: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} {clock} ದಿಕ್ಕಿನಲ್ಲಿದೆ, {distance}',
      notVisibleYet: '{target} ಇನ್ನೂ ಕಾಣಿಸುತ್ತಿಲ್ಲ. ಕ್ಯಾಮೆರಾವನ್ನು ನಿಧಾನವಾಗಿ ತಿರುಗಿಸಿ.',
      stoppedSpeech: '{target} ಹುಡುಕಾಟ ನಿಲ್ಲಿಸಲಾಗಿದೆ',
      stopFind: 'ಹುಡುಕಾಟ ನಿಲ್ಲಿಸು',
      sectionTitle: 'ವಸ್ತು ಹುಡುಕಾಟ ರೇಡಾರ್',
      sectionSub: 'ಗಡಿಯಾರ ದಿಕ್ಕು ಮತ್ತು ವೈಬ್ರೇಶನ್ ಲಾಕ್-ಆನ್',
      placeholder: 'ಉದಾ. ಫೋನ್, ಬಾಟಲಿ, ಬ್ಯಾಗ್, ಕುರ್ಚಿ',
      startBtn: 'ಹುಡುಕು',
      presets: {
        phone: 'ಫೋನ್',
        bag: 'ಬ್ಯಾಗ್',
        bottle: 'ಬಾಟಲಿ',
        chair: 'ಕುರ್ಚಿ',
      },
      clock: {
        ten: '10 ಗಂಟೆ ದಿಕ್ಕು',
        eleven: '11 ಗಂಟೆ ದಿಕ್ಕು',
        twelve: '12 ಗಂಟೆ ದಿಕ್ಕು, ನೇರವಾಗಿ ಮುಂದೆ',
        one: '1 ಗಂಟೆ ದಿಕ್ಕು',
        two: '2 ಗಂಟೆ ದಿಕ್ಕು',
      },
      distance: {
        armsReach: 'ಕೈಗೆಟಕುವ ದೂರದಲ್ಲಿ',
        fewSteps: 'ಕೆಲವು ಹೆಜ್ಜೆ ದೂರದಲ್ಲಿ',
        acrossRoom: 'ಕೋಣೆಯ ಆಚೆ ಬದಿಯಲ್ಲಿ',
      },
    },
    settings: {
      autoTorch: 'ಫ್ಲ್ಯಾಶ್‌ಲೈಟ್ / ಆಟೋ-ಟಾರ್ಚ್',
      autoTorchSub: 'ಕತ್ತಲೆಯಲ್ಲಿ ತಾನಾಗಿಯೇ ಬೆಳಕು ಆನ್ ಮಾಡುತ್ತದೆ',
      collisionVoice: 'ಡಿಕ್ಕಿ ಧ್ವನಿ ಎಚ್ಚರಿಕೆಗಳು',
      collisionVoiceSub: 'ಅಪಾಯ ತೀರಾ ಹತ್ತಿರವಾದಾಗ ಮಾತ್ರ ದಾರಿ ಸೂಚಿಸುತ್ತದೆ',
      emergencyPhone: 'ತುರ್ತು ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆ',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'ಧ್ವನಿ SOS ತುರ್ತು SMS ಗಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ',
      speechRateTitle: 'ಧ್ವನಿ ವೇಗ',
      speechRateSub: 'AI ಧ್ವನಿ ವೇಗವನ್ನು ನಿಯಂತ್ರಿಸುತ್ತದೆ',
      speechRateSlow: 'ನಿಧಾನ',
      speechRateNormal: 'ಸಾಮಾನ್ಯ',
      speechRateFast: 'ವೇಗ',
      speechRateRapid: 'ಅತಿ ವೇಗ',
      inspectGallery: 'ಗ್ಯಾಲರಿ ಫೋಟೋ ಪರಿಶೀಲಿಸಿ',
      inspectGallerySub: 'WhatsApp ಅಥವಾ ಸೇವ್ ಮಾಡಿದ ಫೋಟೋಗಳನ್ನು ಓದಲು',
      recentScansTitle: 'ಇತ್ತೀಚಿನ ಸ್ಕ್ಯಾನ್‌ಗಳು',
      recentScansEmpty: 'ಇತ್ತೀಚಿನ ಸ್ಕ್ಯಾನ್‌ಗಳು ಇನ್ನೂ ಇಲ್ಲ.',
      replay: 'ಮತ್ತೆ ಕೇಳಿ',
      copy: 'ಕಾಪಿ',
      copied: 'ಕಾಪಿಯಾಗಿದೆ',
      clearHistory: 'ತೆರವು',
    },
    contactsUpgrade: {
      relationshipLabel: 'ಸಂಬಂಧ (ಐಚ್ಛಿಕ)',
      relationshipPlaceholder: 'ಉದಾ. ಅಮ್ಮ, ಸ್ನೇಹಿತ, ವೈದ್ಯರು',
      chooseGalleryPhoto: 'ಗ್ಯಾಲರಿಯಿಂದ ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ',
      exportBackup: 'ಬ್ಯಾಕಪ್ ರಫ್ತು',
      importBackup: 'ಬ್ಯಾಕಪ್ ಆಮದು',
      exportedSuccessTemplate: '{count} ಸಂಪರ್ಕಗಳ ಬ್ಯಾಕಪ್ JSON ರಫ್ತಾಗಿದೆ.',
      importedSuccessTemplate: 'ಬ್ಯಾಕಪ್ ಆಮದಾಗಿದೆ (ಒಟ್ಟು {count} ಸಂಪರ್ಕಗಳು).',
      importFailed: 'ಅಮಾನ್ಯ ಸಂಪರ್ಕ ಬ್ಯಾಕಪ್ ಫೈಲ್.',
      verifyingOnline: 'ಉಳಿಸಿದ ಮುಖಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ…',
      consentDbBadge: 'ಸಮ್ಮತಿ ನೀಡಲಾಗಿದೆ • IndexedDB',
      defaultRelationship: 'ಉಳಿಸಿದ ಸಂಪರ್ಕ',
    },
    sightProfile: {
      sectionTitle: 'ಕನ್ನಡಕ ರಹಿತ ಮೋಡ್ / ದೃಷ್ಟಿ ಸೂಚ್ಯಂಕ',
      sectionSub: 'ನಿಮ್ಮ ಡಯೋಪ್ಟರ್‌ಗೆ ಅನುಗುಣವಾಗಿ ಗಾತ್ರ, ತೀಕ್ಷ್ಣತೆ ಮತ್ತು ಜೂಮ್ ಬದಲಾಯಿಸುತ್ತದೆ',
      modeToggle: 'ಕನ್ನಡಕ ರಹಿತ ಮೋಡ್',
      headerNoSpecsOn: 'ಕನ್ನಡಕ: ಆನ್',
      headerNoSpecsOff: 'ಕನ್ನಡಕ: ಆಫ್',
      diopterLabel: 'ದೃಷ್ಟಿ ಸೂಚ್ಯಂಕ (ಡಯೋಪ್ಟರ್)',
      diopterDecreaseAria: 'ಡಯೋಪ್ಟರ್ 0.25 ಕಡಿಮೆ ಮಾಡಿ',
      diopterIncreaseAria: 'ಡಯೋಪ್ಟರ್ 0.25 ಹೆಚ್ಚಿಸಿ',
      presets: {
        mild: 'ಸೌಮ್ಯ -1.50 D',
        moderate: 'ಮಧ್ಯಮ -3.50 D',
        high: 'ಹೆಚ್ಚು -6.00 D',
        reading: 'ಓದು +2.50 D',
      },
      polarityLabel: 'ಕಾಂಟ್ರಾಸ್ಟ್ ಥೀಮ್',
      themeStandard: 'ಚಿನ್ನ / ಕಪ್ಪು',
      themeYellowBlack: 'ಹಳದಿ / ಕಪ್ಪು',
      themeWhiteBlack: 'ಬಿಳಿ / ಕಪ್ಪು',
      previewTitle: 'ಲೈವ್ ಕ್ಯಾಲಿಬ್ರೇಶನ್ ಪೂರ್ವವೀಕ್ಷಣೆ',
      previewSample: 'ಮಾದರಿ ಪಠ್ಯ • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • ಜೂಮ್ {zoom}× • ತೀಕ್ಷ್ಣ {sharpen}',
      zoomBadgeTemplate: 'ಜೂಮ್ {zoom}×',
      wideBadge: '1× ವೈಡ್',
      modeOnAnnouncement: 'ಕನ್ನಡಕ ರಹಿತ ಮೋಡ್ ಆನ್ ಮಾಡಲಾಗಿದೆ',
      modeOffAnnouncement: 'ಕನ್ನಡಕ ರಹಿತ ಮೋಡ್ ಆಫ್ ಮಾಡಲಾಗಿದೆ',
      touchConfirm: {
        readThis: 'ಪಠ್ಯ ಮತ್ತು ಹಣವನ್ನು ಓದುತ್ತಿದೆ',
        describe: 'ಸುತ್ತಮುತ್ತಲನ್ನು ವಿವರಿಸುತ್ತಿದೆ',
        radarOn: 'ಅಡೆತಡೆ ರೇಡಾರ್ ಆನ್',
        radarOff: 'ಅಡೆತಡೆ ರೇಡಾರ್ ಆಫ್',
        voice: 'ಧ್ವನಿ ಸಹಾಯಕ ಕೇಳುತ್ತಿದೆ',
      },
    },
    sosAutomation: {
      autoCall: 'ನೇರ ಆಟೋ-ಕರೆ',
      autoSms: 'ಹಿನ್ನೆಲೆ ಆಟೋ-SMS',
      autoWhatsapp: 'ಆಟೋ-WhatsApp',
      testPermissions: 'SOS ಅನುಮತಿ ಪರಿಶೀಲಿಸಿ',
      permCall: 'ಕರೆ',
      permSms: 'SMS',
      permLocation: 'ಸ್ಥಳ',
      granted: 'ಸರಿ',
      needed: 'ಪರಿಶೀಲಿಸಿ',
      dispatchedAnnouncement:
        'ಹಿನ್ನೆಲೆ SMS, WhatsApp ಮತ್ತು ನೇರ ಕರೆಯೊಂದಿಗೆ ತುರ್ತು SOS ಕಳುಹಿಸಲಾಗಿದೆ.',
      smsSentStatus: 'ಹಿನ್ನೆಲೆ SMS ಕಳುಹಿಸಲಾಗಿದೆ',
      callPlacedStatus: 'ನೇರ ಕರೆ ಮಾಡಲಾಗಿದೆ',
      dialerFallbackStatus: 'ಕರೆ ಅನುಮತಿ ಕೇಳಿ ಡಯಲರ್ ತೆರೆಯಲಾಗಿದೆ',
      whatsappLaunchedStatus: 'WhatsApp ತುರ್ತು ಸಂದೇಶ ತೆರೆಯಲಾಗಿದೆ',
      whatsappFailedStatus: 'WhatsApp ತುರ್ತು ಸಂದೇಶ ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
      statusBackgroundSms: 'ಹಿನ್ನೆಲೆ SMS',
      statusDirectCall: 'ನೇರ ಕರೆ',
      statusWhatsappAuto: 'WhatsApp ಆಟೋ-ಕಳುಹಿಸು',
      enableWhatsappAutoSend: 'WHATSAPP ಆಟೋ-ಕಳುಹಿಸು ಸಕ್ರಿಯಗೊಳಿಸಿ',
      activeBadge: 'ಸಕ್ರಿಯ',
      offBadge: 'ಆಫ್',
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
      galleryReadTitle: 'ഫോട്ടോ എഴുത്തും പണവും',
      galleryDescribeTitle: 'ഫോട്ടോ വിവരണം',
      galleryLoading: 'തിരഞ്ഞെടുത്ത ഗാലറി ചിത്രം പരിശോധിക്കുന്നു…',
      findTitle: 'വസ്തു തിരയൽ റഡാർ',
    },
    announcements: {
      openingEmergencySms:
        'നിങ്ങളുടെ ലൈവ് GPS സ്ഥാനത്തോടൊപ്പം അടിയന്തര സന്ദേശം തുറക്കുന്നു',
      locationUnavailable:
        'GPS സ്ഥാനം ലഭിച്ചില്ല. ദയവായി ലൊക്കേഷൻ സേവനം ഓണാക്കുക.',
      blurryOrDarkFrame:
        'ചിത്രം വളരെ മങ്ങിയതോ ഇരുണ്ടതോ ആണ്. അനങ്ങാതെ പിടിച്ച് വീണ്ടും ശ്രമിക്കുക',
      galleryError: 'തിരഞ്ഞെടുത്ത ചിത്രം വായിക്കാൻ കഴിഞ്ഞില്ല. മറ്റൊരു ചിത്രം തിരഞ്ഞെടുക്കുക.',
      speechRateUpdated: 'സംസാര വേഗത {rate} മടങ്ങായി ക്രമീകരിച്ചു',
    },
    findObject: {
      searchingStatus: 'തിരയുന്നു: {target}',
      spottedHud: '{target} • {clock}',
      spottedSpeech: '{target} {clock} ദിശയിൽ കണ്ടെത്തി, {distance}',
      notVisibleYet: '{target} ഇതുവരെ കാണുന്നില്ല. ക്യാമറ പതുക്കെ തിരിക്കുക.',
      stoppedSpeech: '{target} തിരയുന്നത് നിർത്തി',
      stopFind: 'തിരയൽ നിർത്തുക',
      sectionTitle: 'വസ്തു തിരയൽ റഡാർ',
      sectionSub: 'ഘടികാര ദിശയും വൈബ്രേഷൻ ലോക്ക്-ഓണും',
      placeholder: 'ഉദാ. ഫോൺ, കുപ്പി, ബാഗ്, കസേര',
      startBtn: 'തിരയുക',
      presets: {
        phone: 'ഫോൺ',
        bag: 'ബാഗ്',
        bottle: 'കുപ്പി',
        chair: 'കസേര',
      },
      clock: {
        ten: '10 മണി ദിശ',
        eleven: '11 മണി ദിശ',
        twelve: '12 മണി ദിശ, നേരെ മുന്നിൽ',
        one: '1 മണി ദിശ',
        two: '2 മണി ദിശ',
      },
      distance: {
        armsReach: 'കൈയെത്തും ദൂരത്ത്',
        fewSteps: 'കുറച്ച് ചുവടുകൾ അകലെ',
        acrossRoom: 'മുറിയുടെ മറുവശത്ത്',
      },
    },
    settings: {
      autoTorch: 'ഫ്ലാഷ്‌ലൈറ്റ് / ഓട്ടോ-ടോർച്ച്',
      autoTorchSub: 'ഇരുട്ടിൽ സ്വയം ലൈറ്റ് ഓണാക്കുന്നു',
      collisionVoice: 'കൂട്ടിയിടി ശബ്ദ മുന്നറിയിപ്പ്',
      collisionVoiceSub: 'അപകടം തൊട്ടടുത്തുള്ളപ്പോൾ മാത്രം വഴി നിർദ്ദേശിക്കുന്നു',
      emergencyPhone: 'അടിയന്തര ഫോൺ നമ്പർ',
      emergencyPhonePlaceholder: '+91 9876543210',
      emergencyPhoneHint: 'വോയ്സ് SOS അടിയന്തര SMS-നായി ഉപയോഗിക്കുന്നു',
      speechRateTitle: 'ശബ്ദ വേഗത',
      speechRateSub: 'AI സംസാര വേഗത നിയന്ത്രിക്കുന്നു',
      speechRateSlow: 'പതുക്കെ',
      speechRateNormal: 'സാധാരണ',
      speechRateFast: 'വേഗം',
      speechRateRapid: 'അതിവേഗം',
      inspectGallery: 'ഗാലറി ഫോട്ടോ പരിശോധിക്കുക',
      inspectGallerySub: 'WhatsApp അല്ലെങ്കിൽ ഗാലറി ഫോട്ടോകളിലെ എഴുത്ത് വായിക്കാൻ',
      recentScansTitle: 'സമീപകാല സ്കാനുകൾ',
      recentScansEmpty: 'സമീപകാല സ്കാനുകളൊന്നും ഇതുവരെ സേവ് ചെയ്തിട്ടില്ല.',
      replay: 'വീണ്ടും കേൾക്കുക',
      copy: 'കോപ്പി',
      copied: 'കോപ്പി ചെയ്തു',
      clearHistory: 'മായ്ക്കുക',
    },
    contactsUpgrade: {
      relationshipLabel: 'ബന്ധം (ഓപ്ഷണൽ)',
      relationshipPlaceholder: 'ഉദാ. അമ്മ, സുഹൃത്ത്, ഡോക്ടർ',
      chooseGalleryPhoto: 'ഗാലറിയിൽ നിന്ന് ഫോട്ടോ തിരഞ്ഞെടുക്കുക',
      exportBackup: 'ബാക്കപ്പ് എക്സ്പോർട്ട്',
      importBackup: 'ബാക്കപ്പ് ഇംപോർട്ട്',
      exportedSuccessTemplate: '{count} കോൺടാക്റ്റുകളുടെ ബാക്കപ്പ് JSON എക്സ്പോർട്ട് ചെയ്തു.',
      importedSuccessTemplate: 'ബാക്കപ്പ് ഇംപോർട്ട് ചെയ്തു (ആകെ {count}).',
      importFailed: 'അസാധുവായ കോൺടാക്റ്റ് ബാക്കപ്പ് ഫയൽ.',
      verifyingOnline: 'സേവ് ചെയ്ത മുഖങ്ങൾ പരിശോധിക്കുന്നു…',
      consentDbBadge: 'സമ്മതം നൽകി • IndexedDB',
      defaultRelationship: 'സേവ് ചെയ്തയാൾ',
    },
    sightProfile: {
      sectionTitle: 'കണ്ണടയില്ലാത്ത മോഡ് / കാഴ്ചാ സൂചിക',
      sectionSub: 'നിങ്ങളുടെ ഡയോപ്റ്ററിന് അനുസരിച്ച് വലുപ്പവും സൂമും വ്യക്തതയും മാറ്റുന്നു',
      modeToggle: 'കണ്ണടയില്ലാത്ത മോഡ്',
      headerNoSpecsOn: 'കണ്ണട: ഓൺ',
      headerNoSpecsOff: 'കണ്ണട: ഓഫ്',
      diopterLabel: 'കാഴ്ചാ സൂചിക (ഡയോപ്റ്റർ)',
      diopterDecreaseAria: 'ഡയോപ്റ്റർ 0.25 കുറയ്ക്കുക',
      diopterIncreaseAria: 'ഡയോപ്റ്റർ 0.25 കൂട്ടുക',
      presets: {
        mild: 'ലഘു -1.50 D',
        moderate: 'മിതം -3.50 D',
        high: 'ഉയർന്നത് -6.00 D',
        reading: 'വായന +2.50 D',
      },
      polarityLabel: 'കോൺട്രാസ്റ്റ് തീം',
      themeStandard: 'സ്വർണ്ണം / കറുപ്പ്',
      themeYellowBlack: 'മഞ്ഞ / കറുപ്പ്',
      themeWhiteBlack: 'വെള്ള / കറുപ്പ്',
      previewTitle: 'ലൈവ് കാലിബ്രേഷൻ പ്രിവ്യൂ',
      previewSample: 'മാതൃകാ എഴുത്ത് • ₹500 • EXP 12/2027',
      previewMetaTemplate: 'UI {scale}× • സൂം {zoom}× • ഷാർപ് {sharpen}',
      zoomBadgeTemplate: 'സൂം {zoom}×',
      wideBadge: '1× വൈഡ്',
      modeOnAnnouncement: 'കണ്ണടയില്ലാത്ത മോഡ് ഓണാക്കി',
      modeOffAnnouncement: 'കണ്ണടയില്ലാത്ത മോഡ് ഓഫാക്കി',
      touchConfirm: {
        readThis: 'എഴുത്തും പണവും വായിക്കുന്നു',
        describe: 'ചുറ്റുപാടുകൾ വിവരിക്കുന്നു',
        radarOn: 'തടസ്സ റഡാർ ഓൺ',
        radarOff: 'തടസ്സ റഡാർ ഓഫ്',
        voice: 'വോയ്സ് അസിസ്റ്റന്റ് കേൾക്കുന്നു',
      },
    },
    sosAutomation: {
      autoCall: 'നേരിട്ടുള്ള ഓട്ടോ-കോൾ',
      autoSms: 'പശ്ചാത്തല ഓട്ടോ-SMS',
      autoWhatsapp: 'ഓട്ടോ-WhatsApp',
      testPermissions: 'SOS അനുമതികൾ പരിശോധിക്കുക',
      permCall: 'കോൾ',
      permSms: 'SMS',
      permLocation: 'സ്ഥാനം',
      granted: 'ശരി',
      needed: 'പരിശോധിക്കുക',
      dispatchedAnnouncement:
        'പശ്ചാത്തല SMS, WhatsApp, നേരിട്ടുള്ള കോൾ എന്നിവയുമായി അടിയന്തര SOS ആരംഭിച്ചു.',
      smsSentStatus: 'പശ്ചാത്തല SMS അയച്ചു',
      callPlacedStatus: 'നേരിട്ടുള്ള കോൾ വിളിച്ചു',
      dialerFallbackStatus: 'കോൾ അനുമതി ചോദിച്ച് ഡയലർ തുറന്നു',
      whatsappLaunchedStatus: 'WhatsApp അടിയന്തര സന്ദേശം തുറന്നു',
      whatsappFailedStatus: 'WhatsApp അടിയന്തര സന്ദേശം തുറക്കാനായില്ല',
      statusBackgroundSms: 'പശ്ചാത്തല SMS',
      statusDirectCall: 'നേരിട്ടുള്ള കോൾ',
      statusWhatsappAuto: 'WhatsApp ഓട്ടോ-സെൻഡ്',
      enableWhatsappAutoSend: 'WHATSAPP ഓട്ടോ-സെൻഡ് ഓണാക്കുക',
      activeBadge: 'ഓൺ',
      offBadge: 'ഓഫ്',
    },
  },
};

export function getFeatureTranslations(
  lang: LanguageCode,
): FeatureTranslations {
  return FEATURE_TRANSLATIONS[lang] ?? FEATURE_TRANSLATIONS['en-US'];
}
