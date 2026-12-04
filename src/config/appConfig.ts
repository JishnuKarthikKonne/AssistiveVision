export type LanguageCode =
  | 'en-US'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'kn-IN'
  | 'ml-IN';

export interface SupportedLanguage {
  code: LanguageCode;
  shortLabel: string;
  name: string;
  nativeName: string;
}

export const DEFAULT_LANGUAGE: LanguageCode = 'en-US';

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  {
    code: 'en-US',
    shortLabel: 'EN',
    name: 'English',
    nativeName: 'English',
  },
  {
    code: 'hi-IN',
    shortLabel: 'HI',
    name: 'Hindi',
    nativeName: 'हिन्दी',
  },
  {
    code: 'ta-IN',
    shortLabel: 'TA',
    name: 'Tamil',
    nativeName: 'தமிழ்',
  },
  {
    code: 'te-IN',
    shortLabel: 'TE',
    name: 'Telugu',
    nativeName: 'తెలుగు',
  },
  {
    code: 'kn-IN',
    shortLabel: 'KN',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
  },
  {
    code: 'ml-IN',
    shortLabel: 'ML',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
  },
] as const;

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
] as const;

export const GEMINI_PRECISION_MODEL = 'gemini-4-hydrogen';
export const GEMINI_PRECISION_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
] as const;

export const GEMINI_FAST_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FAST_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
] as const;

export const VISION_TIMEOUT_MS = 12000;
export const VISUAL_MEMORY_TTL_MS = 90000;

export const SPEECH_RATE_OPTIONS = [0.85, 1.0, 1.3, 1.6] as const;
export type SpeechRateOption = (typeof SPEECH_RATE_OPTIONS)[number];

export const FRAME_QUALITY_CONFIG = {
  minSharpnessScore: 18,
  minDarkLuminance: 15,
} as const;

export const RADAR_CONFIG = {
  wasmPath: '/wasm',
  modelPath: '/models/efficientdet_lite0.tflite',
  scoreThreshold: 0.45,
  maxResults: 6,
  zoneCooldownMs: 4000,
  collisionCooldownMs: 4000,
  detectionIntervalMs: 140,
  terrainWatchdogIntervalMs: 4000,
  terrainCooldownMs: 6000,
  captureMaxWidth: 1280,
  captureJpegQuality: 0.88,
  approachWindowMs: 500,
  approachMinExpansionRatio: 1.45,
  approachMinArea: 0.05,
} as const;

export const TORCH_CONFIG = {
  sampleIntervalMs: 1500,
  darkLuminanceThreshold: 45,
  brightLuminanceThreshold: 110,
} as const;

export const FACE_CONFIG = {
  landmarkerModelPath: '/models/face_landmarker.task',
  modelPath: '/models/blaze_face_short_range.tflite',
  minDetectionConfidence: 0.45,
  minPresenceConfidence: 0.45,
  numFaces: 3,
  cosineThreshold: 0.82,
  instantConfidenceThreshold: 0.86,
  faceRadarIntervalMs: 250,
  personRadarCooldownMs: 10000,
} as const;

export const STORAGE_KEYS = {
  language: 'av_language',
  sonarEnabled: 'av_sonar_opt_in',
  geminiApiKey: 'GEMINI_API_KEY',
  savedContacts: 'av_saved_contacts',
  wearableEnabled: 'av_wearable_enabled',
  autoTorch: 'av_auto_torch',
  emergencyPhone: 'av_emergency_phone',
  speechRate: 'av_speech_rate',
  scanHistory: 'av_scan_history',
  collisionVoiceEnabled: 'av_collision_voice',
  sightProfile: 'av_sight_profile',
  sosAutoCall: 'av_sos_auto_call',
  sosAutoSms: 'av_sos_auto_sms',
  sosAutoWhatsapp: 'av_sos_auto_whatsapp',
  stepStairAlerts: 'av_step_stair_alerts',
} as const;

export function getLanguageMeta(code: LanguageCode): SupportedLanguage {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}
