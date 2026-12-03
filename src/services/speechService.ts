import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { DEFAULT_LANGUAGE, type LanguageCode } from '../config/appConfig';
import { soundService } from './soundService';

export const PRIORITY = {
  CRITICAL: 1,
  NORMAL: 2,
} as const;

export type SpeechPriority = (typeof PRIORITY)[keyof typeof PRIORITY];

export type HapticPattern =
  | 'tap'
  | 'scan'
  | 'warning'
  | 'critical'
  | 'success'
  | 'listening';

export type VoiceIntent =
  | { type: 'READ_TEXT' }
  | { type: 'DESCRIBE_SCENE' }
  | { type: 'RECOGNIZE_FACES' }
  | { type: 'RADAR'; enabled: boolean }
  | { type: 'SONAR'; enabled: boolean }
  | { type: 'SWITCH_CAMERA' }
  | { type: 'SET_LANGUAGE'; language: LanguageCode }
  | { type: 'REPEAT_LAST' }
  | { type: 'STOP_SPEECH' }
  | { type: 'VISUAL_QUESTION'; question: string };

interface BrowserSpeechRecognitionEvent {
  results: {
    [index: number]: {
      [altIndex: number]: {
        transcript: string;
      };
    };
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

export function parseVoiceIntent(transcript: string): VoiceIntent {
  const cleaned = transcript.trim();
  const normalized = cleaned.toLowerCase().replace(/[?.!,]+$/g, '').trim();

  if (
    normalized === 'stop' ||
    normalized === 'quiet' ||
    normalized === 'silence' ||
    normalized === 'cancel' ||
    normalized === 'stop speaking'
  ) {
    return { type: 'STOP_SPEECH' };
  }

  if (
    normalized === 'repeat' ||
    normalized === 'repeat that' ||
    normalized === 'say that again' ||
    normalized === 'say again'
  ) {
    return { type: 'REPEAT_LAST' };
  }

  if (
    normalized.includes('radar on') ||
    normalized.includes('start radar') ||
    normalized.includes('enable radar') ||
    normalized.includes('turn on radar')
  ) {
    return { type: 'RADAR', enabled: true };
  }

  if (
    normalized.includes('radar off') ||
    normalized.includes('stop radar') ||
    normalized.includes('disable radar') ||
    normalized.includes('turn off radar')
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
    normalized.includes('switch camera') ||
    normalized.includes('change camera') ||
    normalized.includes('flip camera')
  ) {
    return { type: 'SWITCH_CAMERA' };
  }

  if (
    normalized.includes('switch to hindi') ||
    normalized === 'hindi' ||
    normalized.includes('speak hindi')
  ) {
    return { type: 'SET_LANGUAGE', language: 'hi-IN' };
  }

  if (
    normalized.includes('switch to tamil') ||
    normalized === 'tamil' ||
    normalized.includes('speak tamil')
  ) {
    return { type: 'SET_LANGUAGE', language: 'ta-IN' };
  }

  if (
    normalized.includes('switch to telugu') ||
    normalized === 'telugu' ||
    normalized.includes('speak telugu')
  ) {
    return { type: 'SET_LANGUAGE', language: 'te-IN' };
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
    normalized === 'count currency'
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
    normalized === 'recognize faces'
  ) {
    return { type: 'RECOGNIZE_FACES' };
  }

  if (
    normalized === 'describe' ||
    normalized === 'describe scene' ||
    normalized === 'describe surroundings' ||
    normalized === 'what is in front of me' ||
    normalized === "what's in front of me"
  ) {
    return { type: 'DESCRIBE_SCENE' };
  }

  return { type: 'VISUAL_QUESTION', question: cleaned };
}

class SpeechService {
  private unlocked = false;
  private initBound = false;
  private currentLang: LanguageCode = DEFAULT_LANGUAGE;
  private queue: SpeechQueueItem[] = [];
  private isSpeaking = false;
  private activePriority: SpeechPriority | null = null;
  private activeUtteranceTimeout: number | null = null;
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

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public async unlockAll(): Promise<void> {
    const firstTime = !this.unlocked;
    this.unlocked = true;

    await soundService.unlock();
    await this.requestWakeLock();

    if (firstTime) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.getVoices();
        } catch {
          // Ignore if browser blocks voice enumeration.
        }
      }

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

  public speak(
    text: string,
    priority: SpeechPriority = PRIORITY.NORMAL,
    options?: {
      lang?: LanguageCode;
      rate?: number;
      replaceNormal?: boolean;
      onEnd?: () => void;
    },
  ): void {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }

    for (const listener of this.announcementListeners) {
      listener(trimmed);
    }

    const item: SpeechQueueItem = {
      text: trimmed,
      priority,
      lang: options?.lang ?? this.currentLang,
      rate: options?.rate ?? (priority === PRIORITY.CRITICAL ? 1.12 : 1.02),
      onEnd: options?.onEnd,
    };

    if (priority === PRIORITY.CRITICAL) {
      this.cancelAll();
      this.queue.unshift(item);
      this.processQueue();
      return;
    }

    if (options?.replaceNormal && this.activePriority !== PRIORITY.CRITICAL) {
      this.cancelAll();
    }

    // Deduplicate identical trailing normal messages to keep speech responsive.
    const last = this.queue[this.queue.length - 1];
    if (last && last.text === item.text && last.priority === PRIORITY.NORMAL) {
      return;
    }

    this.queue.push(item);
    if (!this.isSpeaking) {
      this.processQueue();
    }
  }

