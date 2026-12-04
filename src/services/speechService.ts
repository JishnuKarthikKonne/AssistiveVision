import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import {
  DEFAULT_LANGUAGE,
  getLanguageMeta,
  RADAR_CONFIG,
  STORAGE_KEYS,
  type LanguageCode,
} from '../config/appConfig';
import { getTranslations } from '../i18n/translations';
import { normalizeFindTarget } from './obstacleService';
import { soundService } from './soundService';

export const PRIORITY = {
  CRITICAL: 1,
  NORMAL: 2,
} as const;

export const COLLISION_COOLDOWN_MS = RADAR_CONFIG.collisionCooldownMs;

export type SpeechPriority = (typeof PRIORITY)[keyof typeof PRIORITY];
export type SpeechSource = 'AI_ASSISTANT' | 'COLLISION_ALERT' | 'SYSTEM';

export type HapticPattern =
  | 'tap'
  | 'scan'
  | 'warning'
  | 'critical'
  | 'fast_approach'
  | 'step_hazard'
  | 'geiger_lock'
  | 'success'
  | 'listening';

export const HAPTIC_PATTERNS = {
  TAP: 'tap',
  SCAN: 'scan',
  SUCCESS: 'success',
  LISTENING: 'listening',
  OBSTACLE_WARNING: 'warning',
  OBSTACLE_CRITICAL: 'critical',
  FAST_APPROACH: 'fast_approach',
  STEP_HAZARD: 'step_hazard',
  GEIGER_LOCK: 'geiger_lock',
} as const satisfies Record<string, HapticPattern>;

export type VoiceIntent =
  | { type: 'READ_TEXT' }
  | { type: 'DESCRIBE_SCENE' }
  | { type: 'DESCRIBE_PHOTO' }
  | { type: 'RECOGNIZE_FACES' }
  | { type: 'RADAR'; enabled: boolean }
  | { type: 'SONAR'; enabled: boolean }
  | { type: 'TORCH'; enabled: boolean }
  | { type: 'NO_SPECTACLES'; enabled: boolean }
  | { type: 'WHERE_AM_I' }
  | { type: 'EMERGENCY_SOS' }
  | { type: 'WHATSAPP_EMERGENCY' }
  | { type: 'MEDICINE_EXPIRY' }
  | { type: 'COLOR_OUTFIT' }
  | { type: 'BILL_RECEIPT' }
  | { type: 'FIND_OBJECT'; target: string }
  | { type: 'FIND_STOP' }
  | { type: 'FIND_WHERE_IS_IT' }
  | { type: 'SET_SPEECH_RATE'; action: 'faster' | 'slower' | 'normal' }
  | { type: 'SWITCH_CAMERA' }
  | { type: 'SET_LANGUAGE'; language: LanguageCode }
  | { type: 'REPEAT_LAST' }
  | { type: 'STOP_SPEECH' }
  | { type: 'VISUAL_QUESTION'; question: string };

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  [altIndex: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface SpeechQueueItem {
  text: string;
  priority: SpeechPriority;
  lang: LanguageCode;
  rate: number;
  onEnd?: () => void;
}

export interface SpeakOptions {
  lang?: LanguageCode;
  rate?: number;
  replaceNormal?: boolean;
  source?: SpeechSource;
  collisionDirection?: string;
  cooldownMs?: number;
  onEnd?: () => void;
}

function splitIntoTtsChunks(text: string, maxLen = 180): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= maxLen) return [normalized];

  const chunks: string[] = [];
  const sentences = normalized.split(/(?<=[.!?।॥\n])\s+/);

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if (trimmed.length <= maxLen) {
      const last = chunks[chunks.length - 1];
      if (last && last.length + 1 + trimmed.length <= maxLen) {
        chunks[chunks.length - 1] = `${last} ${trimmed}`;
      } else {
        chunks.push(trimmed);
      }
      continue;
    }

    // Break extra-long sentences on word boundaries cleanly.
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (word.length > maxLen) {
        if (current) {
          chunks.push(current);
          current = '';
        }
        for (let i = 0; i < word.length; i += maxLen) {
          chunks.push(word.slice(i, i + maxLen));
        }
        continue;
      }

      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxLen) {
        current = `${current} ${word}`;
      } else {
        chunks.push(current);
        current = word;
      }
    }
    if (current) {
      chunks.push(current);
    }
  }

  return chunks;
}

