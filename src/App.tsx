import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  Eye,
  FileText,
  Flashlight,
  Globe,
  KeyRound,
  Loader2,
  Mic,
  Palette,
  Pill,
  Radar,
  ReceiptText,
  SlidersHorizontal,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import { ApiKeyModal } from './components/ApiKeyModal';
import {
  CameraFeed,
  type CameraFeedHandle,
  type CameraInfo,
} from './components/CameraFeed';
import { ContactsModal } from './components/ContactsModal';
import { SettingsModal } from './components/SettingsModal';
import {
  DEFAULT_LANGUAGE,
  FACE_CONFIG,
  RADAR_CONFIG,
  SPEECH_RATE_OPTIONS,
  STORAGE_KEYS,
  SUPPORTED_LANGUAGES,
  VISUAL_MEMORY_TTL_MS,
  type LanguageCode,
} from './config/appConfig';
import { getFeatureTranslations } from './i18n/featureTranslations';
import {
  formatTemplate,
  getTranslations,
  translateFaceDirection,
  translateObjectLabel,
} from './i18n/translations';
import {
  executeEmergencySosDispatch,
  getCurrentLocation,
  getCurrentLocationFast,
  getEmergencyPhone,
  getSosPreferences,
  openEmergencyWhatsappDispatch,
  saveEmergencyPhone,
  saveSosPreferences,
  type SosPreferences,
} from './services/emergencyService';
import {
  detectAndMatchFaces,
  faceRecognitionService,
  getAllContacts,
  type DetectedFaceOverlay,
} from './services/faceRecognitionService';
import {
  obstacleService,
  type DetectedObstacle,
  type DetectedTargetMatch,
  type Lane,
  type LaneSummary,
  type SteeringDirection,
} from './services/obstacleService';
import {
  addScanHistoryEntry,
  clearScanHistory,
  getScanHistory,
  type ScanHistoryEntry,
} from './services/scanHistoryService';
import { soundService } from './services/soundService';
import {
  HAPTIC_PATTERNS,
  parseVoiceIntent,
  PRIORITY,
  speechService,
} from './services/speechService';
import {
  answerVisualQuestion,
  checkMedicineAndExpiry,
  checkWalkingHazards,
  clearApiKey,
  describeLocationWithGps,
  describeScene,
  identifyColorAndOutfit,
  identifyPersonWithGemini,
  readTextAndCurrency,
  resolveApiKey,
  saveApiKey,
  summarizeBillReceipt,
  type VisualConversationTurn,
} from './services/visionService';
import {
  computeOpticalCalibration,
  getStoredSightProfile,
  isGuidedTouchActive,
  saveSightProfile,
  type SightProfile,
} from './services/visionProfileService';
import { wearableControlService } from './services/wearableControlService';

