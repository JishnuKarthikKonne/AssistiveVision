import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  FileText,
  Globe,
  Headphones,
  KeyRound,
  Loader2,
  Mic,
  Radar,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ApiKeyModal } from './components/ApiKeyModal';
import {
  CameraFeed,
  type CameraFeedHandle,
  type CameraInfo,
} from './components/CameraFeed';
import { ContactsModal } from './components/ContactsModal';
import {
  DEFAULT_LANGUAGE,
  FACE_CONFIG,
  getLanguageMeta,
  RADAR_CONFIG,
  STORAGE_KEYS,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
} from './config/appConfig';
import {
  getSavedContacts,
  recognizeFaces,
} from './services/faceRecognitionService';
import {
  obstacleService,
  type DetectedObstacle,
  type Lane,
  type LaneSummary,
} from './services/obstacleService';
import { soundService } from './services/soundService';
import {
  parseVoiceIntent,
  PRIORITY,
  speechService,
} from './services/speechService';
import {
  answerVisualQuestion,
  clearApiKey,
  describeScene,
  readTextAndCurrency,
  resolveApiKey,
  saveApiKey,
} from './services/visionService';
import { wearableControlService } from './services/wearableControlService';

const ORIENTATION_MESSAGE =
  'Assistive Vision ready. Top half toggles obstacle radar. Bottom left reads text and currency. Bottom right describes your surroundings.';

const INITIAL_LANES: Record<Lane, LaneSummary> = {
  LEFT: { lane: 'LEFT', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
  CENTER: {
    lane: 'CENTER',
    status: 'CLEAR',
    nearestLabel: null,
    obstacleCount: 0,
  },
  RIGHT: {
    lane: 'RIGHT',
    status: 'CLEAR',
    nearestLabel: null,
    obstacleCount: 0,
  },
};

interface CaptionState {
  title: string;
  text: string;
  kind: 'loading' | 'result' | 'error';
}

function readStoredLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.language);
    if (
      saved &&
      SUPPORTED_LANGUAGES.some((language) => language.code === saved)
    ) {
      return saved as LanguageCode;
    }
  } catch {
    // Ignore storage access errors.
  }
  return DEFAULT_LANGUAGE;
}

function readStoredBoolean(key: string, fallback: boolean): boolean {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : saved === 'true';
  } catch {
    return fallback;
  }
}