export function parseVoiceIntent(transcript: string): VoiceIntent {
  const cleaned = transcript.trim();
  const normalized = cleaned.toLowerCase().replace(/[?.!,।]+$/g, '').trim();

  if (
    normalized === 'stop' ||
    normalized === 'quiet' ||
    normalized === 'silence' ||
    normalized === 'cancel' ||
    normalized === 'stop speaking' ||
    normalized === 'रुको' ||
    normalized === 'चुप' ||
    normalized === 'நிறுத்து' ||
    normalized === 'ఆపు' ||
    normalized === 'ನಿಲ್ಲಿಸು' ||
    normalized === 'ಶಾಂತ' ||
    normalized === 'നിർത്തൂ' ||
    normalized === 'മിണ്ടാതിരിക്കൂ'
  ) {
    return { type: 'STOP_SPEECH' };
  }

  if (
    normalized === 'repeat' ||
    normalized === 'repeat that' ||
    normalized === 'say that again' ||
    normalized === 'say again' ||
    normalized === 'दोहराओ' ||
    normalized === 'फिर से बोलो' ||
    normalized === 'மீண்டும் சொல்' ||
    normalized === 'మళ్ళీ చెప్పు' ||
    normalized === 'ಮತ್ತೆ ಹೇಳು' ||
    normalized === 'ಪುನರಾವರ್ತಿಸು' ||
    normalized === 'വീണ്ടും പറയൂ' ||
    normalized === 'ആവർത്തിക്കൂ'
  ) {
    return { type: 'REPEAT_LAST' };
  }

  if (
    normalized.includes('radar on') ||
    normalized.includes('start radar') ||
    normalized.includes('enable radar') ||
    normalized.includes('turn on radar') ||
    normalized.includes('रडार चालू') ||
    normalized.includes('ரேடார் ஆன்') ||
    normalized.includes('రాడార్ ఆన్') ||
    normalized.includes('ರೇಡಾರ್ ಆನ್') ||
    normalized.includes('റഡാർ ഓൺ')
  ) {
    return { type: 'RADAR', enabled: true };
  }

  if (
    normalized.includes('radar off') ||
    normalized.includes('stop radar') ||
    normalized.includes('disable radar') ||
    normalized.includes('turn off radar') ||
    normalized.includes('रडार बंद') ||
    normalized.includes('ரேடார் ஆஃப்') ||
    normalized.includes('రాడార్ ఆఫ్') ||
    normalized.includes('ರೇಡಾರ್ ಆಫ್') ||
    normalized.includes('റഡാർ ഓഫ്')
  ) {
    return { type: 'RADAR', enabled: false };
  }

  if (
    normalized.includes('sonar on') ||
    normalized.includes('enable sonar') ||
    normalized.includes('turn on sonar') ||
    normalized.includes('unmute sonar')
  ) {
    return { type: 'SONAR', enabled: true };
  }

  if (
    normalized.includes('sonar off') ||
    normalized.includes('mute sonar') ||
    normalized.includes('disable sonar') ||
    normalized.includes('turn off sonar')
  ) {
    return { type: 'SONAR', enabled: false };
  }

  if (
    normalized.includes('no spectacles mode on') ||
    normalized.includes('spectacles mode on') ||
    normalized.includes('no glasses mode on') ||
    normalized === 'glasses off' ||
    normalized === 'without glasses'
  ) {
    return { type: 'NO_SPECTACLES', enabled: true };
  }

  if (
    normalized.includes('no spectacles mode off') ||
    normalized.includes('spectacles mode off') ||
    normalized.includes('no glasses mode off') ||
    normalized === 'glasses on' ||
    normalized === 'with glasses'
  ) {
    return { type: 'NO_SPECTACLES', enabled: false };
  }

  if (
    normalized.includes('torch on') ||
    normalized.includes('flashlight on') ||
    normalized.includes('turn on torch') ||
    normalized.includes('turn on flashlight')
  ) {
    return { type: 'TORCH', enabled: true };
  }

  if (
    normalized.includes('torch off') ||
    normalized.includes('flashlight off') ||
    normalized.includes('turn off torch') ||
    normalized.includes('turn off flashlight')
  ) {
    return { type: 'TORCH', enabled: false };
  }

  if (
    normalized === 'whatsapp emergency' ||
    normalized === 'emergency whatsapp' ||
    normalized.includes('whatsapp emergency') ||
    normalized.includes('emergency whatsapp') ||
    normalized.includes('whatsapp sos')
  ) {
    return { type: 'WHATSAPP_EMERGENCY' };
  }

  if (
    normalized === 'emergency' ||
    normalized === 'sos' ||
    normalized === 'help me' ||
    normalized === 'emergency sos' ||
    normalized === 'call emergency' ||
    normalized.includes('call emergency') ||
    normalized.includes('send sos')
  ) {
    return { type: 'EMERGENCY_SOS' };
  }

  if (
    normalized === 'where am i' ||
    normalized === "where'm i" ||
    normalized === 'my location' ||
    normalized.includes('where am i') ||
    normalized.includes('my current location')
  ) {
    return { type: 'WHERE_AM_I' };
  }

  if (
    normalized.includes('check expiry') ||
    normalized.includes('medicine details') ||
    normalized.includes('is this expired') ||
    normalized.includes('expiry date') ||
    normalized === 'check medicine'
  ) {
    return { type: 'MEDICINE_EXPIRY' };
  }

  if (
    normalized.includes('what color') ||
    normalized.includes('describe clothes') ||
    normalized.includes('outfit check') ||
    normalized.includes('check outfit')
  ) {
    return { type: 'COLOR_OUTFIT' };
  }

  if (
    normalized.includes('read bill') ||
    normalized.includes('read receipt') ||
    normalized.includes('total amount') ||
    normalized.includes('summarize bill') ||
    normalized.includes('summarize receipt')
  ) {
    return { type: 'BILL_RECEIPT' };
  }

  if (
    normalized.includes('stop finding') ||
    normalized.includes('cancel find') ||
    normalized.includes('stop search') ||
    normalized.includes('cancel search')
  ) {
    return { type: 'FIND_STOP' };
  }

  if (
    normalized === 'where is it' ||
    normalized === 'where is that' ||
    normalized === 'locate again'
  ) {
    return { type: 'FIND_WHERE_IS_IT' };
  }

  const findMatch =
    normalized.match(/^(?:please\s+)?(?:find|locate)\s+(.+)$/i) ??
    normalized.match(/^(?:where is|where's|wheres)\s+(?:my\s+|the\s+|a\s+)?(.+)$/i);
  if (findMatch?.[1]) {
    const target = normalizeFindTarget(findMatch[1]);
    if (target && target !== 'it' && target !== 'that' && target !== 'me' && target !== 'i') {
      return { type: 'FIND_OBJECT', target };
    }
  }

  if (
    normalized.includes('speak faster') ||
    normalized.includes('talk faster') ||
    normalized.includes('faster speed') ||
    normalized.includes('increase speed')
  ) {
    return { type: 'SET_SPEECH_RATE', action: 'faster' };
  }

  if (
    normalized.includes('speak slower') ||
    normalized.includes('talk slower') ||
    normalized.includes('slower speed') ||
    normalized.includes('decrease speed')
  ) {
    return { type: 'SET_SPEECH_RATE', action: 'slower' };
  }

  if (
    normalized === 'normal speed' ||
    normalized === 'default speed' ||
    normalized === 'reset speed'
  ) {
    return { type: 'SET_SPEECH_RATE', action: 'normal' };
  }

  if (normalized === 'describe photo' || normalized === 'describe image') {
    return { type: 'DESCRIBE_PHOTO' };
  }

  if (
    normalized.includes('switch camera') ||
    normalized.includes('change camera') ||
    normalized.includes('flip camera')
  ) {
    return { type: 'SWITCH_CAMERA' };
  }

  if (
    normalized.includes('switch to hindi') ||
    normalized === 'hindi' ||
    normalized.includes('speak hindi') ||
    normalized.includes('हिन्दी') ||
    normalized.includes('हिंदी')
  ) {
    return { type: 'SET_LANGUAGE', language: 'hi-IN' };
  }

  if (
    normalized.includes('switch to tamil') ||
    normalized === 'tamil' ||
    normalized.includes('speak tamil') ||
    normalized.includes('தமிழ்')
  ) {
    return { type: 'SET_LANGUAGE', language: 'ta-IN' };
  }

  if (
    normalized.includes('switch to telugu') ||
    normalized === 'telugu' ||
    normalized.includes('speak telugu') ||
    normalized.includes('తెలుగు')
  ) {
    return { type: 'SET_LANGUAGE', language: 'te-IN' };
  }

  if (
    normalized.includes('switch to kannada') ||
    normalized === 'kannada' ||
    normalized.includes('speak kannada') ||
    normalized.includes('ಕನ್ನಡ')
  ) {
    return { type: 'SET_LANGUAGE', language: 'kn-IN' };
  }

  if (
    normalized.includes('switch to malayalam') ||
    normalized === 'malayalam' ||
    normalized.includes('speak malayalam') ||
    normalized.includes('മലയാളം')
  ) {
    return { type: 'SET_LANGUAGE', language: 'ml-IN' };
  }

  if (
    normalized.includes('switch to english') ||
    normalized === 'english' ||
    normalized.includes('speak english')
  ) {
    return { type: 'SET_LANGUAGE', language: 'en-US' };
  }

  if (
    normalized === 'read' ||
    normalized === 'read this' ||
    normalized === 'scan text' ||
    normalized === 'read text' ||
    normalized === 'count money' ||
    normalized === 'count currency' ||
    normalized === 'पढ़ो' ||
    normalized === 'यह पढ़ो' ||
    normalized === 'படி' ||
    normalized === 'இதைப் படி' ||
    normalized === 'చదువు' ||
    normalized === 'ఇది చదువు' ||
    normalized === 'ಓದು' ||
    normalized === 'ಇದನ್ನು ಓದು' ||
    normalized === 'വായിക്കൂ' ||
    normalized === 'ഇത് വായിക്കൂ' ||
    normalized === 'പണം എണ്ണൂ'
  ) {
    return { type: 'READ_TEXT' };
  }

  if (
    normalized === 'who is there' ||
    normalized === "who's there" ||
    normalized === 'who is in front of me' ||
    normalized === "who's in front of me" ||
    normalized === 'who is this' ||
    normalized === 'who is that' ||
    normalized === 'recognize face' ||
    normalized === 'recognize faces' ||
    normalized === 'कौन है' ||
    normalized === 'यहाँ कौन है' ||
    normalized === 'யார் அங்கே' ||
    normalized === 'అక్కడ ఎవరున్నారు' ||
    normalized === 'ಯಾರು ಅಲ್ಲಿ' ||
    normalized === 'ಮುಂದೆ ಯಾರು ಇದ್ದಾರೆ' ||
    normalized === 'ആരാണവിടെ' ||
    normalized === 'മുന്നിൽ ആരാണ്'
  ) {
    return { type: 'RECOGNIZE_FACES' };
  }

  if (
    normalized === 'describe' ||
    normalized === 'describe scene' ||
    normalized === 'describe surroundings' ||
    normalized === 'what is in front of me' ||
    normalized === "what's in front of me" ||
    normalized === 'दृश्य बताओ' ||
    normalized === 'விவரி' ||
    normalized === 'వివరించు' ||
    normalized === 'ವಿವರಿಸು' ||
    normalized === 'ಸುತ್ತಮುತ್ತ ವಿವರಿಸು' ||
    normalized === 'വിവരിക്കൂ' ||
    normalized === 'ചുറ്റുപാട് വിവരിക്കൂ'
  ) {
    return { type: 'DESCRIBE_SCENE' };
  }

  return { type: 'VISUAL_QUESTION', question: cleaned };
}

function readStoredSpeechRate(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.speechRate);
    if (!raw) return 1.0;
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0.7 && parsed <= 2.0) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors.
  }
  return 1.0;
}