  public cancelAll(): void {
    this.queue = [];
    this.clearSafetyTimeout();
    this.isSpeaking = false;
    this.activePriority = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
  }

  private clearSafetyTimeout(): void {
    if (this.activeUtteranceTimeout !== null) {
      window.clearTimeout(this.activeUtteranceTimeout);
      this.activeUtteranceTimeout = null;
    }
  }

  private processQueue(): void {
    if (this.isSpeaking || this.queue.length === 0) {
      return;
    }

    const next = this.queue.shift();
    if (!next) {
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      next.onEnd?.();
      this.processQueue();
      return;
    }

    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(next.text);
    utterance.lang = next.lang;
    utterance.rate = next.rate;
    utterance.pitch = next.priority === PRIORITY.CRITICAL ? 1.08 : 1.0;

    try {
      const voices = synth.getVoices();
      const targetExact = next.lang.toLowerCase();
      const baseLang = targetExact.split('-')[0];
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetExact) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    } catch {
      // Fall back to default platform voice.
    }

    this.isSpeaking = true;
    this.activePriority = next.priority;
    let settled = false;

    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      this.clearSafetyTimeout();
      this.isSpeaking = false;
      this.activePriority = null;
      next.onEnd?.();
      this.processQueue();
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    // Guard against Chromium/WebView speechSynthesis stalls where onend never fires.
    const estimatedMs = Math.max(2500, Math.min(35000, next.text.length * 100));
    this.activeUtteranceTimeout = window.setTimeout(finish, estimatedMs);

    try {
      if (synth.paused) {
        synth.resume();
      }
      synth.speak(utterance);
    } catch {
      finish();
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
    onResult: (transcript: string) => void;
    onError?: (message: string) => void;
    onEnd?: () => void;
  }): boolean {
    const Ctor = this.getSpeechRecognitionCtor();
    if (!Ctor) {
      options.onError?.(
        'Voice recognition is not supported in this browser.',
      );
      options.onEnd?.();
      return false;
    }

    this.stopListening();

    // Pause non-critical TTS before opening the microphone so TTS doesn't leak into STT.
    if (this.activePriority !== PRIORITY.CRITICAL) {
      this.cancelAll();
    }

    const recognition = new Ctor();
    recognition.lang = options.lang ?? this.currentLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    let handledResult = false;
    let ended = false;

    const finalizeEnd = () => {
      if (ended) return;
      ended = true;
      this.isListeningActive = false;
      if (this.recognition === recognition) {
        this.recognition = null;
      }
      options.onEnd?.();
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (transcript) {
        handledResult = true;
        options.onResult(transcript);
      }
    };

    recognition.onerror = (event) => {
      const code = event.error;
      if (code === 'aborted') {
        finalizeEnd();
        return;
      }
      const message =
        code === 'not-allowed' || code === 'service-not-allowed'
          ? 'Microphone permission denied. Please allow microphone access.'
          : code === 'no-speech'
            ? 'No speech heard. Tap Voice Assistant and try again.'
            : code === 'audio-capture'
              ? 'No microphone detected on this device.'
              : 'Could not recognize voice command. Please try again.';
      options.onError?.(message);
      finalizeEnd();
    };

    recognition.onend = () => {
      if (!handledResult && !ended) {
        finalizeEnd();
      } else {
        finalizeEnd();
      }
    };

    try {
      this.recognition = recognition;
      this.isListeningActive = true;
      recognition.start();
      return true;
    } catch {
      this.isListeningActive = false;
      this.recognition = null;
      options.onError?.('Unable to start microphone listening.');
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
      }
    }
  }
}

export const speechService = new SpeechService();