const INITIAL_LANES: Record<Lane, LaneSummary> = {
  LEFT: {
    lane: 'LEFT',
    status: 'CLEAR',
    nearestLabel: null,
    obstacleCount: 0,
    clearanceScore: 1,
  },
  CENTER: {
    lane: 'CENTER',
    status: 'CLEAR',
    nearestLabel: null,
    obstacleCount: 0,
    clearanceScore: 1,
  },
  RIGHT: {
    lane: 'RIGHT',
    status: 'CLEAR',
    nearestLabel: null,
    obstacleCount: 0,
    clearanceScore: 1,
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
  const isInferenceBusyRef = useRef<boolean>(false);
  const detectCycleCountRef = useRef<number>(0);
  const isAppActiveRef = useRef<boolean>(
    typeof document === 'undefined'
      ? true
      : document.visibilityState === 'visible',
  );
  const resumeRadarLoopRef = useRef<(() => void) | null>(null);
  const isAnalyzingRef = useRef<boolean>(false);
  const lastResultRef = useRef<string>('');
  const faceCheckInFlightRef = useRef<boolean>(false);
  const lastFaceDetectTsRef = useRef<number>(0);
  const lastStepHapticTsRef = useRef<number>(0);
  const lastTerrainWatchdogTsRef = useRef<number>(0);
  const terrainWatchdogInFlightRef = useRef<boolean>(false);
  const lastTerrainAlertTsRef = useRef<number>(0);
  const personCooldownsRef = useRef<Map<string, number>>(new Map());
  const lastCapturedImageRef = useRef<{
    image: string;
    timestamp: number;
  } | null>(null);
  const qaHistoryRef = useRef<VisualConversationTurn[]>([]);
  const findTargetRef = useRef<string | null>(null);
  const latestTargetMatchRef = useRef<DetectedTargetMatch | null>(null);
  const targetSpottedAnnouncedRef = useRef<boolean>(false);
  const lastGeigerPulseTsRef = useRef<number>(0);

  const [language, setLanguage] = useState<LanguageCode>(readStoredLanguage);
  const languageRef = useRef<LanguageCode>(language);

  const [radarActive, setRadarActive] = useState(false);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [fastApproachActive, setFastApproachActive] = useState(false);
  const [steeringDirection, setSteeringDirection] =
    useState<SteeringDirection | null>(null);
  const [findTarget, setFindTarget] = useState<string | null>(null);
  const [matchedTargetId, setMatchedTargetId] = useState<string | null>(null);
  const [obstacles, setObstacles] = useState<DetectedObstacle[]>([]);
  const [detectedFaces, setDetectedFaces] = useState<DetectedFaceOverlay[]>([]);
  const [lanes, setLanes] = useState<Record<Lane, LaneSummary>>(INITIAL_LANES);
  const [guidance, setGuidance] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const [autoTorchEnabled, setAutoTorchEnabled] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.autoTorch, true),
  );
  const [torchOn, setTorchOn] = useState(false);
  const [collisionVoiceEnabled, setCollisionVoiceEnabled] = useState<boolean>(
    () => readStoredBoolean(STORAGE_KEYS.collisionVoiceEnabled, true),
  );
  const collisionVoiceRef = useRef<boolean>(collisionVoiceEnabled);
  const [stepStairAlertsEnabled, setStepStairAlertsEnabled] = useState<boolean>(
    () => readStoredBoolean(STORAGE_KEYS.stepStairAlerts, true),
  );
  const stepStairAlertsRef = useRef<boolean>(stepStairAlertsEnabled);
  const [sonarEnabled, setSonarEnabled] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.sonarEnabled, false),
  );
  const [wearableEnabled, setWearableEnabled] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.wearableEnabled, true),
  );
  const [emergencyPhone, setEmergencyPhone] = useState<string>(() =>
    getEmergencyPhone(),
  );
  const [sosPrefs, setSosPrefs] = useState<SosPreferences>(() =>
    getSosPreferences(),
  );
  const sosPrefsRef = useRef<SosPreferences>(sosPrefs);
  const [speechRate, setSpeechRate] = useState<number>(() =>
    speechService.getSpeechRate(),
  );
  const [sightProfile, setSightProfile] = useState<SightProfile>(() =>
    getStoredSightProfile(),
  );
  const sightProfileRef = useRef<SightProfile>(sightProfile);
  const [wideViewOverride, setWideViewOverride] = useState(false);
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>(() =>
    getScanHistory(),
  );
  const [apiKey, setApiKey] = useState<string>(() => resolveApiKey());
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [savedContactsCount, setSavedContactsCount] = useState<number>(0);
  const savedContactsCountRef = useRef<number>(0);

  useEffect(() => {
    savedContactsCountRef.current = savedContactsCount;
  }, [savedContactsCount]);

  useEffect(() => {
    void getAllContacts().then((list) => {
      setSavedContactsCount(list.length);
      savedContactsCountRef.current = list.length;
    });
  }, []);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [caption, setCaption] = useState<CaptionState | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [cameraInfo, setCameraInfo] = useState<CameraInfo>(() => ({
    label: getTranslations(readStoredLanguage()).camera.startingCamera,
    count: 1,
    status: 'STARTING',
    ready: false,
    error: null,
  }));

  const t = getTranslations(language);
  const f = getFeatureTranslations(language);

  // Sync language, document lang attribute, auto-torch, sonar, and wearable preferences.
  useEffect(() => {
    languageRef.current = language;
    speechService.setLanguage(language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language.split('-')[0];
    }
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
    } catch {
      // Ignore storage errors.
    }
  }, [language]);

  useEffect(() => {
    cameraRef.current?.setAutoTorch(autoTorchEnabled);
    try {
      localStorage.setItem(STORAGE_KEYS.autoTorch, String(autoTorchEnabled));
    } catch {
      // Ignore storage errors.
    }
  }, [autoTorchEnabled]);

  useEffect(() => {
    collisionVoiceRef.current = collisionVoiceEnabled;
    try {
      localStorage.setItem(
        STORAGE_KEYS.collisionVoiceEnabled,
        String(collisionVoiceEnabled),
      );
    } catch {
      // Ignore storage errors.
    }
  }, [collisionVoiceEnabled]);

  useEffect(() => {
    stepStairAlertsRef.current = stepStairAlertsEnabled;
    try {
      localStorage.setItem(
        STORAGE_KEYS.stepStairAlerts,
        String(stepStairAlertsEnabled),
      );
    } catch {
      // Ignore storage errors.
    }
  }, [stepStairAlertsEnabled]);

  useEffect(() => {
    sightProfileRef.current = sightProfile;
  }, [sightProfile]);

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

  // Global first-touch audio unlock, Wake Lock, wearable keep-alive, and AI-only live captions.
  useEffect(() => {
    const unbindUnlock = speechService.bindGlobalUnlock(() => {
      wearableControlService.activateOnGesture();
      speechService.vibrate(HAPTIC_PATTERNS.TAP);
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

  // Release MediaPipe WASM detectors cleanly on unmount.
  useEffect(() => {
    return () => {
      obstacleService.dispose();
      faceRecognitionService.dispose();
    };
  }, []);

  const handleCameraVisibilityChange = useCallback((active: boolean) => {
    isAppActiveRef.current = active;
    if (!active) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      isInferenceBusyRef.current = false;
      faceCheckInFlightRef.current = false;
    } else {
      resumeRadarLoopRef.current?.();
    }
  }, []);

  // Silent Haptic Obstacle Radar loop + approach-speed hazard detection + optional stereo sonar.
  useEffect(() => {
    if (!radarActive) {
      resumeRadarLoopRef.current = null;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      isInferenceBusyRef.current = false;
      detectCycleCountRef.current = 0;
      obstacleService.resetCooldowns();
      personCooldownsRef.current.clear();
      return;
    }

    let cancelled = false;
    let approachTimeoutId: number | null = null;

    const startRadar = async () => {
      setRadarLoading(true);
      setRadarError(null);
      try {
        await obstacleService.initialize();
        if (cancelled) return;
        setRadarLoading(false);
        setGuidance(null);
        speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);

        const tick = () => {
          if (cancelled || !isAppActiveRef.current) {
            rafIdRef.current = null;
            return;
          }

          const now = performance.now();
          if (
            now - lastDetectTsRef.current >= RADAR_CONFIG.detectionIntervalMs &&
            !isInferenceBusyRef.current
          ) {
            isInferenceBusyRef.current = true;
            lastDetectTsRef.current = now;
            detectCycleCountRef.current += 1;

            try {
              // getInferenceFrame() enforces loadeddata, !paused, and video.currentTime !== lastVideoTime.
              const infFrame = cameraRef.current?.getInferenceFrame();

              if (infFrame) {
                const currentLang = languageRef.current;
                const ftNow = getFeatureTranslations(currentLang);
                const activeTarget = findTargetRef.current;
                const analysis = obstacleService.detectFromCanvas(
                  infFrame.canvas,
                  infFrame.videoWidth,
                  infFrame.videoHeight,
                  now,
                  currentLang,
                  activeTarget,
                );
                setObstacles(analysis.obstacles);
                setLanes(analysis.lanes);
                setSteeringDirection(
                  analysis.collisionSteering?.direction ?? null,
                );
                latestTargetMatchRef.current = analysis.targetMatch;
                setMatchedTargetId(analysis.targetMatch?.obstacleId ?? null);

                if (analysis.collisionSteering) {
                  setGuidance(analysis.collisionSteering.message);
                  if (collisionVoiceRef.current) {
                    speechService.speak(
                      analysis.collisionSteering.message,
                      PRIORITY.CRITICAL,
                      currentLang,
                      {
                        source: 'COLLISION_ALERT',
                        collisionDirection: analysis.collisionSteering.direction,
                      },
                    );
                  }
                } else {
                  speechService.resetCollisionAlertState(now);
                }

                if (analysis.fastApproach) {
                  setFastApproachActive(true);
                  if (!analysis.collisionSteering) {
                    setGuidance(ftNow.fastApproach);
                  }
                  speechService.vibrate(HAPTIC_PATTERNS.FAST_APPROACH);
                  if (approachTimeoutId !== null) {
                    window.clearTimeout(approachTimeoutId);
                  }
                  approachTimeoutId = window.setTimeout(() => {
                    if (!cancelled) setFastApproachActive(false);
                  }, 1400);
                } else if (analysis.collisionSteering) {
                  // Pre-collision steering message already occupies guidance HUD cleanly.
                } else if (activeTarget) {
                  const localizedTarget = translateObjectLabel(
                    activeTarget,
                    currentLang,
                  );
                  if (analysis.targetMatch) {
                    const clockLabel =
                      ftNow.findObject.clock[analysis.targetMatch.clockKey];
                    const distLabel =
                      ftNow.findObject.distance[analysis.targetMatch.distanceKey];
                    setGuidance(
                      formatTemplate(ftNow.findObject.spottedHud, {
                        target: localizedTarget,
                        clock: clockLabel,
                      }),
                    );

                    if (!targetSpottedAnnouncedRef.current) {
                      targetSpottedAnnouncedRef.current = true;
                      const announcement = formatTemplate(
                        ftNow.findObject.spottedSpeech,
                        {
                          target: localizedTarget,
                          clock: clockLabel,
                          distance: distLabel,
                        },
                      );
                      speechService.speak(
                        announcement,
                        PRIORITY.NORMAL,
                        currentLang,
                        {
                          source: 'AI_ASSISTANT',
                          replaceNormal: true,
                        },
                      );
                    }

                    // Haptic Geiger counter: double-tap every 700ms when centered.
                    if (
                      analysis.targetMatch.isCentered &&
                      now - lastGeigerPulseTsRef.current >= 700
                    ) {
                      lastGeigerPulseTsRef.current = now;
                      speechService.vibrate(HAPTIC_PATTERNS.GEIGER_LOCK);
                    }
                  } else {
                    setGuidance(
                      formatTemplate(ftNow.findObject.searchingStatus, {
                        target: localizedTarget,
                      }),
                    );
                  }
                } else {
                  setGuidance(analysis.isClear ? null : analysis.guidance);
                }

                // Run FaceLandmarker every 250ms while Obstacle Radar is ON to render live face boxes & match contacts.
                if (
                  now - lastFaceDetectTsRef.current >=
                    FACE_CONFIG.faceRadarIntervalMs &&
                  !faceCheckInFlightRef.current
                ) {
                  lastFaceDetectTsRef.current = now;
                  faceCheckInFlightRef.current = true;
                  void detectAndMatchFaces(
                    infFrame.canvas,
                    infFrame.videoWidth,
                    infFrame.videoHeight,
                  )
                    .then((overlays) => {
                      if (cancelled) return;
                      setDetectedFaces(overlays);

                      const bestMatched = overlays
                        .filter((f) => f.matched && f.name)
                        .sort((a, b) => b.confidence - a.confidence)[0];

                      if (bestMatched?.name) {
                        const matchNow = performance.now();
                        const lastShown =
                          personCooldownsRef.current.get(bestMatched.name) ?? 0;
                        if (
                          lastShown === 0 ||
                          matchNow - lastShown >=
                            FACE_CONFIG.personRadarCooldownMs
                        ) {
                          personCooldownsRef.current.set(
                            bestMatched.name,
                            matchNow,
                          );
                          const langNow = languageRef.current;
                          const dirLocalized = translateFaceDirection(
                            bestMatched.direction,
                            langNow,
                          );
                          const nameWithRel = bestMatched.relationship
                            ? `${bestMatched.name} (${bestMatched.relationship})`
                            : bestMatched.name;
                          const personalized = formatTemplate(
                            getTranslations(langNow).announcements
                              .personDirectionTemplate,
                            { name: nameWithRel, direction: dirLocalized },
                          );
                          setGuidance(personalized);
                        }
                      }
                    })
                    .catch(() => {
                      // Ignore transient face landmarking errors during live loop.
                    })
                    .finally(() => {
                      faceCheckInFlightRef.current = false;
                    });
                }

                // Step, Staircase & Curb Drop-Off Detection (offline Sobel riser heuristic + 4s Gemini terrain watchdog).
                if (stepStairAlertsRef.current) {
                  const infImgData = cameraRef.current?.getInferenceImageData();
                  if (infImgData) {
                    const stepRes = obstacleService.detectStepPattern(infImgData);
                    if (stepRes.stepHazard) {
                      if (!analysis.collisionSteering) {
                        setGuidance(getTranslations(currentLang).radar.stepHazardHud);
                      }
                      if (now - lastStepHapticTsRef.current >= 2500) {
                        lastStepHapticTsRef.current = now;
                        speechService.vibrate(HAPTIC_PATTERNS.STEP_HAZARD);
                      }
                    }
                  }

                  if (
                    typeof navigator !== 'undefined' &&
                    navigator.onLine &&
                    Boolean(resolveApiKey()) &&
                    !terrainWatchdogInFlightRef.current &&
                    now - lastTerrainWatchdogTsRef.current >=
                      RADAR_CONFIG.terrainWatchdogIntervalMs
                  ) {
                    const frameJpeg = cameraRef.current?.captureInferenceJpeg();
                    if (frameJpeg) {
                      lastTerrainWatchdogTsRef.current = now;
                      terrainWatchdogInFlightRef.current = true;
                      void checkWalkingHazards(frameJpeg)
                        .then((token) => {
                          if (cancelled || token === 'CLEAR') return;
                          const langNow = languageRef.current;
                          const trNow = getTranslations(langNow).radar;
                          const warnMsg =
                            token === 'STAIRS_UP'
                              ? trNow.stairsUp
                              : token === 'STAIRS_DOWN'
                                ? trNow.stairsDown
                                : trNow.curbDrop;

                          setGuidance(warnMsg);
                          const alertNow = performance.now();
                          if (
                            alertNow - lastTerrainAlertTsRef.current >=
                            RADAR_CONFIG.terrainCooldownMs
                          ) {
                            lastTerrainAlertTsRef.current = alertNow;
                            speechService.vibrate(HAPTIC_PATTERNS.STEP_HAZARD);
                            speechService.speak(
                              warnMsg,
                              PRIORITY.CRITICAL,
                              langNow,
                              {
                                source: 'COLLISION_ALERT',
                                collisionDirection: token,
                                cooldownMs: RADAR_CONFIG.terrainCooldownMs,
                              },
                            );
                          }
                        })
                        .catch(() => {
                          // Silent resilience for background terrain watchdog.
                        })
                        .finally(() => {
                          terrainWatchdogInFlightRef.current = false;
                        });
                    }
                  }
                }

                if (analysis.alert) {
                  if (soundService.isSonarEnabled()) {
                    soundService.playSpatialSonar(
                      analysis.alert.urgency,
                      analysis.alert.pan,
                    );
                  }
                  if (!analysis.fastApproach) {
                    speechService.vibrate(
                      analysis.alert.urgency === 'CRITICAL'
                        ? HAPTIC_PATTERNS.OBSTACLE_CRITICAL
                        : HAPTIC_PATTERNS.OBSTACLE_WARNING,
                    );
                  }
                }
              }
            } finally {
              isInferenceBusyRef.current = false;
            }
          }

          if (!cancelled && isAppActiveRef.current) {
            rafIdRef.current = requestAnimationFrame(tick);
          } else {
            rafIdRef.current = null;
          }
        };

        resumeRadarLoopRef.current = () => {
          if (
            cancelled ||
            !isAppActiveRef.current ||
            rafIdRef.current !== null
          ) {
            return;
          }
          void obstacleService
            .initialize()
            .then(() => {
              if (
                !cancelled &&
                isAppActiveRef.current &&
                rafIdRef.current === null
              ) {
                rafIdRef.current = requestAnimationFrame(tick);
              }
            })
            .catch(() => {
              // Ignore transient WebGL/WASM re-init errors on resume.
            });
        };

        if (isAppActiveRef.current) {
          rafIdRef.current = requestAnimationFrame(tick);
        }
      } catch (err) {
        if (cancelled) return;
        const activeLang = languageRef.current;
        const tr = getTranslations(activeLang);
        setRadarLoading(false);
        setRadarActive(false);
        const msg = err instanceof Error ? err.message : tr.radar.errorSpeech;
        setRadarError(msg);
        setGuidance(null);
        speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      }
    };

    void startRadar();

    return () => {
      cancelled = true;
      resumeRadarLoopRef.current = null;
      isInferenceBusyRef.current = false;
      if (approachTimeoutId !== null) {
        window.clearTimeout(approachTimeoutId);
      }
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [radarActive]);

  const setRadarState = useCallback((next: boolean) => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setRadarActive(next);
    if (!next) {
      setRadarLoading(false);
      setFastApproachActive(false);
      setSteeringDirection(null);
      speechService.clearCollisionCooldown();
      findTargetRef.current = null;
      latestTargetMatchRef.current = null;
      targetSpottedAnnouncedRef.current = false;
      setFindTarget(null);
      setMatchedTargetId(null);
      setObstacles([]);
      setDetectedFaces([]);
      setLanes(INITIAL_LANES);
      setGuidance(null);
    } else {
      setRadarError(null);
    }
  }, []);

  const handleStartFindObject = useCallback(
    (target: string) => {
      const cleaned = target.trim();
      if (!cleaned) return;
      void speechService.unlockAll();
      speechService.vibrate(HAPTIC_PATTERNS.SCAN);
      findTargetRef.current = cleaned;
      latestTargetMatchRef.current = null;
      targetSpottedAnnouncedRef.current = false;
      lastGeigerPulseTsRef.current = 0;
      setFindTarget(cleaned);
      setMatchedTargetId(null);
      const activeLang = languageRef.current;
      const ftNow = getFeatureTranslations(activeLang);
      setGuidance(
        formatTemplate(ftNow.findObject.searchingStatus, {
          target: translateObjectLabel(cleaned, activeLang),
        }),
      );
      if (!radarActive) {
        setRadarState(true);
      }
    },
    [radarActive, setRadarState],
  );

  const handleStopFindObject = useCallback(() => {
    const activeTarget = findTargetRef.current;
    const activeLang = languageRef.current;
    const ftNow = getFeatureTranslations(activeLang);
    findTargetRef.current = null;
    latestTargetMatchRef.current = null;
    targetSpottedAnnouncedRef.current = false;
    setFindTarget(null);
    setMatchedTargetId(null);
    setGuidance(null);
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    if (activeTarget) {
      const stoppedMsg = formatTemplate(ftNow.findObject.stoppedSpeech, {
        target: translateObjectLabel(activeTarget, activeLang),
      });
      speechService.speak(stoppedMsg, PRIORITY.NORMAL, activeLang, {
        source: 'AI_ASSISTANT',
        replaceNormal: true,
      });
    }
  }, []);

  const handleWhereIsTarget = useCallback(() => {
    const activeTarget = findTargetRef.current;
    const activeLang = languageRef.current;
    const ftNow = getFeatureTranslations(activeLang);
    if (!activeTarget) {
      return;
    }

    const localizedTarget = translateObjectLabel(activeTarget, activeLang);
    const match = latestTargetMatchRef.current;
    const msg = match
      ? formatTemplate(ftNow.findObject.spottedSpeech, {
          target: localizedTarget,
          clock: ftNow.findObject.clock[match.clockKey],
          distance: ftNow.findObject.distance[match.distanceKey],
        })
      : formatTemplate(ftNow.findObject.notVisibleYet, {
          target: localizedTarget,
        });

    speechService.speak(msg, PRIORITY.NORMAL, activeLang, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, []);

  const toggleRadar = useCallback(() => {
    const next = !radarActive;
    setRadarState(next);
    if (isGuidedTouchActive(sightProfileRef.current)) {
      const sp = getFeatureTranslations(languageRef.current).sightProfile;
      speechService.speak(
        next ? sp.touchConfirm.radarOn : sp.touchConfirm.radarOff,
        PRIORITY.NORMAL,
        languageRef.current,
        { source: 'AI_ASSISTANT', replaceNormal: true },
      );
    }
  }, [radarActive, setRadarState]);

  const setSonarState = useCallback((next: boolean) => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setSonarEnabled(next);
    soundService.setSonarEnabled(next);
    if (next) {
      soundService.playSpatialSonar('WARNING', 0);
    }
  }, []);

  const handleToggleSonar = useCallback(() => {
    setSonarState(!sonarEnabled);
  }, [setSonarState, sonarEnabled]);

  const handleToggleAutoTorch = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setAutoTorchEnabled((prev) => {
      const next = !prev;
      cameraRef.current?.setAutoTorch(next);
      return next;
    });
  }, []);

  const handleToggleCollisionVoice = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setCollisionVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        speechService.clearCollisionCooldown();
      }
      return next;
    });
  }, []);

  const handleToggleStepStairAlerts = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setStepStairAlertsEnabled((prev) => !prev);
  }, []);

  const handleSetTorch = useCallback(async (enabled: boolean) => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    await cameraRef.current?.setTorchEnabled(enabled);
  }, []);

  const handleToggleWearable = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setWearableEnabled((prev) => {
      const next = !prev;
      if (next) {
        wearableControlService.setEnabled(true);
        wearableControlService.activateOnGesture();
      }
      return next;
    });
  }, []);

  const handleEmergencyPhoneChange = useCallback((phone: string) => {
    const saved = saveEmergencyPhone(phone);
    setEmergencyPhone(saved);
  }, []);

  const handleSosPrefsChange = useCallback((next: SosPreferences) => {
    const saved = saveSosPreferences(next);
    sosPrefsRef.current = saved;
    setSosPrefs(saved);
  }, []);

  const handleSightProfileChange = useCallback(
    (nextProfile: SightProfile, speakModeChange = false) => {
      const saved = saveSightProfile(nextProfile);
      sightProfileRef.current = saved;
      setSightProfile(saved);
      if (!saved.noSpectaclesMode) {
        setWideViewOverride(false);
      }
      if (speakModeChange) {
        const sp = getFeatureTranslations(languageRef.current).sightProfile;
        speechService.speak(
          saved.noSpectaclesMode
            ? sp.modeOnAnnouncement
            : sp.modeOffAnnouncement,
          PRIORITY.NORMAL,
          languageRef.current,
          { source: 'AI_ASSISTANT', replaceNormal: true },
        );
      }
    },
    [],
  );

  const handleSpeechRateChange = useCallback((rate: number, speakFeedback = false) => {
    void speechService.unlockAll();
    const saved = speechService.setSpeechRate(rate);
    setSpeechRate(saved);
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    if (speakFeedback) {
      const activeLang = languageRef.current;
      const ftNow = getFeatureTranslations(activeLang);
      const msg = formatTemplate(ftNow.announcements.speechRateUpdated, {
        rate: saved,
      });
      speechService.speak(msg, PRIORITY.NORMAL, activeLang, {
        source: 'AI_ASSISTANT',
        rate: saved,
        replaceNormal: true,
      });
    }
  }, []);

  const handleSpeechRateCommand = useCallback(
    (action: 'faster' | 'slower' | 'normal') => {
      if (action === 'normal') {
        handleSpeechRateChange(1.0, true);
        return;
      }
      const currentIdx = SPEECH_RATE_OPTIONS.findIndex(
        (r) => Math.abs(r - speechService.getSpeechRate()) < 0.05,
      );
      const idx = currentIdx >= 0 ? currentIdx : 1;
      const nextIdx =
        action === 'faster'
          ? Math.min(SPEECH_RATE_OPTIONS.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      handleSpeechRateChange(SPEECH_RATE_OPTIONS[nextIdx], true);
    },
    [handleSpeechRateChange],
  );

  const handleToggleNoSpectacles = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    handleSightProfileChange(
      {
        ...sightProfileRef.current,
        noSpectaclesMode: !sightProfileRef.current.noSpectaclesMode,
      },
      true,
    );
  }, [handleSightProfileChange]);

  const handleRadarZoneTap = useCallback(() => {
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
      options?: {
        resetMemory?: boolean;
        allowMemoryFallbackFrame?: boolean;
        requireSharpFrame?: boolean;
        overrideFrame?: string;
        onSuccess?: (frame: string, output: string) => void;
      },
    ) => {
      void speechService.unlockAll();
      const activeLang = languageRef.current;
      const tr = getTranslations(activeLang);
      const ftNow = getFeatureTranslations(activeLang);

      if (isAnalyzingRef.current) {
        speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
        return;
      }

      const activeKey = resolveApiKey();
      if (!activeKey) {
        soundService.playAlert();
        speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
        setCaption({
          title: tr.captions.apiKeyRequiredTitle,
          text: tr.announcements.setApiKeyFirst,
          kind: 'error',
        });
        setApiModalOpen(true);
        return;
      }

      const freshFrame = options?.overrideFrame ?? cameraRef.current?.captureFrame();
      const validMemoryFrame =
        options?.allowMemoryFallbackFrame &&
        lastCapturedImageRef.current &&
        Date.now() - lastCapturedImageRef.current.timestamp <=
          VISUAL_MEMORY_TTL_MS
          ? lastCapturedImageRef.current.image
          : null;

      const frameToUse = freshFrame ?? validMemoryFrame;
      if (!frameToUse) {
        soundService.playAlert();
        speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
        setCaption({
          title: tr.captions.cameraNotReadyTitle,
          text: tr.camera.notReadyFrame,
          kind: 'error',
        });
        return;
      }

      if (options?.requireSharpFrame && !options?.overrideFrame) {
        const quality = cameraRef.current?.analyzeFrameQuality();
        if (quality?.ready && quality.blurryOrDark) {
          soundService.playAlert();
          speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
          const warnMsg = ftNow.announcements.blurryOrDarkFrame;
          setCaption({
            title: tr.captions.cameraNotReadyTitle,
            text: warnMsg,
            kind: 'error',
          });
          speechService.speak(warnMsg, PRIORITY.NORMAL, activeLang, {
            source: 'AI_ASSISTANT',
            replaceNormal: true,
          });
          return;
        }
      }

      if (options?.resetMemory) {
        lastCapturedImageRef.current = {
          image: frameToUse,
          timestamp: Date.now(),
        };
        qaHistoryRef.current = [];
      }

      isAnalyzingRef.current = true;
      setIsAnalyzing(true);
      soundService.playScanStart();
      speechService.vibrate(HAPTIC_PATTERNS.SCAN);
      setCaption({
        title,
        text: loadingMessage,
        kind: 'loading',
      });

      try {
        const output = await executor(frameToUse, activeLang);
        lastResultRef.current = output;
        options?.onSuccess?.(frameToUse, output);
        setScanHistory(
          addScanHistoryEntry({
            mode: title,
            text: output,
            language: activeLang,
          }),
        );
        setCaption({
          title,
          text: output,
          kind: 'result',
        });
        soundService.playSuccess();
        speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
        speechService.speak(output, PRIORITY.NORMAL, activeLang, {
          source: 'AI_ASSISTANT',
          replaceNormal: true,
        });
      } catch (err) {
        const errMessage =
          err instanceof Error ? err.message : 'Unable to analyze camera view.';
        if (errMessage === 'NO_API_KEY') {
          setCaption({
            title: tr.captions.apiKeyRequiredTitle,
            text: tr.announcements.setApiKeyFirst,
            kind: 'error',
          });
          speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
          setApiModalOpen(true);
        } else {
          setCaption({
            title: tr.captions.analysisErrorTitle,
            text: errMessage,
            kind: 'error',
          });
          soundService.playAlert();
          speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
        }
      } finally {
        isAnalyzingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [],
  );

  const handleReadThis = useCallback(() => {
    const activeLang = languageRef.current;
    const tr = getTranslations(activeLang);
    if (isGuidedTouchActive(sightProfileRef.current)) {
      const sp = getFeatureTranslations(activeLang).sightProfile;
      speechService.speak(
        sp.touchConfirm.readThis,
        PRIORITY.NORMAL,
        activeLang,
        { source: 'AI_ASSISTANT', replaceNormal: true },
      );
    }
    void runVisionTask(
      tr.captions.textCurrencyTitle,
      tr.captions.textCurrencyLoading,
      readTextAndCurrency,
      {
        resetMemory: true,
        requireSharpFrame: true,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: tr.actions.readThis },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleDescribeScene = useCallback(() => {
    const activeLang = languageRef.current;
    const tr = getTranslations(activeLang);
    if (isGuidedTouchActive(sightProfileRef.current)) {
      const sp = getFeatureTranslations(activeLang).sightProfile;
      speechService.speak(
        sp.touchConfirm.describe,
        PRIORITY.NORMAL,
        activeLang,
        { source: 'AI_ASSISTANT', replaceNormal: true },
      );
    }
    void runVisionTask(
      tr.captions.sceneTitle,
      tr.captions.sceneLoading,
      describeScene,
      {
        resetMemory: true,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: tr.actions.describe },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleDescribePhoto = useCallback(() => {
    const tr = getTranslations(languageRef.current);
    const ftNow = getFeatureTranslations(languageRef.current);
    const memoryFrame =
      lastCapturedImageRef.current &&
      Date.now() - lastCapturedImageRef.current.timestamp <= VISUAL_MEMORY_TTL_MS
        ? lastCapturedImageRef.current.image
        : undefined;

    void runVisionTask(
      ftNow.modes.galleryDescribeTitle,
      tr.captions.sceneLoading,
      describeScene,
      {
        overrideFrame: memoryFrame,
        resetMemory: !memoryFrame,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: ftNow.modes.galleryDescribeTitle },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleInspectGalleryImage = useCallback(
    (dataUrl: string, mode: 'read' | 'describe' = 'read') => {
      const ftNow = getFeatureTranslations(languageRef.current);
      const isDescribe = mode === 'describe';
      const title = isDescribe
        ? ftNow.modes.galleryDescribeTitle
        : ftNow.modes.galleryReadTitle;

      lastCapturedImageRef.current = {
        image: dataUrl,
        timestamp: Date.now(),
      };
      qaHistoryRef.current = [];

      void runVisionTask(
        title,
        ftNow.modes.galleryLoading,
        isDescribe ? describeScene : readTextAndCurrency,
        {
          overrideFrame: dataUrl,
          resetMemory: true,
          onSuccess: (_frame, output) => {
            qaHistoryRef.current = [
              { role: 'user', text: title },
              { role: 'model', text: output },
            ];
          },
        },
      );
    },
    [runVisionTask],
  );

  const handleMedicineExpiry = useCallback(() => {
    const ft = getFeatureTranslations(languageRef.current);
    void runVisionTask(
      ft.modes.medicineTitle,
      ft.modes.medicineLoading,
      (frame, lang) => checkMedicineAndExpiry(frame, lang, '2026-12-03'),
      {
        resetMemory: true,
        requireSharpFrame: true,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: ft.modes.medicineTitle },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleColorOutfit = useCallback(() => {
    const ft = getFeatureTranslations(languageRef.current);
    void runVisionTask(
      ft.modes.colorTitle,
      ft.modes.colorLoading,
      identifyColorAndOutfit,
      {
        resetMemory: true,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: ft.modes.colorTitle },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleBillReceipt = useCallback(() => {
    const ft = getFeatureTranslations(languageRef.current);
    void runVisionTask(
      ft.modes.receiptTitle,
      ft.modes.receiptLoading,
      summarizeBillReceipt,
      {
        resetMemory: true,
        requireSharpFrame: true,
        onSuccess: (_frame, output) => {
          qaHistoryRef.current = [
            { role: 'user', text: ft.modes.receiptTitle },
            { role: 'model', text: output },
          ];
        },
      },
    );
  }, [runVisionTask]);

  const handleVisualQuestion = useCallback(
    (question: string) => {
      const tr = getTranslations(languageRef.current);
      const memoryWithinTtl =
        lastCapturedImageRef.current &&
        Date.now() - lastCapturedImageRef.current.timestamp <=
          VISUAL_MEMORY_TTL_MS
          ? lastCapturedImageRef.current.image
          : undefined;
      const historySnapshot = qaHistoryRef.current.slice(-4);

      void runVisionTask(
        tr.captions.qaTitle,
        `${tr.captions.qaLoadingPrefix}: "${question}"`,
        (frame, lang) =>
          answerVisualQuestion(frame, question, lang, {
            previousImage: memoryWithinTtl,
            history: historySnapshot,
          }),
        {
          allowMemoryFallbackFrame: true,
          onSuccess: (_frame, output) => {
            qaHistoryRef.current = [
              ...qaHistoryRef.current,
              { role: 'user' as const, text: question },
              { role: 'model' as const, text: output },
            ].slice(-4);
          },
        },
      );
    },
    [runVisionTask],
  );

  const handleWhereAmI = useCallback(async () => {
    void speechService.unlockAll();
    const activeLang = languageRef.current;
    const tr = getTranslations(activeLang);
    const ft = getFeatureTranslations(activeLang);

    if (isAnalyzingRef.current) {
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      return;
    }

    const activeKey = resolveApiKey();
    if (!activeKey) {
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      setCaption({
        title: tr.captions.apiKeyRequiredTitle,
        text: tr.announcements.setApiKeyFirst,
        kind: 'error',
      });
      setApiModalOpen(true);
      return;
    }

    isAnalyzingRef.current = true;
    setIsAnalyzing(true);
    soundService.playScanStart();
    speechService.vibrate(HAPTIC_PATTERNS.SCAN);
    setCaption({
      title: ft.modes.locationTitle,
      text: ft.modes.locationLoading,
      kind: 'loading',
    });

    try {
      const coords = await getCurrentLocation();
      const frame = cameraRef.current?.captureFrame() ?? null;
      const output = await describeLocationWithGps(frame, coords, activeLang);
      lastResultRef.current = output;
      setScanHistory(
        addScanHistoryEntry({
          mode: ft.modes.locationTitle,
          text: output,
          language: activeLang,
        }),
      );
      setCaption({
        title: ft.modes.locationTitle,
        text: output,
        kind: 'result',
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
      speechService.speak(output, PRIORITY.NORMAL, activeLang, {
        source: 'AI_ASSISTANT',
        replaceNormal: true,
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.toLowerCase().includes('location')
          ? ft.announcements.locationUnavailable
          : err instanceof Error
            ? err.message
            : ft.announcements.locationUnavailable;
      setCaption({
        title: ft.modes.locationTitle,
        text: msg,
        kind: 'error',
      });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      speechService.speak(msg, PRIORITY.NORMAL, activeLang, {
        source: 'AI_ASSISTANT',
        replaceNormal: true,
      });
    } finally {
      isAnalyzingRef.current = false;
      setIsAnalyzing(false);
    }
  }, []);

  const handleEmergencySos = useCallback(async () => {
    void speechService.unlockAll();
    const activeLang = languageRef.current;
    const ft = getFeatureTranslations(activeLang);
    const prefs = sosPrefsRef.current;
    const targetPhone = getEmergencyPhone();

    speechService.vibrate(HAPTIC_PATTERNS.FAST_APPROACH);
    setCaption({
      title: ft.modes.sosTitle,
      text: ft.announcements.openingEmergencySms,
      kind: 'error',
    });

    const coords = await getCurrentLocationFast();
    const dispatch = await executeEmergencySosDispatch(
      targetPhone,
      coords,
      prefs,
    );

    const statusParts: string[] = [];
    if (dispatch.smsSent) {
      statusParts.push(ft.sosAutomation.smsSentStatus);
    }
    if (dispatch.callPlaced) {
      statusParts.push(ft.sosAutomation.callPlacedStatus);
    } else if (prefs.autoCall && targetPhone && !dispatch.callPermissionGranted) {
      statusParts.push(ft.sosAutomation.dialerFallbackStatus);
    }
    if (dispatch.whatsappLaunched) {
      statusParts.push(ft.sosAutomation.whatsappLaunchedStatus);
    }

    const spokenSummary =
      statusParts.length > 0
        ? statusParts.join(', ')
        : ft.sosAutomation.dispatchedAnnouncement;

    setCaption({
      title: ft.modes.sosTitle,
      text: `${spokenSummary}. ${dispatch.message}`,
      kind: 'error',
    });
    speechService.speak(spokenSummary, PRIORITY.CRITICAL, activeLang, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, []);

  const handleWhatsappEmergency = useCallback(async () => {
    void speechService.unlockAll();
    const activeLang = languageRef.current;
    const ft = getFeatureTranslations(activeLang);

    speechService.vibrate(HAPTIC_PATTERNS.SCAN);
    const coords = await getCurrentLocationFast();
    const res = await openEmergencyWhatsappDispatch(getEmergencyPhone(), coords);

    const statusText = res.whatsappLaunched
      ? ft.sosAutomation.whatsappLaunchedStatus
      : ft.sosAutomation.whatsappFailedStatus;

    setCaption({
      title: ft.modes.sosTitle,
      text: `${statusText}. ${res.message}`,
      kind: res.whatsappLaunched ? 'result' : 'error',
    });
    speechService.speak(statusText, PRIORITY.CRITICAL, activeLang, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, []);

  const handleRecognizeFaces = useCallback(async () => {
    void speechService.unlockAll();
    const activeLang = languageRef.current;
    const tr = getTranslations(activeLang);
    const ftNow = getFeatureTranslations(activeLang);
    soundService.playScanStart();
    speechService.vibrate(HAPTIC_PATTERNS.SCAN);

    const videoEl = cameraRef.current?.getVideoElement() ?? null;
    if (!videoEl || videoEl.readyState < 2) {
      setCaption({
        title: tr.captions.faceRecTitle,
        text: tr.camera.notReadyPreview,
        kind: 'error',
      });
      speechService.speak(
        tr.camera.notReadyPreview,
        PRIORITY.NORMAL,
        activeLang,
        {
          source: 'AI_ASSISTANT',
          replaceNormal: true,
        },
      );
      return;
    }

    let offlineMatchMsg: string | null = null;
    let instantLocalSpoken = false;
    try {
      const infFrame = cameraRef.current?.getInferenceFrame();
      const faceSource = infFrame?.canvas ?? videoEl;
      const overlays = await detectAndMatchFaces(
        faceSource,
        infFrame?.videoWidth,
        infFrame?.videoHeight,
      );
      setDetectedFaces(overlays);

      const bestMatch = overlays
        .filter((f) => f.matched && f.name)
        .sort((a, b) => b.confidence - a.confidence)[0];

      if (bestMatch?.name) {
        const dirLocalized = translateFaceDirection(
          bestMatch.direction,
          activeLang,
        );
        const nameWithRel = bestMatch.relationship
          ? `${bestMatch.name} (${bestMatch.relationship})`
          : bestMatch.name;
        offlineMatchMsg = formatTemplate(tr.announcements.personDirectionTemplate, {
          name: nameWithRel,
          direction: dirLocalized,
        });

        // Return instant local FaceLandmarker match immediately when confidence >= 0.86.
        if (bestMatch.confidence >= FACE_CONFIG.instantConfidenceThreshold) {
          instantLocalSpoken = true;
          lastResultRef.current = offlineMatchMsg;
          setScanHistory(
            addScanHistoryEntry({
              mode: tr.captions.recognizedPersonTitle,
              text: offlineMatchMsg,
              language: activeLang,
            }),
          );
          setCaption({
            title: tr.captions.recognizedPersonTitle,
            text: offlineMatchMsg,
            kind: 'result',
          });
          soundService.playSuccess();
          speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
          speechService.speak(offlineMatchMsg, PRIORITY.NORMAL, activeLang, {
            source: 'AI_ASSISTANT',
            replaceNormal: true,
          });
        }
      }
    } catch {
      // Continue to Gemini verification if available.
    }

    const canVerifyWithGemini =
      typeof navigator !== 'undefined' &&
      navigator.onLine &&
      Boolean(resolveApiKey()) &&
      savedContactsCountRef.current > 0;

    if (canVerifyWithGemini) {
      const liveFrame = cameraRef.current?.captureFrame();
      if (liveFrame) {
        if (!instantLocalSpoken) {
          setCaption({
            title: tr.captions.faceRecTitle,
            text: offlineMatchMsg ?? ftNow.contactsUpgrade.verifyingOnline,
            kind: 'loading',
          });
        }

        try {
          const geminiText = await identifyPersonWithGemini(liveFrame, activeLang);
          if (geminiText) {
            lastResultRef.current = geminiText;
            setScanHistory(
              addScanHistoryEntry({
                mode: tr.captions.recognizedPersonTitle,
                text: geminiText,
                language: activeLang,
              }),
            );
            setCaption({
              title: tr.captions.recognizedPersonTitle,
              text: geminiText,
              kind: 'result',
            });
            if (!instantLocalSpoken) {
              soundService.playSuccess();
              speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
              speechService.speak(geminiText, PRIORITY.NORMAL, activeLang, {
                source: 'AI_ASSISTANT',
                replaceNormal: true,
              });
            }
            return;
          }
        } catch {
          // Gracefully keep/fall back to offline MediaPipe match if online check fails.
        }
      }
    }

    if (instantLocalSpoken) {
      return;
    }

    if (offlineMatchMsg) {
      lastResultRef.current = offlineMatchMsg;
      setScanHistory(
        addScanHistoryEntry({
          mode: tr.captions.recognizedPersonTitle,
          text: offlineMatchMsg,
          language: activeLang,
        }),
      );
      setCaption({
        title: tr.captions.recognizedPersonTitle,
        text: offlineMatchMsg,
        kind: 'result',
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
      speechService.speak(offlineMatchMsg, PRIORITY.NORMAL, activeLang, {
        source: 'AI_ASSISTANT',
        replaceNormal: true,
      });
      return;
    }

    const msg = tr.announcements.noSavedContactsInFront;
    lastResultRef.current = msg;
    setCaption({
      title: tr.captions.faceRecTitle,
      text: msg,
      kind: 'result',
    });
    soundService.playAlert();
    speechService.speak(msg, PRIORITY.NORMAL, activeLang, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, []);

  const handleRepeatLast = useCallback(() => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    const activeLang = languageRef.current;
    const last = lastResultRef.current || caption?.text;
    if (!last) {
      return;
    }
    soundService.playSuccess();
    speechService.speak(last, PRIORITY.NORMAL, activeLang, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, [caption]);

  const handleReplayScan = useCallback((entry: ScanHistoryEntry) => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    lastResultRef.current = entry.text;
    setCaption({
      title: entry.mode,
      text: entry.text,
      kind: 'result',
    });
    speechService.speak(entry.text, PRIORITY.NORMAL, entry.language, {
      source: 'AI_ASSISTANT',
      replaceNormal: true,
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    setScanHistory(clearScanHistory());
  }, []);

  const handleSwitchCamera = useCallback(async () => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    const info = await cameraRef.current?.switchCamera();
    if (info && info.ready) {
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    }
  }, []);

  const handleSetLanguage = useCallback((nextCode: LanguageCode) => {
    void speechService.unlockAll();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    languageRef.current = nextCode;
    speechService.setLanguage(nextCode);
    setLanguage(nextCode);
    setGuidance(null);
  }, []);

  const handleCycleLanguage = useCallback(() => {
    const currentIdx = SUPPORTED_LANGUAGES.findIndex((l) => l.code === language);
    const nextLang =
      SUPPORTED_LANGUAGES[(currentIdx + 1) % SUPPORTED_LANGUAGES.length];
    handleSetLanguage(nextLang.code);
  }, [handleSetLanguage, language]);

  const handleVoiceAssistant = useCallback(() => {
    void speechService.unlockAll();
    const activeLang = languageRef.current;
    const tr = getTranslations(activeLang);

    if (voiceActive || speechService.isListening()) {
      speechService.stopListening();
      setVoiceActive(false);
      setInterimTranscript('');
      soundService.playAlert();
      return;
    }

    soundService.playListening();
    speechService.vibrate(HAPTIC_PATTERNS.LISTENING);

    if (isGuidedTouchActive(sightProfileRef.current)) {
      const sp = getFeatureTranslations(activeLang).sightProfile;
      speechService.speak(
        sp.touchConfirm.voice,
        PRIORITY.NORMAL,
        activeLang,
        { source: 'AI_ASSISTANT', replaceNormal: true },
      );
    }

    if (!speechService.isSpeechRecognitionSupported()) {
      setCaption({
        title: tr.captions.voiceAssistantTitle,
        text: tr.announcements.voiceUnavailable,
        kind: 'error',
      });
      speechService.speak(
        tr.announcements.voiceUnavailable,
        PRIORITY.NORMAL,
        activeLang,
        {
          source: 'AI_ASSISTANT',
          replaceNormal: true,
        },
      );
      return;
    }

    setInterimTranscript('');
    setVoiceActive(true);
    speechService.startListening({
      lang: activeLang,
      onInterim: (partial) => {
        setInterimTranscript(partial);
      },
      onResult: (transcript) => {
        setVoiceActive(false);
        setInterimTranscript('');
        const intent = parseVoiceIntent(transcript);

        switch (intent.type) {
          case 'READ_TEXT':
            handleReadThis();
            break;
          case 'DESCRIBE_SCENE':
            handleDescribeScene();
            break;
          case 'DESCRIBE_PHOTO':
            handleDescribePhoto();
            break;
          case 'FIND_OBJECT':
            handleStartFindObject(intent.target);
            break;
          case 'FIND_STOP':
            handleStopFindObject();
            break;
          case 'FIND_WHERE_IS_IT':
            handleWhereIsTarget();
            break;
          case 'SET_SPEECH_RATE':
            handleSpeechRateCommand(intent.action);
            break;
          case 'MEDICINE_EXPIRY':
            handleMedicineExpiry();
            break;
          case 'COLOR_OUTFIT':
            handleColorOutfit();
            break;
          case 'BILL_RECEIPT':
            handleBillReceipt();
            break;
          case 'WHERE_AM_I':
            void handleWhereAmI();
            break;
          case 'EMERGENCY_SOS':
            void handleEmergencySos();
            break;
          case 'WHATSAPP_EMERGENCY':
            void handleWhatsappEmergency();
            break;
          case 'RECOGNIZE_FACES':
            void handleRecognizeFaces();
            break;
          case 'TORCH':
            void handleSetTorch(intent.enabled);
            break;
          case 'NO_SPECTACLES':
            handleSightProfileChange(
              {
                ...sightProfileRef.current,
                noSpectaclesMode: intent.enabled,
              },
              true,
            );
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
        setInterimTranscript('');
        soundService.playAlert();
        setCaption({
          title: tr.captions.voiceAssistantTitle,
          text: errMsg,
          kind: 'error',
        });
        speechService.speak(errMsg, PRIORITY.NORMAL, activeLang, {
          source: 'AI_ASSISTANT',
          replaceNormal: true,
        });
      },
      onEnd: () => {
        setVoiceActive(false);
        setInterimTranscript('');
      },
    });
  }, [
    handleBillReceipt,
    handleColorOutfit,
    handleDescribePhoto,
    handleDescribeScene,
    handleEmergencySos,
    handleMedicineExpiry,
    handleReadThis,
    handleRecognizeFaces,
    handleRepeatLast,
    handleSetLanguage,
    handleSetTorch,
    handleSightProfileChange,
    handleSpeechRateCommand,
    handleStartFindObject,
    handleStopFindObject,
    handleSwitchCamera,
    handleVisualQuestion,
    handleWhatsappEmergency,
    handleWhereAmI,
    handleWhereIsTarget,
    setRadarState,
    setSonarState,
    voiceActive,
  ]);

  const anyModalOpen = apiModalOpen || settingsModalOpen || contactsModalOpen;

  // Bind hands-free wearable & Bluetooth shutter / MediaSession controls.
  useEffect(() => {
    return wearableControlService.bind({
      onVoiceAssistant: handleVoiceAssistant,
      onReadThis: handleReadThis,
      onDescribeScene: handleDescribeScene,
      onToggleRadar: toggleRadar,
      isModalOpen: () => anyModalOpen,
    });
  }, [
    anyModalOpen,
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
    speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
  }, []);

  const handleClearApiKey = useCallback(() => {
    clearApiKey();
    setApiKey(resolveApiKey());
    soundService.playAlert();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
  }, []);

  // Global keyboard shortcuts for switch-access and desktop accessibility.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (anyModalOpen) {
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
    anyModalOpen,
    handleDescribeScene,
    handleReadThis,
    handleVoiceAssistant,
    toggleRadar,
  ]);

  const anyCritical =
    fastApproachActive ||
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
    return 'border-white/60 bg-black/85 text-white';
  };

  const radarStatusLabel = isAnalyzing
    ? t.statusBar.analyzing
    : fastApproachActive
      ? f.fastApproach
      : radarError
        ? t.statusBar.radarError
        : radarLoading
          ? t.statusBar.radarLoading
          : radarActive
            ? (guidance ?? t.statusBar.radarReady)
            : t.statusBar.radarOff;

  const cameraDotClass =
    cameraInfo.status === 'READY'
      ? 'bg-[#30D158]'
      : cameraInfo.status === 'ERROR'
        ? 'bg-[#FF3B30]'
        : 'bg-[#FFD60A] animate-pulse';

  const cameraStateShort =
    cameraInfo.status === 'READY'
      ? t.statusBar.camReady
      : cameraInfo.status === 'ERROR'
        ? t.statusBar.camError
        : t.statusBar.camStarting;

  const calibration = computeOpticalCalibration(sightProfile);
  const sharpenK = Number((calibration.edgeSharpenStrength * 0.45).toFixed(3));
  const sightFilterCss =
    sightProfile.noSpectaclesMode && calibration.edgeSharpenStrength > 0
      ? `url(#av-sight-sharpen) contrast(${(1 + calibration.edgeSharpenStrength * 0.14).toFixed(2)})`
      : 'none';
  const rootStyleVars = {
    '--sight-scale': String(calibration.uiScaleFactor),
    '--sight-letter-spacing': `${calibration.letterSpacingEm}em`,
    '--sight-filter': sightFilterCss,
  } as CSSProperties;

  return (
    <main
      data-no-spectacles={sightProfile.noSpectaclesMode ? 'true' : 'false'}
      data-contrast-theme={
        sightProfile.noSpectaclesMode
          ? sightProfile.contrastTheme
          : 'STANDARD_AAA'
      }
      style={rootStyleVars}
      className="relative grid h-[100dvh] w-full grid-rows-[auto_1fr_auto_auto] gap-2 overflow-hidden bg-black p-2.5 text-white"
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
        if (!origin || !touch || anyModalOpen) return;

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
      {/* Hidden SVG Unsharp-Mask Filter for Edge Sharpening */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="av-sight-sharpen">
            <feConvolveMatrix
              order="3"
              preserveAlpha="true"
              kernelMatrix={`0 ${-sharpenK} 0 ${-sharpenK} ${1 + 4 * sharpenK} ${-sharpenK} 0 ${-sharpenK} 0`}
            />
          </filter>
        </defs>
      </svg>

      {/* Screen-reader live region for AI-only spoken updates */}
      <div className="sr-only" role="status" aria-live="assertive">
        {liveAnnouncement}
      </div>

      {/* ROW 1 — Clean 4-Button Top Header */}
      <header className="grid shrink-0 grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={handleCycleLanguage}
          aria-label={t.header.languageAria}
          className="inline-flex min-h-[48px] items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-white bg-black px-1.5 py-1 text-xs font-black leading-tight tracking-wide text-white active:scale-[0.98] sm:gap-1.5 sm:text-sm"
        >
          <Globe
            className="h-3.5 w-3.5 shrink-0 text-[#FFD60A] sm:h-4 sm:w-4"
            aria-hidden="true"
          />
          <span className="truncate">{t.languagePill}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleNoSpectacles}
          aria-pressed={sightProfile.noSpectaclesMode}
          aria-label={
            sightProfile.noSpectaclesMode
              ? f.sightProfile.headerNoSpecsOn
              : f.sightProfile.headerNoSpecsOff
          }
          className={`inline-flex min-h-[48px] items-center justify-center gap-1 overflow-hidden rounded-xl border-2 px-1.5 py-1 text-xs font-black leading-tight tracking-wide active:scale-[0.98] sm:gap-1.5 sm:text-sm ${
            sightProfile.noSpectaclesMode
              ? 'border-[#00E5FF] bg-[#FFD60A] text-black'
              : 'border-white bg-black text-white'
          }`}
        >
          <Eye className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
          <span className="truncate">
            {sightProfile.noSpectaclesMode
              ? f.sightProfile.headerNoSpecsOn
              : f.sightProfile.headerNoSpecsOff}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setApiModalOpen(true)}
          aria-label={
            apiKey ? t.header.apiKeySavedAria : t.header.apiKeySetupAria
          }
          className="inline-flex min-h-[48px] items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-white bg-black px-1.5 py-1 text-xs font-black leading-tight tracking-wide text-white active:scale-[0.98] sm:gap-1.5 sm:text-sm"
        >
          <KeyRound
            className="h-3.5 w-3.5 shrink-0 text-[#FFD60A] sm:h-4 sm:w-4"
            aria-hidden="true"
          />
          <span className="truncate">{t.header.apiKey}</span>
          {apiKey && (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[#30D158]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSettingsModalOpen(true)}
          aria-label={t.header.settingsAria}
          className="inline-flex min-h-[48px] items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-[#FFD60A] bg-black px-1.5 py-1 text-xs font-black leading-tight tracking-wide text-[#FFD60A] active:scale-[0.98] sm:gap-1.5 sm:text-sm"
        >
          <SlidersHorizontal
            className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
            aria-hidden="true"
          />
          <span className="truncate">{t.header.settings}</span>
        </button>
      </header>

      {/* ROW 2 — Expanded Live Camera + Obstacle Radar Zone (~65%+ height) */}
      <section
        aria-label="Obstacle radar and live camera zone"
        onClick={handleRadarZoneTap}
        className={`relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl border-2 bg-black/85 ${
          anyCritical && radarActive
            ? 'border-[#FF3B30]'
            : radarActive
              ? 'border-[#FFD60A]'
              : 'border-white/40'
        }`}
      >
        <div className="absolute inset-0">
          <CameraFeed
            ref={cameraRef}
            radarActive={radarActive}
            isScanning={isAnalyzing}
            autoTorchEnabled={autoTorchEnabled}
            noSpectaclesMode={sightProfile.noSpectaclesMode}
            digitalZoom={calibration.cameraDigitalZoom}
            edgeSharpenStrength={calibration.edgeSharpenStrength}
            wideViewOverride={wideViewOverride}
            findTarget={findTarget}
            matchedTargetId={matchedTargetId}
            steeringDirection={steeringDirection}
            language={language}
            obstacles={obstacles}
            faces={detectedFaces}
            lanes={lanes}
            onCameraChange={setCameraInfo}
            onTorchChange={setTorchOn}
            onVisibilityChange={handleCameraVisibilityChange}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/80"
          />
        </div>

        {/* Status Indicator Bar + Torch Dot + Stop Find + L / C / R Lane Pills */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 pt-2 sm:px-3 sm:pt-2.5">
          <div
            className={`flex min-w-0 items-center gap-1.5 rounded-lg border-2 bg-black/90 px-2 py-1 ${
              findTarget ? 'border-[#00E5FF]' : 'border-[#FFD60A]'
            }`}
          >
            <span
              aria-label={cameraStateShort}
              title={cameraStateShort}
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${cameraDotClass}`}
            />
            {torchOn && (
              <Flashlight
                className="h-3.5 w-3.5 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
            )}
            <span
              className={`truncate text-xs font-black leading-tight tracking-wide sm:text-sm ${
                anyCritical && radarActive
                  ? 'text-[#FF3B30]'
                  : findTarget
                    ? 'text-[#00E5FF]'
                    : isAnalyzing
                      ? 'text-[#30D158]'
                      : 'text-[#FFD60A]'
              }`}
            >
              {radarStatusLabel}
            </span>
          </div>

          <div
            className="flex shrink-0 items-center gap-1"
            role="group"
            aria-label="Spatial lane status"
          >
            {findTarget && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStopFindObject();
                }}
                aria-label={f.findObject.stopFind}
                className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border-2 border-[#00E5FF] bg-black px-2 py-1 text-[11px] font-black text-[#00E5FF] active:scale-95"
              >
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{f.findObject.stopFind}</span>
              </button>
            )}
            {(
              [
                {
                  key: 'LEFT',
                  short: t.radar.laneLeftShort,
                  full: t.radar.laneLeft,
                },
                {
                  key: 'CENTER',
                  short: t.radar.laneCenterShort,
                  full: t.radar.laneCenter,
                },
                {
                  key: 'RIGHT',
                  short: t.radar.laneRightShort,
                  full: t.radar.laneRight,
                },
              ] as const
            ).map(({ key, short, full }) => {
              const status = lanes[key].status;
              const statusWord =
                status === 'CRITICAL'
                  ? t.radar.laneCritical
                  : status === 'WARNING'
                    ? t.radar.laneWarning
                    : t.radar.laneClear;
              return (
                <div
                  key={key}
                  aria-label={`${full}: ${statusWord}`}
                  className={`flex min-w-8 items-center justify-center rounded-lg border-2 px-1.5 py-1 text-xs font-black leading-tight sm:min-w-11 sm:px-2 sm:text-sm ${getLaneBadgeClass(
                    status,
                  )}`}
                >
                  {short}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom of Zone 2: Optional 1x/Zoom Pill + Compact Obstacle Radar Toggle */}
        <div className="relative z-20 flex flex-col items-end gap-1.5 px-2.5 pb-2.5">
          {sightProfile.noSpectaclesMode && calibration.cameraDigitalZoom > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speechService.vibrate(HAPTIC_PATTERNS.TAP);
                setWideViewOverride((prev) => !prev);
              }}
              aria-pressed={!wideViewOverride}
              className="inline-flex min-h-8 items-center gap-1 rounded-xl border-2 border-[#FFD60A] bg-black/90 px-2.5 py-0.5 text-xs font-black text-[#FFD60A] active:scale-95 sight-surface sight-text-pill"
            >
              <ZoomIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {wideViewOverride
                  ? f.sightProfile.wideBadge
                  : formatTemplate(f.sightProfile.zoomBadgeTemplate, {
                      zoom: calibration.cameraDigitalZoom.toFixed(1),
                    })}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleRadar();
            }}
            aria-pressed={radarActive}
            className={`flex h-[48px] w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-4 px-3 text-base font-black leading-tight tracking-wide transition-transform active:scale-[0.98] sm:text-lg ${
              radarActive
                ? anyCritical
                  ? 'border-white bg-[#FF3B30] text-white'
                  : 'border-black bg-[#FFD60A] text-black'
                : 'border-[#FFD60A] bg-black/95 text-[#FFD60A] sight-surface'
            }`}
          >
            <Radar
              className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
              aria-hidden="true"
            />
            <span className="truncate">
              {radarLoading
                ? t.radar.startingButton
                : radarActive
                  ? t.radar.onButton
                  : t.radar.offButton}
            </span>
          </button>
        </div>
      </section>

      {/* ROW 3 — Compact Primary Action Row */}
      <section
        aria-label="Primary vision actions"
        className="grid h-[13dvh] min-h-[74px] max-h-[92px] shrink-0 grid-cols-2 gap-2"
      >
        <button
          type="button"
          onClick={handleReadThis}
          aria-busy={isAnalyzing}
          className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-4 border-[#FFD60A] bg-black px-2 py-1 text-center transition-transform hover:bg-neutral-950 active:scale-[0.98] active:bg-[#FFD60A] active:text-black sight-surface"
        >
          <FileText
            className="h-6 w-6 shrink-0 text-[#FFD60A] sight-accent sm:h-7 sm:w-7"
            aria-hidden="true"
          />
          <span className="max-w-full truncate text-base leading-tight font-black tracking-wide text-[#FFD60A] sight-accent sight-text-sub sm:text-xl">
            {t.actions.readThis}
          </span>
          <span className="max-w-full truncate text-[11px] font-semibold leading-tight text-white sm:text-xs">
            {t.actions.readThisSub}
          </span>
        </button>

        <button
          type="button"
          onClick={handleDescribeScene}
          aria-busy={isAnalyzing}
          className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-4 border-white bg-black px-2 py-1 text-center transition-transform hover:bg-neutral-950 active:scale-[0.98] active:bg-white active:text-black sight-surface"
        >
          <Eye
            className="h-6 w-6 shrink-0 text-white sm:h-7 sm:w-7"
            aria-hidden="true"
          />
          <span className="max-w-full truncate text-base leading-tight font-black tracking-wide text-white sight-text-sub sm:text-xl">
            {t.actions.describe}
          </span>
          <span className="max-w-full truncate text-[11px] font-semibold leading-tight text-[#FFD60A] sight-accent sm:text-xs">
            {t.actions.describeSub}
          </span>
        </button>
      </section>

      {/* ROW 4 — Compact Voice Assistant Bar */}
      <section
        aria-label="Voice assistant control"
        className="h-[10dvh] min-h-[58px] max-h-[72px] shrink-0"
      >
        <button
          type="button"
          onClick={handleVoiceAssistant}
          aria-pressed={voiceActive}
          className={`flex h-full min-h-0 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border-4 px-3 transition-transform active:scale-[0.98] ${
            voiceActive
              ? 'border-white bg-[#FF3B30] text-white'
              : 'border-[#FFD60A] bg-[#FFD60A] text-black sight-voice-bar'
          }`}
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center sm:h-9 sm:w-9">
            {voiceActive && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-white/60"
              />
            )}
            <Mic
              className="relative h-6 w-6 sm:h-7 sm:w-7"
              aria-hidden="true"
            />
          </span>

          <div className="flex min-w-0 flex-col items-start text-left">
            <span className="max-w-full truncate text-base leading-tight font-black tracking-wide sight-text-sub sm:text-xl">
              {voiceActive ? t.actions.listening : t.actions.voiceAssistant}
            </span>
            <span className="line-clamp-1 text-[11px] font-bold leading-tight sm:text-sm">
              {voiceActive
                ? interimTranscript ||
                  formatTemplate(t.actions.listeningSub, {
                    lang: t.languageName,
                  })
                : t.actions.voiceAssistantSub}
            </span>
          </div>
        </button>
      </section>

      {/* Result Caption Banner with Specialized Quick-Action Chips */}
      {caption && (
        <aside
          aria-label={caption.title}
          aria-live="polite"
          className={`fixed right-2.5 bottom-[13dvh] left-2.5 z-30 max-h-[38dvh] overflow-x-hidden overflow-y-auto rounded-2xl border-4 bg-black/95 p-3.5 shadow-2xl sm:p-4 ${
            caption.kind === 'error' ? 'border-[#FF3B30]' : 'border-[#FFD60A]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {caption.kind === 'loading' && (
                <Loader2
                  className="h-5 w-5 animate-spin shrink-0 text-[#FFD60A]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`truncate text-sm font-black tracking-wider sm:text-base ${
                  caption.kind === 'error'
                    ? 'text-[#FF3B30]'
                    : 'text-[#FFD60A]'
                }`}
              >
                {caption.title}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {caption.kind !== 'loading' && (
                <button
                  type="button"
                  onClick={handleRepeatLast}
                  aria-label={t.actions.repeat}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#FFD60A] bg-black px-3 py-1.5 text-sm font-black text-[#FFD60A] active:scale-95"
                >
                  <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.actions.repeat}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCaption(null)}
                aria-label={t.actions.close}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border-2 border-white bg-black px-3 py-1.5 text-sm font-black text-white active:scale-95"
              >
                <X className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.actions.close}</span>
              </button>
            </div>
          </div>

          <p className="mt-2 break-words text-lg leading-snug font-bold text-white">
            {caption.text}
          </p>

          {/* Compact Specialized Assistive Mode Chips */}
          {caption.kind !== 'loading' && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/20 pt-2.5">
              <button
                type="button"
                onClick={handleMedicineExpiry}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-[#FFD60A] bg-black px-3 py-1 text-xs font-black text-[#FFD60A] active:scale-95 sm:text-sm"
              >
                <Pill className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{f.chips.expiry}</span>
              </button>

              <button
                type="button"
                onClick={handleColorOutfit}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-white bg-black px-3 py-1 text-xs font-black text-white active:scale-95 sm:text-sm"
              >
                <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{f.chips.color}</span>
              </button>

              <button
                type="button"
                onClick={handleBillReceipt}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-[#FFD60A] bg-black px-3 py-1 text-xs font-black text-[#FFD60A] active:scale-95 sm:text-sm"
              >
                <ReceiptText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{f.chips.receipt}</span>
              </button>
            </div>
          )}
        </aside>
      )}

      {apiModalOpen && (
        <ApiKeyModal
          language={language}
          initialKey={apiKey}
          onSave={handleSaveApiKey}
          onClear={handleClearApiKey}
          onClose={() => setApiModalOpen(false)}
        />
      )}

      {settingsModalOpen && (
        <SettingsModal
          language={language}
          cameraLabel={cameraInfo.label}
          autoTorchEnabled={autoTorchEnabled}
          collisionVoiceEnabled={collisionVoiceEnabled}
          stepStairAlertsEnabled={stepStairAlertsEnabled}
          sonarEnabled={sonarEnabled}
          wearableEnabled={wearableEnabled}
          savedContactsCount={savedContactsCount}
          emergencyPhone={emergencyPhone}
          sosPrefs={sosPrefs}
          speechRate={speechRate}
          sightProfile={sightProfile}
          activeFindTarget={findTarget}
          scanHistory={scanHistory}
          onSwitchCamera={() => void handleSwitchCamera()}
          onToggleAutoTorch={handleToggleAutoTorch}
          onToggleCollisionVoice={handleToggleCollisionVoice}
          onToggleStepStairAlerts={handleToggleStepStairAlerts}
          onToggleSonar={handleToggleSonar}
          onToggleWearable={handleToggleWearable}
          onEmergencyPhoneChange={handleEmergencyPhoneChange}
          onSosPrefsChange={handleSosPrefsChange}
          onSpeechRateChange={(rate) => handleSpeechRateChange(rate, true)}
          onSightProfileChange={(next) => handleSightProfileChange(next, false)}
          onStartFindObject={handleStartFindObject}
          onStopFindObject={handleStopFindObject}
          onInspectGalleryImage={(dataUrl) =>
            handleInspectGalleryImage(dataUrl, 'read')
          }
          onGalleryError={(errMsg) => {
            soundService.playAlert();
            speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
            setCaption({
              title: t.captions.analysisErrorTitle,
              text: errMsg,
              kind: 'error',
            });
          }}
          onReplayScan={handleReplayScan}
          onClearHistory={handleClearHistory}
          onOpenContacts={() => {
            setSettingsModalOpen(false);
            setContactsModalOpen(true);
          }}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}

      {contactsModalOpen && (
        <ContactsModal
          language={language}
          getVideoElement={() => cameraRef.current?.getVideoElement() ?? null}
          onContactsChange={setSavedContactsCount}
          onClose={() => setContactsModalOpen(false)}
        />
      )}
    </main>
  );
}

export default App;