class SpeechService {
  private unlocked = false;
  private initBound = false;
  private currentLang: LanguageCode = DEFAULT_LANGUAGE;
  private currentRate: number = readStoredSpeechRate();
  private queue: SpeechQueueItem[] = [];
  private isSpeaking = false;
  private activePriority: SpeechPriority | null = null;
  private activeUtteranceTimeout: number | null = null;
  private activeWebAudio: HTMLAudioElement | null = null;
  private speechGeneration = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private nativeSupportPrompted = new Set<string>();
  private lastCollisionAlertTimeMs = 0;
  private lastCollisionDirection: string | null = null;
  private collisionClearSinceMs: number | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  private recognition: BrowserSpeechRecognition | null = null;
  private isListeningActive = false;
  private firstUnlockCallbacks = new Set<() => void>();
  private announcementListeners = new Set<(text: string) => void>();

  public bindGlobalUnlock(onFirstUnlock?: () => void): () => void {
    if (onFirstUnlock) {
      if (this.unlocked) {
        onFirstUnlock();
      } else {
        this.firstUnlockCallbacks.add(onFirstUnlock);
      }
    }

    if (typeof window === 'undefined') {
      return () => {};
    }

    if (!this.initBound) {
      this.initBound = true;

      const handleUnlockGesture = () => {
        void this.unlockAll();
      };

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible' && this.unlocked) {
          void this.requestWakeLock();
        }
      };