export function App() {
  const cameraRef = useRef<CameraFeedHandle | null>(null);
  const swipeOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lastTopTapRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const lastDetectTsRef = useRef<number>(0);
  const isAnalyzingRef = useRef<boolean>(false);
  const lastResultRef = useRef<string>('');
  const faceCheckInFlightRef = useRef<boolean>(false);
  const personCooldownsRef = useRef<Map<string, number>>(new Map());

  const [radarActive, setRadarActive] = useState(false);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [obstacles, setObstacles] = useState<DetectedObstacle[]>([]);
  const [lanes, setLanes] = useState<Record<Lane, LaneSummary>>(INITIAL_LANES);
  const [guidance, setGuidance] = useState<string>('Radar Standby');
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>(
    'Tap anywhere to start audio guidance.',
  );

  const [language, setLanguage] = useState<LanguageCode>(readStoredLanguage);
  const [sonarEnabled, setSonarEnabled] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.sonarEnabled, true),
  );
  const [wearableEnabled, setWearableEnabled] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.wearableEnabled, true),
  );
  const [apiKey, setApiKey] = useState<string>(() => resolveApiKey());
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [savedContactsCount, setSavedContactsCount] = useState<number>(
    () => getSavedContacts().length,
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [caption, setCaption] = useState<CaptionState | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [cameraInfo, setCameraInfo] = useState<CameraInfo>({
    label: 'Rear Camera',
    count: 1,
    ready: false,
    error: null,
  });

  // Sync language, sonar, and wearable preferences into services.
  useEffect(() => {
    speechService.setLanguage(language);
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
    } catch {
      // Ignore storage errors.
    }
  }, [language]);

  useEffect(() => {
    soundService.setSonarEnabled(sonarEnabled);
    try {
      localStorage.setItem(STORAGE_KEYS.sonarEnabled, String(sonarEnabled));
    } catch {
      // Ignore storage errors.
    }
  }, [sonarEnabled]);

  useEffect(() => {
    wearableControlService.setEnabled(wearableEnabled);
    try {
      localStorage.setItem(
        STORAGE_KEYS.wearableEnabled,
        String(wearableEnabled),
      );
    } catch {
      // Ignore storage errors.
    }
  }, [wearableEnabled]);

  // Global first-touch audio unlock, Wake Lock, wearable keep-alive, and spoken orientation.
  useEffect(() => {
    const unbindUnlock = speechService.bindGlobalUnlock(() => {
      wearableControlService.activateOnGesture();
      soundService.playSuccess();
      speechService.speak(ORIENTATION_MESSAGE, PRIORITY.NORMAL);
    });

    const unbindAnnouncements = speechService.subscribeAnnouncements(
      (message) => {
        setLiveAnnouncement(message);
      },
    );

    return () => {
      unbindUnlock();
      unbindAnnouncements();
    };
  }, []);

  // Offline MediaPipe Radar detection loop + saved contact recognition upgrade.
  useEffect(() => {
    if (!radarActive) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      obstacleService.resetCooldowns();
      personCooldownsRef.current.clear();
      return;
    }

    let cancelled = false;

    const startRadar = async () => {
      setRadarLoading(true);
      setRadarError(null);
      try {
        await obstacleService.initialize();
        if (cancelled) return;
        setRadarLoading(false);
        setGuidance('Scanning path…');
        soundService.playSuccess();
        void speechService.triggerHaptic('success');
        speechService.speak('Obstacle radar active', PRIORITY.NORMAL);

        const tick = (timestamp: number) => {
          if (cancelled) return;

          if (
            timestamp - lastDetectTsRef.current >=
            RADAR_CONFIG.detectionIntervalMs
          ) {
            lastDetectTsRef.current = timestamp;
            const videoEl = cameraRef.current?.getVideoElement();

            if (videoEl && videoEl.readyState >= 2) {
              const analysis = obstacleService.detectFrame(videoEl, timestamp);
              setObstacles(analysis.obstacles);
              setLanes(analysis.lanes);
              setGuidance(analysis.guidance);

              const hasDetectedPerson = analysis.obstacles.some(
                (obs) =>
                  obs.label === 'person' &&
                  (obs.tier === 'WARNING' || obs.tier === 'CRITICAL'),
              );

              let handledPersonalizedAlert = false;

              if (
                hasDetectedPerson &&
                getSavedContacts().length > 0 &&
                !faceCheckInFlightRef.current
              ) {
                faceCheckInFlightRef.current = true;
                void recognizeFaces(videoEl)
                  .then((match) => {
                    if (cancelled || !match) return;
                    const now = performance.now();
                    const lastSpoken =
                      personCooldownsRef.current.get(match.name) ?? 0;
                    if (
                      lastSpoken === 0 ||
                      now - lastSpoken >= FACE_CONFIG.personRadarCooldownMs
                    ) {
                      personCooldownsRef.current.set(match.name, now);
                      const personalized = `${match.name} is ${match.direction}`;
                      setGuidance(personalized);
                      soundService.playSuccess();
                      speechService.speak(personalized, PRIORITY.NORMAL);
                    }
                  })
                  .catch(() => {
                    // Ignore transient frame recognition errors during live loop.
                  })
                  .finally(() => {
                    faceCheckInFlightRef.current = false;
                  });

                if (analysis.alert?.label === 'person') {
                  // Still emit stereo sonar & haptics for safety while personalized voice check runs.
                  soundService.playSpatialSonar(
                    analysis.alert.urgency,
                    analysis.alert.pan,
                  );
                  void speechService.triggerHaptic(
                    analysis.alert.urgency === 'CRITICAL'
                      ? 'critical'
                      : 'warning',
                  );
                  handledPersonalizedAlert = true;
                }
              }

              if (analysis.alert && !handledPersonalizedAlert) {
                soundService.playSpatialSonar(
                  analysis.alert.urgency,
                  analysis.alert.pan,
                );
                void speechService.triggerHaptic(
                  analysis.alert.urgency === 'CRITICAL'
                    ? 'critical'
                    : 'warning',
                );
                speechService.speak(
                  analysis.alert.message,
                  analysis.alert.urgency === 'CRITICAL'
                    ? PRIORITY.CRITICAL
                    : PRIORITY.NORMAL,
                );
              }
            }
          }

          rafIdRef.current = requestAnimationFrame(tick);
        };

        rafIdRef.current = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled) return;
        setRadarLoading(false);
        setRadarActive(false);
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to initialize offline radar model.';
        setRadarError(msg);
        setGuidance('Radar Error');
        soundService.playAlert();
        speechService.speak(
          'Unable to start offline obstacle radar.',
          PRIORITY.CRITICAL,
        );
      }
    };

    void startRadar();

    return () => {
      cancelled = true;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [radarActive]);

  const setRadarState = useCallback((next: boolean) => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    setRadarActive(next);
    if (!next) {
      setRadarLoading(false);
      setObstacles([]);
      setLanes(INITIAL_LANES);
      setGuidance('Radar Standby');
      soundService.playAlert();
      speechService.speak('Obstacle radar paused', PRIORITY.NORMAL);
    } else {
      setRadarError(null);
      soundService.playScanStart();
    }
  }, []);

  const toggleRadar = useCallback(() => {
    setRadarState(!radarActive);
  }, [radarActive, setRadarState]);

  const setSonarState = useCallback((next: boolean) => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    setSonarEnabled(next);
    if (next) {
      soundService.setSonarEnabled(true);
      soundService.playSpatialSonar('WARNING', 0);
      speechService.speak('Spatial sonar enabled', PRIORITY.NORMAL);
    } else {
      speechService.speak('Spatial sonar muted', PRIORITY.NORMAL);
    }
  }, []);

  const handleToggleSonar = useCallback(() => {
    setSonarState(!sonarEnabled);
  }, [setSonarState, sonarEnabled]);

  const handleToggleWearable = useCallback(() => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    setWearableEnabled((prev) => {
      const next = !prev;
      if (next) {
        wearableControlService.setEnabled(true);
        wearableControlService.activateOnGesture();
        soundService.playSuccess();
        speechService.speak(
          'Wearable hands-free controls enabled',
          PRIORITY.NORMAL,
        );
      } else {
        soundService.playAlert();
        speechService.speak(
          'Wearable hands-free controls paused',
          PRIORITY.NORMAL,
        );
      }
      return next;
    });
  }, []);

  const handleTopZoneTap = useCallback(() => {
    const now = performance.now();
    if (now - lastTopTapRef.current < 340) {
      lastTopTapRef.current = 0;
      toggleRadar();
      return;
    }
    lastTopTapRef.current = now;
  }, [toggleRadar]);

  const runVisionTask = useCallback(
    async (
      title: string,
      loadingMessage: string,
      executor: (frame: string, activeLang: LanguageCode) => Promise<string>,
    ) => {
      void speechService.unlockAll();

      if (isAnalyzingRef.current) {
        soundService.playAlert();
        speechService.speak('Still analyzing, please wait', PRIORITY.NORMAL);
        return;
      }

      const activeKey = resolveApiKey();
      if (!activeKey) {
        const missingMsg = 'Please set your Google API key first';
        soundService.playAlert();
        void speechService.triggerHaptic('warning');
        setCaption({
          title: 'API KEY REQUIRED',
          text: missingMsg,
          kind: 'error',
        });
        speechService.speak(missingMsg, PRIORITY.NORMAL, {
          replaceNormal: true,
        });
        setApiModalOpen(true);
        return;
      }

      const frame = cameraRef.current?.captureFrame();
      if (!frame) {
        const camMsg =
          'Camera frame not ready yet. Point camera toward your target and try again.';
        soundService.playAlert();
        void speechService.triggerHaptic('warning');
        setCaption({
          title: 'CAMERA NOT READY',
          text: camMsg,
          kind: 'error',
        });
        speechService.speak(camMsg, PRIORITY.NORMAL, { replaceNormal: true });
        return;
      }

      isAnalyzingRef.current = true;
      setIsAnalyzing(true);
      soundService.playScanStart();
      void speechService.triggerHaptic('scan');
      setCaption({
        title,
        text: loadingMessage,
        kind: 'loading',
      });

      try {
        const output = await executor(frame, language);
        lastResultRef.current = output;
        setCaption({
          title,
          text: output,
          kind: 'result',
        });
        soundService.playSuccess();
        void speechService.triggerHaptic('success');
        speechService.speak(output, PRIORITY.NORMAL, {
          lang: language,
          replaceNormal: true,
        });
      } catch (err) {
        const errMessage =
          err instanceof Error ? err.message : 'Unable to analyze camera view.';
        if (errMessage === 'NO_API_KEY') {
          const missingMsg = 'Please set your Google API key first';
          setCaption({
            title: 'API KEY REQUIRED',
            text: missingMsg,
            kind: 'error',
          });
          speechService.speak(missingMsg, PRIORITY.NORMAL, {
            replaceNormal: true,
          });
          setApiModalOpen(true);
        } else {
          setCaption({
            title: 'ANALYSIS ERROR',
            text: errMessage,
            kind: 'error',
          });
          soundService.playAlert();
          void speechService.triggerHaptic('warning');
          speechService.speak(errMessage, PRIORITY.NORMAL, {
            replaceNormal: true,
          });
        }
      } finally {
        isAnalyzingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [language],
  );

  const handleReadThis = useCallback(() => {
    void runVisionTask(
      'TEXT & CURRENCY',
      'Reading text and counting currency…',
      readTextAndCurrency,
    );
  }, [runVisionTask]);

  const handleDescribeScene = useCallback(() => {
    void runVisionTask(
      'SCENE DESCRIPTION',
      'Analyzing your surroundings…',
      describeScene,
    );
  }, [runVisionTask]);

  const handleVisualQuestion = useCallback(
    (question: string) => {
      void runVisionTask(
        'VISUAL Q&A',
        `Answering: "${question}"`,
        (frame, lang) => answerVisualQuestion(frame, question, lang),
      );
    },
    [runVisionTask],
  );

  const handleRecognizeFaces = useCallback(async () => {
    void speechService.unlockAll();
    soundService.playScanStart();
    void speechService.triggerHaptic('scan');

    const videoEl = cameraRef.current?.getVideoElement() ?? null;
    if (!videoEl || videoEl.readyState < 2) {
      const msg = 'Camera preview is not ready yet.';
      setCaption({ title: 'FACE RECOGNITION', text: msg, kind: 'error' });
      speechService.speak(msg, PRIORITY.NORMAL, { replaceNormal: true });
      return;
    }

    try {
      const match = await recognizeFaces(videoEl);
      if (match) {
        const msg = `${match.name} is ${match.direction}`;
        lastResultRef.current = msg;
        setCaption({ title: 'RECOGNIZED PERSON', text: msg, kind: 'result' });
        soundService.playSuccess();
        void speechService.triggerHaptic('success');
        speechService.speak(msg, PRIORITY.NORMAL, { replaceNormal: true });
      } else {
        const msg = 'No saved contacts recognized in front of you';
        lastResultRef.current = msg;
        setCaption({ title: 'FACE RECOGNITION', text: msg, kind: 'result' });
        soundService.playAlert();
        speechService.speak(msg, PRIORITY.NORMAL, { replaceNormal: true });
      }
    } catch {
      const msg = 'Unable to run on-device face recognition.';
      setCaption({ title: 'FACE RECOGNITION', text: msg, kind: 'error' });
      soundService.playAlert();
      speechService.speak(msg, PRIORITY.NORMAL, { replaceNormal: true });
    }
  }, []);

  const handleRepeatLast = useCallback(() => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    const last = lastResultRef.current || caption?.text;
    if (!last) {
      speechService.speak('Nothing to repeat yet.', PRIORITY.NORMAL);
      return;
    }
    soundService.playSuccess();
    speechService.speak(last, PRIORITY.NORMAL, {
      lang: language,
      replaceNormal: true,
    });
  }, [caption, language]);

  const handleSwitchCamera = useCallback(async () => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    const info = await cameraRef.current?.switchCamera();
    if (info) {
      soundService.playSuccess();
      speechService.speak(`Switched to ${info.label}`, PRIORITY.NORMAL);
    }
  }, []);

  const handleSetLanguage = useCallback((nextCode: LanguageCode) => {
    void speechService.unlockAll();
    void speechService.triggerHaptic('tap');
    const meta = getLanguageMeta(nextCode);
    setLanguage(nextCode);
    soundService.playSuccess();
    speechService.speak(`Language ${meta.name}`, PRIORITY.NORMAL, {
      lang: nextCode,
      replaceNormal: true,
    });
  }, []);

  const handleCycleLanguage = useCallback(() => {
    const currentIdx = SUPPORTED_LANGUAGES.findIndex((l) => l.code === language);
    const nextLang =
      SUPPORTED_LANGUAGES[(currentIdx + 1) % SUPPORTED_LANGUAGES.length];
    handleSetLanguage(nextLang.code);
  }, [handleSetLanguage, language]);

  const handleVoiceAssistant = useCallback(() => {
    void speechService.unlockAll();

    if (voiceActive || speechService.isListening()) {
      speechService.stopListening();
      setVoiceActive(false);
      soundService.playAlert();
      return;
    }

    soundService.playListening();
    void speechService.triggerHaptic('listening');

    if (!speechService.isSpeechRecognitionSupported()) {
      const msg =
        'Voice recognition is unavailable in this browser. Use Read This or Describe Scene buttons.';
      setCaption({
        title: 'VOICE ASSISTANT',
        text: msg,
        kind: 'error',
      });
      speechService.speak(msg, PRIORITY.NORMAL, { replaceNormal: true });
      return;
    }

    setVoiceActive(true);
    speechService.startListening({
      lang: language,
      onResult: (transcript) => {
        setVoiceActive(false);
        const intent = parseVoiceIntent(transcript);

        switch (intent.type) {
          case 'READ_TEXT':
            handleReadThis();
            break;
          case 'DESCRIBE_SCENE':
            handleDescribeScene();
            break;
          case 'RECOGNIZE_FACES':
            void handleRecognizeFaces();
            break;
          case 'RADAR':
            setRadarState(intent.enabled);
            break;
          case 'SONAR':
            setSonarState(intent.enabled);
            break;
          case 'SWITCH_CAMERA':
            void handleSwitchCamera();
            break;
          case 'SET_LANGUAGE':
            handleSetLanguage(intent.language);
            break;
          case 'REPEAT_LAST':
            handleRepeatLast();
            break;
          case 'STOP_SPEECH':
            speechService.cancelAll();
            soundService.playAlert();
            break;
          case 'VISUAL_QUESTION':
            handleVisualQuestion(intent.question);
            break;
        }
      },
      onError: (errMsg) => {
        setVoiceActive(false);
        soundService.playAlert();
        setCaption({
          title: 'VOICE ASSISTANT',
          text: errMsg,
          kind: 'error',
        });
        speechService.speak(errMsg, PRIORITY.NORMAL, { replaceNormal: true });
      },
      onEnd: () => {
        setVoiceActive(false);
      },
    });
  }, [
    handleDescribeScene,
    handleReadThis,
    handleRecognizeFaces,
    handleRepeatLast,
    handleSetLanguage,
    handleSwitchCamera,
    handleVisualQuestion,
    language,
    setRadarState,
    setSonarState,
    voiceActive,
  ]);

  // Bind hands-free wearable & Bluetooth shutter / MediaSession controls.
  useEffect(() => {
    return wearableControlService.bind({
      onVoiceAssistant: handleVoiceAssistant,
      onReadThis: handleReadThis,
      onDescribeScene: handleDescribeScene,
      onToggleRadar: toggleRadar,
      isModalOpen: () => apiModalOpen || contactsModalOpen,
    });
  }, [
    apiModalOpen,
    contactsModalOpen,
    handleDescribeScene,
    handleReadThis,
    handleVoiceAssistant,
    toggleRadar,
  ]);

  const handleSaveApiKey = useCallback((nextKey: string) => {
    const saved = saveApiKey(nextKey);
    setApiKey(saved);
    setApiModalOpen(false);
    soundService.playSuccess();
    void speechService.triggerHaptic('success');
    speechService.speak(
      saved ? 'API key saved' : 'API key cleared',
      PRIORITY.NORMAL,
    );
  }, []);

  const handleClearApiKey = useCallback(() => {
    clearApiKey();
    setApiKey(resolveApiKey());
    soundService.playAlert();
    void speechService.triggerHaptic('tap');
    speechService.speak('API key cleared', PRIORITY.NORMAL);
  }, []);

  // Global keyboard shortcuts for switch-access and desktop accessibility.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (apiModalOpen || contactsModalOpen) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'r') {
        toggleRadar();
      } else if (key === '1') {
        handleReadThis();
      } else if (key === '2') {
        handleDescribeScene();
      } else if (key === 'v') {
        handleVoiceAssistant();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    apiModalOpen,
    contactsModalOpen,
    handleDescribeScene,
    handleReadThis,
    handleVoiceAssistant,
    toggleRadar,
  ]);

  const langMeta = getLanguageMeta(language);
  const anyCritical =
    lanes.LEFT.status === 'CRITICAL' ||
    lanes.CENTER.status === 'CRITICAL' ||
    lanes.RIGHT.status === 'CRITICAL';

  const getLaneBadgeClass = (status: LaneSummary['status']) => {
    if (status === 'CRITICAL') {
      return 'border-[#FF3B30] bg-[#FF3B30] text-white';
    }
    if (status === 'WARNING') {
      return 'border-[#FFD60A] bg-[#FFD60A] text-black';
    }
    return 'border-white/50 bg-black/80 text-white';
  };

  return (
    <main
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-black text-white"
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (touch) {
          swipeOriginRef.current = { x: touch.clientX, y: touch.clientY };
        }
      }}
      onTouchEnd={(e) => {
        const origin = swipeOriginRef.current;
        swipeOriginRef.current = null;
        const touch = e.changedTouches[0];
        if (!origin || !touch || apiModalOpen || contactsModalOpen) return;

        const dx = touch.clientX - origin.x;
        const dy = touch.clientY - origin.y;
        if (Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) {
            handleReadThis();
          } else {
            handleDescribeScene();
          }
        }
      }}
    >
      {/* Screen-reader live region for all spoken status updates */}
      <div className="sr-only" role="status" aria-live="assertive">
        {liveAnnouncement}
      </div>

      {/* TOP ZONE (42% height): Live Camera + Telemetry HUD + Obstacle Radar Toggle */}
      <section
        aria-label="Obstacle radar and live camera zone. Double-tap to toggle obstacle radar."
        onClick={handleTopZoneTap}
        className={`relative flex h-[42dvh] w-full flex-col justify-between overflow-hidden border-b-4 ${
          anyCritical && radarActive
            ? 'border-[#FF3B30]'
            : radarActive
              ? 'border-[#FFD60A]'
              : 'border-white/30'
        }`}
      >
        <div className="absolute inset-0">
          <CameraFeed
            ref={cameraRef}
            radarActive={radarActive}
            obstacles={obstacles}
            lanes={lanes}
            onCameraChange={setCameraInfo}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85"
          />
        </div>

        {/* Top Utility Pills */}
        <header
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          className="relative z-10 flex w-full items-center justify-between gap-1 px-2 pt-1.5 sm:px-4 sm:pt-3"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleSwitchCamera()}
              aria-label={`Switch camera. Current: ${cameraInfo.label}`}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border-2 border-[#FFD60A] bg-black/90 px-2.5 py-1 text-xs font-extrabold tracking-wide text-[#FFD60A] active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>CAM</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSonar}
              aria-pressed={sonarEnabled}
              aria-label={`Spatial sonar ${sonarEnabled ? 'on' : 'muted'}`}
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold tracking-wide active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm ${
                sonarEnabled
                  ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                  : 'border-white bg-black/90 text-white'
              }`}
            >
              {sonarEnabled ? (
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>SONAR</span>
            </button>

            <button
              type="button"
              onClick={handleCycleLanguage}
              aria-label={`Language ${langMeta.name}. Tap to switch language.`}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border-2 border-white bg-black/90 px-2.5 py-1 text-xs font-extrabold tracking-wide text-white active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <Globe
                className="h-4 w-4 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
              <span>LANG: {langMeta.shortLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setContactsModalOpen(true)}
              aria-label={`Saved people: ${savedContactsCount}. Tap to manage on-device face recognition.`}
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold tracking-wide active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm ${
                savedContactsCount > 0
                  ? 'border-[#30D158] bg-black/90 text-[#30D158]'
                  : 'border-white bg-black/90 text-white'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                PEOPLE{savedContactsCount > 0 ? `: ${savedContactsCount}` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleWearable}
              aria-pressed={wearableEnabled}
              aria-label={`Wearable Bluetooth controls ${wearableEnabled ? 'enabled' : 'paused'}`}
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold tracking-wide active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm ${
                wearableEnabled
                  ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                  : 'border-white bg-black/90 text-white'
              }`}
            >
              <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>WEARABLE</span>
            </button>

            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              aria-label="Configure Gemini API Key"
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold tracking-wide active:scale-95 sm:min-h-11 sm:gap-1.5 sm:px-3 sm:text-sm ${
                apiKey
                  ? 'border-[#30D158] bg-black/90 text-[#30D158]'
                  : 'border-white bg-black/90 text-white'
              }`}
            >
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>API KEY</span>
            </button>
          </div>
        </header>

        {/* Bottom HUD inside Top Zone: 3-Lane Telemetry + Giant Obstacle Radar Button */}
        <div className="relative z-10 flex flex-col gap-1.5 px-2.5 pb-2 sm:gap-2 sm:px-5 sm:pb-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div
              className="grid grid-cols-3 gap-1.5"
              role="group"
              aria-label="Spatial lane status"
            >
              {(['LEFT', 'CENTER', 'RIGHT'] as const).map((laneKey) => {
                const status = lanes[laneKey].status;
                return (
                  <div
                    key={laneKey}
                    className={`rounded-lg border-2 px-2 py-0.5 text-center text-xs font-black tracking-wider sm:px-3 sm:py-1 sm:text-sm ${getLaneBadgeClass(
                      status,
                    )}`}
                    aria-label={`${laneKey} lane ${status.toLowerCase()}`}
                  >
                    {laneKey === 'CENTER' ? 'CTR' : laneKey}:{' '}
                    {status === 'CLEAR'
                      ? 'OK'
                      : status === 'WARNING'
                        ? 'NEAR'
                        : 'STOP'}
                  </div>
                );
              })}
            </div>

            <div
              className={`rounded-lg border-2 px-2.5 py-0.5 text-xs font-extrabold sm:px-3 sm:py-1 sm:text-base ${
                anyCritical && radarActive
                  ? 'border-[#FF3B30] bg-[#FF3B30] text-white'
                  : 'border-[#FFD60A] bg-black/90 text-[#FFD60A]'
              }`}
            >
              {radarError
                ? 'Radar Unavailable'
                : radarLoading
                  ? 'Loading Offline Model…'
                  : guidance}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleRadar();
            }}
            aria-pressed={radarActive}
            aria-label={`Obstacle Radar ${radarActive ? 'Active. Tap to pause.' : 'Off. Tap to activate.'}`}
            className={`flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-4 px-3 py-1.5 text-2xl font-black tracking-wide transition-transform active:scale-[0.98] sm:min-h-[72px] sm:gap-3 sm:px-4 sm:py-2 sm:text-3xl ${
              radarActive
                ? anyCritical
                  ? 'border-white bg-[#FF3B30] text-white'
                  : 'border-black bg-[#FFD60A] text-black'
                : 'border-[#FFD60A] bg-black/95 text-[#FFD60A]'
            }`}
          >
            <Radar className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" aria-hidden="true" />
            <span>
              {radarLoading
                ? 'STARTING RADAR…'
                : radarActive
                  ? 'OBSTACLE RADAR: ON'
                  : 'OBSTACLE RADAR: OFF'}
            </span>
          </button>
        </div>
      </section>

      {/* Accessible AI Result Caption Banner */}
      {caption && (
        <aside
          aria-label="AI vision result caption"
          aria-live="polite"
          className={`absolute top-[42dvh] right-2 left-2 z-30 mt-2 max-h-[34dvh] overflow-x-hidden overflow-y-auto rounded-2xl border-4 bg-black/95 p-3 shadow-2xl sm:right-4 sm:left-4 sm:p-4 ${
            caption.kind === 'error' ? 'border-[#FF3B30]' : 'border-[#FFD60A]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {caption.kind === 'loading' && (
                <Loader2
                  className="h-5 w-5 animate-spin text-[#FFD60A]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`text-sm font-black tracking-wider sm:text-base ${
                  caption.kind === 'error'
                    ? 'text-[#FF3B30]'
                    : 'text-[#FFD60A]'
                }`}
              >
                {caption.title}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {caption.kind !== 'loading' && (
                <button
                  type="button"
                  onClick={handleRepeatLast}
                  aria-label="Repeat result aloud"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#FFD60A] bg-black px-3 py-1.5 text-sm font-black text-[#FFD60A] active:scale-95"
                >
                  <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>REPEAT</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCaption(null)}
                aria-label="Dismiss result caption"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="mt-2 break-words text-lg leading-snug font-bold text-white sm:text-xl">
            {caption.text}
          </p>
        </aside>
      )}

      {/* MIDDLE ZONE (38% height): Split 50% / 50% Action Tiles */}
      <section
        aria-label="Primary vision actions"
        className="grid h-[38dvh] w-full grid-cols-2 gap-0"
      >
        <button
          type="button"
          onClick={handleReadThis}
          aria-busy={isAnalyzing}
          aria-label="Read This: Scan text and currency. Shortcut: swipe left."
          className="flex h-full w-full flex-col items-center justify-center gap-2 border-r-2 border-b-4 border-[#FFD60A] bg-black px-3 text-center transition-colors hover:bg-neutral-950 active:bg-[#FFD60A] active:text-black"
        >
          <FileText
            className="h-11 w-11 shrink-0 text-[#FFD60A] sm:h-14 sm:w-14"
            aria-hidden="true"
          />
          <span className="text-2xl leading-tight font-black tracking-wide text-[#FFD60A] sm:text-3xl">
            READ THIS
          </span>
          <span className="text-base font-bold text-white sm:text-lg">
            Text &amp; Currency
          </span>
        </button>

        <button
          type="button"
          onClick={handleDescribeScene}
          aria-busy={isAnalyzing}
          aria-label="Describe Scene: Analyze surroundings. Shortcut: swipe right."
          className="flex h-full w-full flex-col items-center justify-center gap-2 border-l-2 border-b-4 border-[#FFD60A] bg-black px-3 text-center transition-colors hover:bg-neutral-950 active:bg-[#FFD60A] active:text-black"
        >
          <Eye
            className="h-11 w-11 shrink-0 text-white sm:h-14 sm:w-14"
            aria-hidden="true"
          />
          <span className="text-2xl leading-tight font-black tracking-wide text-white sm:text-3xl">
            DESCRIBE SCENE
          </span>
          <span className="text-base font-bold text-[#FFD60A] sm:text-lg">
            Surroundings
          </span>
        </button>
      </section>

      {/* BOTTOM BAR (20% height): Full-Width Voice Assistant */}
      <section
        aria-label="Voice assistant control"
        className="h-[20dvh] w-full bg-black p-2.5 sm:p-3"
      >
        <button
          type="button"
          onClick={handleVoiceAssistant}
          aria-pressed={voiceActive}
          aria-label="Voice Assistant: Tap to speak a command or visual question"
          className={`flex h-full w-full items-center justify-center gap-3 rounded-2xl border-4 px-5 transition-transform active:scale-[0.99] ${
            voiceActive
              ? 'border-white bg-[#FF3B30] text-white'
              : 'border-[#FFD60A] bg-[#FFD60A] text-black'
          }`}
        >
          <Mic
            className={`h-9 w-9 shrink-0 sm:h-11 sm:w-11 ${
              voiceActive ? 'animate-pulse' : ''
            }`}
            aria-hidden="true"
          />
          <div className="flex flex-col items-start text-left">
            <span className="text-2xl leading-none font-black tracking-wide sm:text-3xl">
              {voiceActive ? 'LISTENING…' : 'VOICE ASSISTANT'}
            </span>
            <span className="mt-1 text-base font-extrabold sm:text-lg">
              {voiceActive
                ? `Speak in ${langMeta.name} (tap to cancel)`
                : 'Ask anything or say a command'}
            </span>
          </div>
        </button>
      </section>

      {apiModalOpen && (
        <ApiKeyModal
          initialKey={apiKey}
          onSave={handleSaveApiKey}
          onClear={handleClearApiKey}
          onClose={() => setApiModalOpen(false)}
        />
      )}

      {contactsModalOpen && (
        <ContactsModal
          getVideoElement={() => cameraRef.current?.getVideoElement() ?? null}
          onContactsChange={setSavedContactsCount}
          onClose={() => setContactsModalOpen(false)}
        />
      )}
    </main>
  );
}

export default App;
