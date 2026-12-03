export type LanguageCode = 'en-US' | 'hi-IN' | 'ta-IN' | 'te-IN';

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
] as const;

export const GEMINI_MODEL = 'gemini-2.5-flash';
export const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash-lite'] as const;
export const VISION_TIMEOUT_MS = 12000;

export const RADAR_CONFIG = {
  wasmPath: '/wasm',
  modelPath: '/models/efficientdet_lite0.tflite',
  scoreThreshold: 0.45,
  maxResults: 6,
  zoneCooldownMs: 4000,
  detectionIntervalMs: 110,
  captureMaxWidth: 1024,
  captureJpegQuality: 0.88,
} as const;

export const FACE_CONFIG = {
  modelPath: '/models/blaze_face_short_range.tflite',
  minDetectionConfidence: 0.6,
  cosineThreshold: 0.88,
  personRadarCooldownMs: 10000,
} as const;

export const STORAGE_KEYS = {
  language: 'av_language',
  sonarEnabled: 'av_sonar_enabled',
  geminiApiKey: 'GEMINI_API_KEY',
  savedContacts: 'av_saved_contacts',
  wearableEnabled: 'av_wearable_enabled',
} as const;

export function getLanguageMeta(code: LanguageCode): SupportedLanguage {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}