      this.bindWebVoicesListener();

      window.addEventListener('pointerdown', handleUnlockGesture, {
        passive: true,
      });
      window.addEventListener('touchstart', handleUnlockGesture, {
        passive: true,
      });
      window.addEventListener('keydown', handleUnlockGesture, {
        passive: true,
      });
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      if (onFirstUnlock) {
        this.firstUnlockCallbacks.delete(onFirstUnlock);
      }
    };
  }

  private bindWebVoicesListener(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) {
          this.cachedVoices = list;
        }
      } catch {
        // Ignore voice enumeration failures.
      }
    };

    loadVoices();

    try {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    } catch {
      // Ignore if speechSynthesis event listener is unavailable.
    }
  }

  private getWebVoices(): SpeechSynthesisVoice[] {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const fresh = window.speechSynthesis.getVoices();
        if (fresh.length > 0) {
          this.cachedVoices = fresh;
        }
      } catch {
        // Ignore enumeration errors.
      }
    }
    return this.cachedVoices;
  }

  public subscribeAnnouncements(listener: (text: string) => void): () => void {
    this.announcementListeners.add(listener);
    return () => {
      this.announcementListeners.delete(listener);
    };
  }

  public setLanguage(lang: LanguageCode): void {
    this.currentLang = lang;
  }

  public getLanguage(): LanguageCode {
    return this.currentLang;
  }

  public setSpeechRate(rate: number): number {
    const clamped = Math.max(0.75, Math.min(2.0, Number(rate.toFixed(2))));
    this.currentRate = clamped;
    try {
      localStorage.setItem(STORAGE_KEYS.speechRate, String(clamped));
    } catch {
      // Ignore storage access errors.
    }
    return clamped;
  }

  public getSpeechRate(): number {
    return this.currentRate;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public async unlockAll(): Promise<void> {
    const firstTime = !this.unlocked;
    this.unlocked = true;

    await soundService.unlock();
    await this.requestWakeLock();

    if (firstTime) {
      this.getWebVoices();

      const callbacks = Array.from(this.firstUnlockCallbacks);
      this.firstUnlockCallbacks.clear();
      for (const cb of callbacks) {
        cb();
      }
    }
  }

  private async requestWakeLock(): Promise<void> {
    if (
      typeof navigator === 'undefined' ||
      !('wakeLock' in navigator) ||
      this.wakeLock
    ) {
      return;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      this.wakeLock = sentinel;
      sentinel.addEventListener('release', () => {
        if (this.wakeLock === sentinel) {
          this.wakeLock = null;
        }
      });
    } catch {
      // Wake Lock can fail on low battery or unsupported environments.
    }
  }

  public resetCollisionAlertState(nowMs: number = performance.now()): void {
    if (this.lastCollisionDirection === null) {
      this.collisionClearSinceMs = null;
      return;
    }
    if (this.collisionClearSinceMs === null) {
      this.collisionClearSinceMs = nowMs;
      return;
    }
    // Clear duplicate-direction lock after 800ms of safe walking path.
    if (nowMs - this.collisionClearSinceMs >= 800) {
      this.lastCollisionDirection = null;
      this.collisionClearSinceMs = null;
    }
  }

  public clearCollisionCooldown(): void {
    this.lastCollisionAlertTimeMs = 0;
    this.lastCollisionDirection = null;
    this.collisionClearSinceMs = null;
  }

  public speak(
    text: string,
    priority: SpeechPriority = PRIORITY.NORMAL,
    langOverrideOrOptions?: LanguageCode | SpeakOptions,
    maybeOptions?: SpeakOptions,
  ): void {
    const options: SpeakOptions =
      typeof langOverrideOrOptions === 'string'
        ? { ...(maybeOptions ?? {}), lang: langOverrideOrOptions }
        : (langOverrideOrOptions ?? {});

    // Two-tier voice gate: allow only AI_ASSISTANT and COLLISION_ALERT; ignore SYSTEM chatter.
    const source: SpeechSource = options.source ?? 'SYSTEM';
    if (source !== 'AI_ASSISTANT' && source !== 'COLLISION_ALERT') {
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }

    if (source === 'COLLISION_ALERT') {
      const nowMs = performance.now();
      this.collisionClearSinceMs = null;
      const effectiveCooldown = options.cooldownMs ?? COLLISION_COOLDOWN_MS;
      const directionKey = (options.collisionDirection ?? trimmed)
        .trim()
        .toUpperCase();

      if (
        this.lastCollisionAlertTimeMs > 0 &&
        nowMs - this.lastCollisionAlertTimeMs < effectiveCooldown
      ) {
        return;
      }

      if (
        this.lastCollisionDirection === directionKey &&
        this.lastCollisionAlertTimeMs > 0 &&
        nowMs - this.lastCollisionAlertTimeMs < effectiveCooldown * 2
      ) {
        return;
      }

      this.lastCollisionAlertTimeMs = nowMs;
      this.lastCollisionDirection = directionKey;
    }

    for (const listener of this.announcementListeners) {
      listener(trimmed);
    }

    const item: SpeechQueueItem = {
      text: trimmed,
      priority,
      lang: options.lang ?? this.currentLang,
      rate: options.rate ?? this.currentRate,
      onEnd: options.onEnd,
    };

    if (priority === PRIORITY.CRITICAL) {
      this.stopSpeaking();
      this.queue.unshift(item);
      void this.processQueue();
      return;
    }

    if (options.replaceNormal && this.activePriority !== PRIORITY.CRITICAL) {
      this.stopSpeaking();
    }

    const last = this.queue[this.queue.length - 1];
    if (last && last.text === item.text && last.priority === PRIORITY.NORMAL) {
      return;
    }

    this.queue.push(item);
    if (!this.isSpeaking) {
      void this.processQueue();
    }
  }

  public stopSpeaking(): void {
    this.speechGeneration += 1;
    this.queue = [];
    this.clearSafetyTimeout();
    this.isSpeaking = false;
    this.activePriority = null;

    if (this.activeWebAudio) {
      try {
        this.activeWebAudio.pause();
        this.activeWebAudio.src = '';
      } catch {
        // Ignore audio stop errors.
      }
      this.activeWebAudio = null;
    }

    if (Capacitor.isNativePlatform()) {
      void TextToSpeech.stop().catch(() => {
        // Ignore native stop errors if engine wasn't active.
      });
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
  }

  public cancelAll(): void {
    this.stopSpeaking();
  }

  /**
   * Immediately releases microphone and TTS audio focus locks when backgrounded or called.
   */
  public abortForBackground(): void {
    this.stopListening();
    this.stopSpeaking();
  }

  private clearSafetyTimeout(): void {
    if (this.activeUtteranceTimeout !== null) {
      window.clearTimeout(this.activeUtteranceTimeout);
      this.activeUtteranceTimeout = null;
    }
  }

  private async processQueue(): Promise<void> {
    if (this.isSpeaking || this.queue.length === 0) {
      return;
    }

    const next = this.queue.shift();
    if (!next) {
      return;
    }

    this.isSpeaking = true;
    this.activePriority = next.priority;
    const generation = this.speechGeneration;

    try {
      if (Capacitor.isNativePlatform()) {
        await this.speakNative(next, generation);
      } else {
        await this.speakWeb(next, generation);
      }
    } catch {
      // Never allow speech playback errors to crash the UI or queue.
    }

    if (generation !== this.speechGeneration) {
      return;
    }

    this.clearSafetyTimeout();
    this.isSpeaking = false;
    this.activePriority = null;
    next.onEnd?.();
    void this.processQueue();
  }

  private async speakNative(
    item: SpeechQueueItem,
    generation: number,
  ): Promise<void> {
    try {
      if (item.priority === PRIORITY.CRITICAL) {
        await TextToSpeech.stop().catch(() => {});
        if (generation !== this.speechGeneration) return;
      }

      let supported = true;
      try {
        const check = await TextToSpeech.isLanguageSupported({
          lang: item.lang,
        });
        supported = check.supported;
      } catch {
        supported = true;
      }

      if (generation !== this.speechGeneration) return;

      if (!supported) {
        const langName = getLanguageMeta(item.lang).name;
        if (!this.nativeSupportPrompted.has(item.lang)) {
          this.nativeSupportPrompted.add(item.lang);
          await TextToSpeech.speak({
            text: `Please download the ${langName} voice pack in Android Text-to-Speech settings`,
            lang: 'en-US',
            rate: 1.0,
            pitch: 1.0,
            volume: 1.0,
            queueStrategy: 1,
          });
        }
        return;
      }

      await TextToSpeech.speak({
        text: item.text,
        lang: item.lang,
        rate: item.rate,
        pitch: 1.0,
        volume: 1.0,
        queueStrategy: 1,
      });
    } catch {
      // Safe fallback if native TTS service disconnects or is busy.
    }
  }

  private findWebVoice(lang: LanguageCode): SpeechSynthesisVoice | null {
    const voices = this.getWebVoices();
    if (voices.length === 0) {
      return null;
    }
    const targetExact = lang.toLowerCase();
    const baseLang = targetExact.split('-')[0];
    return (
      voices.find((v) => v.lang.toLowerCase() === targetExact) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ??
      voices.find((v) => v.lang.toLowerCase() === baseLang) ??
      null
    );
  }

  private async speakWeb(
    item: SpeechQueueItem,
    generation: number,
  ): Promise<void> {
    const baseLang = item.lang.split('-')[0].toLowerCase();
    const hasNonLatin = Array.from(item.text).some(
      (ch) => ch.charCodeAt(0) > 0x024f,
    );
    const matchedVoice = this.findWebVoice(item.lang);

    // Never pass non-Latin text (kn, ml, ta, te, hi) to an English voice.
    if (
      matchedVoice ||
      (baseLang === 'en' && !hasNonLatin && typeof window !== 'undefined' && 'speechSynthesis' in window)
    ) {
      await this.speakViaWebSynthesis(item, matchedVoice, generation);
      return;
    }

    await this.speakViaGoogleTtsAudio(
      item.text,
      baseLang,
      item.rate,
      generation,
    );
  }

  private speakViaWebSynthesis(
    item: SpeechQueueItem,
    matchedVoice: SpeechSynthesisVoice | null,
    generation: number,
  ): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }

      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = item.lang;
      utterance.rate = item.rate;
      utterance.pitch = item.priority === PRIORITY.CRITICAL ? 1.08 : 1.0;

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        this.clearSafetyTimeout();
        resolve();
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      const rateScale = 1 / Math.max(0.5, item.rate);
      const estimatedMs = Math.max(
        2500,
        Math.min(35000, Math.round(item.text.length * 100 * rateScale)),
      );
      this.activeUtteranceTimeout = window.setTimeout(finish, estimatedMs);

      try {
        if (generation !== this.speechGeneration) {
          finish();
          return;
        }
        if (synth.paused) {
          synth.resume();
        }
        synth.speak(utterance);
      } catch {
        finish();
      }
    });
  }

  private async speakViaGoogleTtsAudio(
    text: string,
    twoLetterLang: string,
    rate: number,
    generation: number,
  ): Promise<void> {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return;
    }

    const chunks = splitIntoTtsChunks(text, 180);
    for (const chunk of chunks) {
      if (generation !== this.speechGeneration) {
        return;
      }

      await new Promise<void>((resolve) => {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
          twoLetterLang,
        )}&q=${encodeURIComponent(chunk)}`;

        const audio = new Audio();
        audio.setAttribute('referrerpolicy', 'no-referrer');
        audio.playbackRate = rate;
        audio.src = url;
        this.activeWebAudio = audio;
        let settled = false;

        const finish = () => {
          if (settled) return;
          settled = true;
          this.clearSafetyTimeout();
          if (this.activeWebAudio === audio) {
            this.activeWebAudio = null;
          }
          resolve();
        };

        audio.onended = finish;
        audio.onerror = finish;

        const timeoutMs = Math.max(3000, Math.min(18000, chunk.length * 110));
        this.activeUtteranceTimeout = window.setTimeout(finish, timeoutMs);

        audio.play().catch(() => {
          finish();
        });
      });
    }
  }

  private getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }

  public isSpeechRecognitionSupported(): boolean {
    return this.getSpeechRecognitionCtor() !== null;
  }

  public isListening(): boolean {
    return this.isListeningActive;
  }

  public startListening(options: {
    lang?: LanguageCode;
    onInterim?: (transcript: string) => void;
    onResult: (transcript: string) => void;
    onError?: (message: string) => void;
    onEnd?: () => void;
  }): boolean {
    const activeLang = options.lang ?? this.currentLang;
    const ann = getTranslations(activeLang).announcements;
    const Ctor = this.getSpeechRecognitionCtor();
    if (!Ctor) {
      options.onError?.(ann.voiceUnavailable);
      options.onEnd?.();
      return false;
    }

    this.stopListening();

    if (this.activePriority !== PRIORITY.CRITICAL) {
      this.stopSpeaking();
    }

    const recognition = new Ctor();
    recognition.lang = activeLang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    let handledResult = false;
    let latestTranscript = '';
    let ended = false;

    const finalizeEnd = () => {
      if (ended) return;
      ended = true;
      this.isListeningActive = false;
      if (this.recognition === recognition) {
        this.recognition = null;
      }
      if (!handledResult && latestTranscript) {
        handledResult = true;
        options.onResult(latestTranscript);
      }
      options.onEnd?.();
    };

    recognition.onresult = (event) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          combined += res[0].transcript;
        }
        if (res?.isFinal) {
          isFinal = true;
        }
      }

      const trimmed = combined.trim();
      if (!trimmed) return;

      latestTranscript = trimmed;
      options.onInterim?.(trimmed);

      if (isFinal && !handledResult) {
        handledResult = true;
        options.onResult(trimmed);
      }
    };

    recognition.onerror = (event) => {
      const code = event.error;
      if (code === 'aborted') {
        ended = true;
        this.isListeningActive = false;
        if (this.recognition === recognition) {
          this.recognition = null;
        }
        options.onEnd?.();
        return;
      }
      const message =
        code === 'not-allowed' || code === 'service-not-allowed'
          ? ann.micDenied
          : code === 'no-speech'
            ? ann.noSpeechHeard
            : code === 'audio-capture'
              ? ann.noMicDetected
              : ann.voiceError;
      ended = true;
      this.isListeningActive = false;
      if (this.recognition === recognition) {
        this.recognition = null;
      }
      options.onError?.(message);
      options.onEnd?.();
    };

    recognition.onend = () => {
      finalizeEnd();
    };

    try {
      this.recognition = recognition;
      this.isListeningActive = true;
      recognition.start();
      return true;
    } catch {
      this.isListeningActive = false;
      this.recognition = null;
      options.onError?.(ann.voiceError);
      options.onEnd?.();
      return false;
    }
  }

  public stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore abort errors.
      }
      this.recognition = null;
    }
    this.isListeningActive = false;
  }

  public vibrate(pattern: HapticPattern): void {
    void this.triggerHaptic(pattern);
  }

  public async triggerHaptic(pattern: HapticPattern): Promise<void> {
    const vibrateFallback = (ms: number | number[]) => {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(ms);
        } catch {
          // Ignore unsupported vibration errors.
        }
      }
    };

    try {
      switch (pattern) {
        case 'tap':
          await Haptics.impact({ style: ImpactStyle.Light });
          vibrateFallback(25);
          break;
        case 'scan':
          await Haptics.impact({ style: ImpactStyle.Medium });
          vibrateFallback([45, 35, 45]);
          break;
        case 'listening':
          await Haptics.impact({ style: ImpactStyle.Medium });
          vibrateFallback(60);
          break;
        case 'success':
          await Haptics.notification({ type: NotificationType.Success });
          vibrateFallback([40, 40, 80]);
          break;
        case 'warning':
          await Haptics.notification({ type: NotificationType.Warning });
          vibrateFallback([70, 45, 70]);
          break;
        case 'critical':
          await Haptics.notification({ type: NotificationType.Error });
          vibrateFallback([140, 50, 140, 50, 180]);
          break;
        case 'fast_approach':
          vibrateFallback([200, 60, 200, 60, 250]);
          await Haptics.vibrate({ duration: 250 });
          break;
        case 'step_hazard':
          vibrateFallback([120, 60, 120]);
          await Haptics.impact({ style: ImpactStyle.Heavy });
          break;
        case 'geiger_lock':
          vibrateFallback([60, 40, 60]);
          await Haptics.impact({ style: ImpactStyle.Heavy });
          break;
      }
    } catch {
      switch (pattern) {
        case 'tap':
          vibrateFallback(25);
          break;
        case 'scan':
          vibrateFallback([45, 35, 45]);
          break;
        case 'listening':
          vibrateFallback(60);
          break;
        case 'success':
          vibrateFallback([40, 40, 80]);
          break;
        case 'warning':
          vibrateFallback([70, 45, 70]);
          break;
        case 'critical':
          vibrateFallback([140, 50, 140, 50, 180]);
          break;
        case 'fast_approach':
          vibrateFallback([200, 60, 200, 60, 250]);
          break;
        case 'step_hazard':
          vibrateFallback([120, 60, 120]);
          break;
        case 'geiger_lock':
          vibrateFallback([60, 40, 60]);
          break;
      }
    }
  }
}

export const speechService = new SpeechService();
