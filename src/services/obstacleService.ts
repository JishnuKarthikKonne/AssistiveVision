import {
  FilesetResolver,
  ObjectDetector,
  type Detection,
} from '@mediapipe/tasks-vision';
import {
  DEFAULT_LANGUAGE,
  RADAR_CONFIG,
  type LanguageCode,
} from '../config/appConfig';
import {
  formatTemplate,
  getTranslations,
  translateObjectLabel,
} from '../i18n/translations';

export type Lane = 'LEFT' | 'CENTER' | 'RIGHT';
export type ProximityTier = 'FAR' | 'WARNING' | 'CRITICAL';
export type AlertUrgency = 'WARNING' | 'CRITICAL';
export type SteeringDirection = 'LEFT' | 'RIGHT' | 'STOP';
export type ClockDirectionKey = 'ten' | 'eleven' | 'twelve' | 'one' | 'two';
export type TargetDistanceKey = 'armsReach' | 'fewSteps' | 'acrossRoom';

export interface DetectedTargetMatch {
  obstacleId: string;
  label: string;
  centerX: number;
  clockKey: ClockDirectionKey;
  distanceKey: TargetDistanceKey;
  isCentered: boolean;
  areaRatio: number;
}

export interface DetectedObstacle {
  id: string;
  label: string;
  score: number;
  lane: Lane;
  tier: ProximityTier;
  distanceLabel: 'very close' | 'nearby' | 'ahead';
  pan: number;
  areaRatio: number;
  heightRatio: number;
  centerX: number;
  boundingBox: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
}

export interface LaneSummary {
  lane: Lane;
  status: 'CLEAR' | 'WARNING' | 'CRITICAL';
  nearestLabel: string | null;
  obstacleCount: number;
  clearanceScore: number;
}

export interface CollisionSteeringDecision {
  direction: SteeringDirection;
  message: string;
  label: string;
}

export interface StepHazardResult {
  stepHazard: boolean;
  bandCount: number;
  consecutiveFrames: number;
}

export interface RadarAlertEvent {
  zoneKey: Lane | 'ALL_BLOCKED';
  urgency: AlertUrgency;
  pan: number;
  message: string;
  label: string;
}

export interface RadarAnalysisResult {
  obstacles: DetectedObstacle[];
  lanes: Record<Lane, LaneSummary>;
  guidance: string;
  isClear: boolean;
  fastApproach: boolean;
  alert: RadarAlertEvent | null;
  collisionSteering: CollisionSteeringDecision | null;
  targetMatch: DetectedTargetMatch | null;
}

interface ZoneCooldownState {
  lastAlertTime: number;
  lastTier: 'NONE' | AlertUrgency;
}

interface AreaHistorySample {
  timestamp: number;
  areaRatio: number;
}

const IGNORED_SMALL_LABELS = new Set([
  'tie',
  'toothbrush',
  'hair drier',
  'remote',
  'fork',
  'knife',
  'spoon',
]);

const TARGET_SYNONYM_GROUPS: Record<string, readonly string[]> = {
  phone: ['cell phone', 'phone'],
  'cell phone': ['cell phone', 'phone'],
  mobile: ['cell phone', 'phone'],
  smartphone: ['cell phone', 'phone'],
  bag: ['backpack', 'handbag', 'suitcase', 'bag'],
  backpack: ['backpack', 'handbag', 'suitcase', 'bag'],
  handbag: ['handbag', 'backpack', 'suitcase', 'bag'],
  purse: ['handbag', 'backpack', 'bag'],
  suitcase: ['suitcase', 'backpack', 'handbag', 'bag'],
  luggage: ['suitcase', 'backpack', 'bag'],
  table: ['dining table', 'table'],
  desk: ['dining table', 'table'],
  'dining table': ['dining table', 'table'],
  seat: ['chair', 'couch', 'bench'],
  chair: ['chair'],
  sofa: ['couch'],
  couch: ['couch'],
  water: ['bottle'],
  bottle: ['bottle'],
  'water bottle': ['bottle'],
  door: ['door'],
  person: ['person'],
  someone: ['person'],
  laptop: ['laptop'],
  computer: ['laptop', 'tv'],
  mug: ['cup'],
  glass: ['cup'],
  cup: ['cup'],
  glasses: ['glasses'],
  keys: ['remote', 'cell phone'],
};

export function normalizeFindTarget(query: string): string {
  return query
    .toLowerCase()
    .replace(/^(my|the|a|an)\s+/i, '')
    .replace(/[?.!,]+$/g, '')
    .trim();
}

export function matchesTargetQuery(
  rawLabel: string,
  findTarget: string | null | undefined,
): boolean {
  if (!findTarget) return false;
  const cleanTarget = normalizeFindTarget(findTarget);
  if (!cleanTarget) return false;
  const normalizedLabel = rawLabel.trim().toLowerCase();
  const candidates = TARGET_SYNONYM_GROUPS[cleanTarget] ?? [cleanTarget];
  return candidates.some(
    (candidate) =>
      normalizedLabel === candidate ||
      normalizedLabel.includes(candidate) ||
      candidate.includes(normalizedLabel),
  );
}

function classifyClockDirection(centerX: number): ClockDirectionKey {
  if (centerX < 0.2) return 'ten';
  if (centerX < 0.4) return 'eleven';
  if (centerX <= 0.6) return 'twelve';
  if (centerX <= 0.8) return 'one';
  return 'two';
}

function classifyTargetDistance(
  areaRatio: number,
  heightRatio: number,
): TargetDistanceKey {
  if (areaRatio >= 0.16 || heightRatio >= 0.5) return 'armsReach';
  if (areaRatio >= 0.04 || heightRatio >= 0.24) return 'fewSteps';
  return 'acrossRoom';
}

const LANE_PAN: Record<Lane, number> = {
  LEFT: -0.8,
  CENTER: 0,
  RIGHT: 0.8,
};

function classifyLane(centerX: number): Lane {
  if (centerX < 0.34) {
    return 'LEFT';
  }
  if (centerX > 0.66) {
    return 'RIGHT';
  }
  return 'CENTER';
}

function classifyProximity(
  areaRatio: number,
  heightRatio: number,
): ProximityTier {
  if (areaRatio > 0.22 || heightRatio > 0.58) {
    return 'CRITICAL';
  }
  if (areaRatio > 0.06 || heightRatio > 0.32) {
    return 'WARNING';
  }
  return 'FAR';
}

function tierRank(tier: ProximityTier | 'CLEAR' | 'NONE'): number {
  if (tier === 'CRITICAL') return 2;
  if (tier === 'WARNING') return 1;
  return 0;
}

function computeObstacleThreat(
  tier: ProximityTier,
  areaRatio: number,
  heightRatio: number,
): number {
  const areaFactor = Math.min(1, areaRatio / 0.25);
  const heightFactor = Math.min(1, heightRatio / 0.65);
  const raw = Math.max(areaFactor, heightFactor);
  if (tier === 'CRITICAL') return Math.max(0.75, raw);
  if (tier === 'WARNING') return Math.min(0.7, Math.max(0.35, raw));
  return Math.min(0.28, raw * 0.6);
}

function createEmptyLanes(): Record<Lane, LaneSummary> {
  return {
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
}

class ObstacleService {
  private detector: ObjectDetector | null = null;
  private initPromise: Promise<ObjectDetector> | null = null;
  private zoneCooldowns: Record<Lane | 'ALL_BLOCKED', ZoneCooldownState> = {
    LEFT: { lastAlertTime: 0, lastTier: 'NONE' },
    CENTER: { lastAlertTime: 0, lastTier: 'NONE' },
    RIGHT: { lastAlertTime: 0, lastTier: 'NONE' },
    ALL_BLOCKED: { lastAlertTime: 0, lastTier: 'NONE' },
  };
  private lastVideoTimeMs = -1;
  private areaHistory = new Map<string, AreaHistorySample[]>();
  private lastFastApproachTimeMs = 0;
  private consecutiveStepFrames = 0;

  public async initialize(): Promise<ObjectDetector> {
    if (this.detector) {
      return this.detector;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        RADAR_CONFIG.wasmPath,
      );

      try {
        const gpuDetector = await ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: RADAR_CONFIG.modelPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          scoreThreshold: RADAR_CONFIG.scoreThreshold,
          maxResults: RADAR_CONFIG.maxResults,
        });
        this.detector = gpuDetector;
        return gpuDetector;
      } catch {
        const cpuDetector = await ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: RADAR_CONFIG.modelPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          scoreThreshold: RADAR_CONFIG.scoreThreshold,
          maxResults: RADAR_CONFIG.maxResults,
        });
        this.detector = cpuDetector;
        return cpuDetector;
      }
    })();

    try {
      return await this.initPromise;
    } catch (error) {
      this.initPromise = null;
      throw error;
    }
  }

  public isReady(): boolean {
    return this.detector !== null;
  }

  public resetCooldowns(): void {
    this.zoneCooldowns = {
      LEFT: { lastAlertTime: 0, lastTier: 'NONE' },
      CENTER: { lastAlertTime: 0, lastTier: 'NONE' },
      RIGHT: { lastAlertTime: 0, lastTier: 'NONE' },
      ALL_BLOCKED: { lastAlertTime: 0, lastTier: 'NONE' },
    };
    this.lastVideoTimeMs = -1;
    this.areaHistory.clear();
    this.lastFastApproachTimeMs = 0;
    this.consecutiveStepFrames = 0;
  }

  public detectFrame(
    video: HTMLVideoElement,
    nowMs: number = performance.now(),
    language: LanguageCode = DEFAULT_LANGUAGE,
    findTarget: string | null = null,
  ): RadarAnalysisResult {
    const emptyLanes = createEmptyLanes();
    const t = getTranslations(language).radar;

    if (
      !this.detector ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return {
        obstacles: [],
        lanes: emptyLanes,
        guidance: t.pathClear,
        isClear: true,
        fastApproach: false,
        alert: null,
        collisionSteering: null,
        targetMatch: null,
      };
    }

    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    try {
      const result = this.detector.detectForVideo(video, timestampMs);
      return this.analyzeDetections(
        result.detections,
        video.videoWidth,
        video.videoHeight,
        timestampMs,
        language,
        findTarget,
      );
    } catch {
      return {
        obstacles: [],
        lanes: emptyLanes,
        guidance: t.pathClear,
        isClear: true,
        fastApproach: false,
        alert: null,
        collisionSteering: null,
        targetMatch: null,
      };
    }
  }

  public detectFromCanvas(
    canvas: HTMLCanvasElement,
    videoWidth: number,
    videoHeight: number,
    nowMs: number = performance.now(),
    language: LanguageCode = DEFAULT_LANGUAGE,
    findTarget: string | null = null,
  ): RadarAnalysisResult {
    const emptyLanes = createEmptyLanes();
    const t = getTranslations(language).radar;

    if (
      !this.detector ||
      canvas.width <= 0 ||
      canvas.height <= 0 ||
      videoWidth <= 0 ||
      videoHeight <= 0
    ) {
      return {
        obstacles: [],
        lanes: emptyLanes,
        guidance: t.pathClear,
        isClear: true,
        fastApproach: false,
        alert: null,
        collisionSteering: null,
        targetMatch: null,
      };
    }

    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    try {
      const result = this.detector.detectForVideo(canvas, timestampMs);
      const scaleX = videoWidth / canvas.width;
      const scaleY = videoHeight / canvas.height;
      const scaledDetections: Detection[] = result.detections.map((det) =>
        det.boundingBox
          ? {
              ...det,
              boundingBox: {
                ...det.boundingBox,
                originX: det.boundingBox.originX * scaleX,
                originY: det.boundingBox.originY * scaleY,
                width: det.boundingBox.width * scaleX,
                height: det.boundingBox.height * scaleY,
              },
            }
          : det,
      );

      return this.analyzeDetections(
        scaledDetections,
        videoWidth,
        videoHeight,
        timestampMs,
        language,
        findTarget,
      );
    } catch {
      return {
        obstacles: [],
        lanes: emptyLanes,
        guidance: t.pathClear,
        isClear: true,
        fastApproach: false,
        alert: null,
        collisionSteering: null,
        targetMatch: null,
      };
    }
  }

  public analyzeDetections(
    detections: Detection[],
    frameWidth: number,
    frameHeight: number,
    nowMs: number,
    language: LanguageCode,
    findTarget: string | null = null,
  ): RadarAnalysisResult {
    const t = getTranslations(language).radar;
    const frameArea = frameWidth * frameHeight;
    const obstacles: DetectedObstacle[] = [];
    const lanes = createEmptyLanes();
    const maxThreatByLane: Record<Lane, number> = { LEFT: 0, CENTER: 0, RIGHT: 0 };
    const totalCountByLane: Record<Lane, number> = { LEFT: 0, CENTER: 0, RIGHT: 0 };

    const highestObstacleByLane: Record<Lane, DetectedObstacle | null> = {
      LEFT: null,
      CENTER: null,
      RIGHT: null,
    };

    detections.forEach((det, idx) => {
      if (!det.boundingBox || det.categories.length === 0) {
        return;
      }

      const category = det.categories[0];
      const rawLabel = (
        category.categoryName ||
        category.displayName ||
        'obstacle'
      )
        .trim()
        .toLowerCase();

      const isTargetMatch = matchesTargetQuery(rawLabel, findTarget);
      if (IGNORED_SMALL_LABELS.has(rawLabel) && !isTargetMatch) {
        return;
      }

      const { originX, originY, width, height } = det.boundingBox;
      const centerX = Math.max(
        0,
        Math.min(1, (originX + width / 2) / frameWidth),
      );
      const areaRatio = Math.max(0, (width * height) / frameArea);
      const heightRatio = Math.max(0, height / frameHeight);
      const lane = classifyLane(centerX);
      const tier = classifyProximity(areaRatio, heightRatio);

      const obstacle: DetectedObstacle = {
        id: `${rawLabel}-${idx}-${Math.round(originX)}`,
        label: rawLabel,
        score: category.score,
        lane,
        tier,
        distanceLabel:
          tier === 'CRITICAL'
            ? 'very close'
            : tier === 'WARNING'
              ? 'nearby'
              : 'ahead',
        pan: LANE_PAN[lane],
        areaRatio,
        heightRatio,
        centerX,
        boundingBox: { originX, originY, width, height },
      };

      obstacles.push(obstacle);
      totalCountByLane[lane] += 1;
      const threat = computeObstacleThreat(tier, areaRatio, heightRatio);
      if (threat > maxThreatByLane[lane]) {
        maxThreatByLane[lane] = threat;
      }

      // Track 500ms sliding area history per ${category}_${lane} for fast-approach hazard detection.
      const historyKey = `${rawLabel}_${lane}`;
      const existingSamples = this.areaHistory.get(historyKey) ?? [];
      const windowSamples = existingSamples.filter(
        (s) => nowMs - s.timestamp <= RADAR_CONFIG.approachWindowMs,
      );
      windowSamples.push({ timestamp: nowMs, areaRatio });
      this.areaHistory.set(historyKey, windowSamples);

      if (tier === 'WARNING' || tier === 'CRITICAL') {
        lanes[lane].obstacleCount += 1;
        if (tierRank(tier) > tierRank(lanes[lane].status)) {
          lanes[lane].status = tier;
          lanes[lane].nearestLabel = rawLabel;
        }

        const existing = highestObstacleByLane[lane];
        if (
          !existing ||
          tierRank(tier) > tierRank(existing.tier) ||
          (tierRank(tier) === tierRank(existing.tier) &&
            areaRatio > existing.areaRatio)
        ) {
          highestObstacleByLane[lane] = obstacle;
        }
      }
    });

    for (const lane of ['LEFT', 'CENTER', 'RIGHT'] as const) {
      if (lanes[lane].status === 'CLEAR') {
        this.zoneCooldowns[lane].lastTier = 'NONE';
      }
      const extraPenalty = Math.max(0, totalCountByLane[lane] - 1) * 0.08;
      lanes[lane].clearanceScore = Number(
        Math.max(0, Math.min(1, 1 - maxThreatByLane[lane] - extraPenalty)).toFixed(
          3,
        ),
      );
    }

    const leftBlocked = lanes.LEFT.status !== 'CLEAR';
    const centerBlocked = lanes.CENTER.status !== 'CLEAR';
    const rightBlocked = lanes.RIGHT.status !== 'CLEAR';
    const allBlocked = leftBlocked && centerBlocked && rightBlocked;

    if (!allBlocked) {
      this.zoneCooldowns.ALL_BLOCKED.lastTier = 'NONE';
    }

    let guidance = t.pathClear;
    let isClear = true;
    let candidateAlert: RadarAlertEvent | null = null;

    if (allBlocked) {
      isClear = false;
      const maxUrgency: AlertUrgency =
        lanes.CENTER.status === 'CRITICAL' ||
        lanes.LEFT.status === 'CRITICAL' ||
        lanes.RIGHT.status === 'CRITICAL'
          ? 'CRITICAL'
          : 'WARNING';
      guidance = t.stopBlocked;
      candidateAlert = {
        zoneKey: 'ALL_BLOCKED',
        urgency: maxUrgency,
        pan: 0,
        message: t.stopBlocked,
        label: lanes.CENTER.nearestLabel ?? 'obstacle',
      };
    } else if (centerBlocked) {
      isClear = false;
      const centerObstacle = highestObstacleByLane.CENTER!;
      const centerUrgency: AlertUrgency =
        centerObstacle.tier === 'CRITICAL' ? 'CRITICAL' : 'WARNING';
      const localizedObj = translateObjectLabel(centerObstacle.label, language);

      if (!leftBlocked) {
        guidance = t.stepLeft;
        candidateAlert = {
          zoneKey: 'CENTER',
          urgency: centerUrgency,
          pan: 0,
          message:
            centerUrgency === 'CRITICAL'
              ? formatTemplate(t.veryCloseAheadLeft, { object: localizedObj })
              : t.stepLeft,
          label: centerObstacle.label,
        };
      } else if (!rightBlocked) {
        guidance = t.stepRight;
        candidateAlert = {
          zoneKey: 'CENTER',
          urgency: centerUrgency,
          pan: 0,
          message:
            centerUrgency === 'CRITICAL'
              ? formatTemplate(t.veryCloseAheadRight, { object: localizedObj })
              : t.stepRight,
          label: centerObstacle.label,
        };
      }
    } else if (leftBlocked || rightBlocked) {
      isClear = false;
      const leftObs = highestObstacleByLane.LEFT;
      const rightObs = highestObstacleByLane.RIGHT;
      const primarySide =
        leftObs && rightObs
          ? tierRank(leftObs.tier) >= tierRank(rightObs.tier)
            ? leftObs
            : rightObs
          : (leftObs ?? rightObs)!;

      const urgency: AlertUrgency =
        primarySide.tier === 'CRITICAL' ? 'CRITICAL' : 'WARNING';
      const localizedObj = translateObjectLabel(primarySide.label, language);
      const proximityText =
        primarySide.tier === 'CRITICAL' ? t.veryClose : t.nearby;
      const directionText =
        primarySide.lane === 'LEFT' ? t.onYourLeft : t.onYourRight;
      const localizedAlert = formatTemplate(t.sideAlertTemplate, {
        object: localizedObj,
        proximity: proximityText,
        direction: directionText,
      });

      guidance = localizedAlert;
      candidateAlert = {
        zoneKey: primarySide.lane,
        urgency,
        pan: primarySide.pan,
        message: localizedAlert,
        label: primarySide.label,
      };
    }

    let emittedAlert: RadarAlertEvent | null = null;
    if (candidateAlert && this.shouldTriggerZoneAlert(candidateAlert, nowMs)) {
      emittedAlert = candidateAlert;
    }

    let fastApproach = false;
    let fastApproachObstacle: DetectedObstacle | null = null;
    for (const obs of obstacles) {
      if (obs.areaRatio < RADAR_CONFIG.approachMinArea) continue;
      const historyKey = `${obs.label}_${obs.lane}`;
      const samples = this.areaHistory.get(historyKey) ?? [];
      for (const sample of samples) {
        if (
          nowMs - sample.timestamp <= RADAR_CONFIG.approachWindowMs &&
          sample.areaRatio > 0 &&
          obs.areaRatio >= sample.areaRatio * RADAR_CONFIG.approachMinExpansionRatio
        ) {
          if (!fastApproachObstacle || obs.areaRatio > fastApproachObstacle.areaRatio) {
            fastApproachObstacle = obs;
          }
          if (nowMs - this.lastFastApproachTimeMs >= 900) {
            this.lastFastApproachTimeMs = nowMs;
            fastApproach = true;
          }
          break;
        }
      }
    }

    // Automatic pre-collision steering: ONLY when CRITICAL or FAST_APPROACH is in walking path
    // (CENTER lane or blocking >= 2 lanes). Keep distant/moderate WARNING obstacles silent.
    let collisionSteering: CollisionSteeringDecision | null = null;
    const blockedCount =
      (leftBlocked ? 1 : 0) + (centerBlocked ? 1 : 0) + (rightBlocked ? 1 : 0);
    const anyCritical =
      lanes.LEFT.status === 'CRITICAL' ||
      lanes.CENTER.status === 'CRITICAL' ||
      lanes.RIGHT.status === 'CRITICAL';
    const centerImminent =
      lanes.CENTER.status === 'CRITICAL' ||
      fastApproachObstacle?.lane === 'CENTER';
    const multiLaneImminent =
      blockedCount >= 2 && (anyCritical || fastApproachObstacle !== null);

    if (centerImminent || multiLaneImminent) {
      const primaryImminent =
        fastApproachObstacle ??
        highestObstacleByLane.CENTER ??
        highestObstacleByLane.LEFT ??
        highestObstacleByLane.RIGHT;
      const primaryLabel = primaryImminent?.label ?? 'obstacle';
      const localizedObj = translateObjectLabel(primaryLabel, language);

      if (allBlocked) {
        collisionSteering = {
          direction: 'STOP',
          message: t.stopBlocked,
          label: primaryLabel,
        };
      } else if (
        lanes.LEFT.clearanceScore > lanes.RIGHT.clearanceScore &&
        lanes.LEFT.status !== 'CRITICAL'
      ) {
        collisionSteering = {
          direction: 'LEFT',
          message: formatTemplate(t.veryCloseAheadLeft, {
            object: localizedObj,
          }),
          label: primaryLabel,
        };
      } else if (
        lanes.RIGHT.clearanceScore > lanes.LEFT.clearanceScore &&
        lanes.RIGHT.status !== 'CRITICAL'
      ) {
        collisionSteering = {
          direction: 'RIGHT',
          message: formatTemplate(t.veryCloseAheadRight, {
            object: localizedObj,
          }),
          label: primaryLabel,
        };
      } else if (lanes.LEFT.status !== 'CRITICAL') {
        collisionSteering = {
          direction: 'LEFT',
          message: formatTemplate(t.veryCloseAheadLeft, {
            object: localizedObj,
          }),
          label: primaryLabel,
        };
      } else if (lanes.RIGHT.status !== 'CRITICAL') {
        collisionSteering = {
          direction: 'RIGHT',
          message: formatTemplate(t.veryCloseAheadRight, {
            object: localizedObj,
          }),
          label: primaryLabel,
        };
      } else {
        collisionSteering = {
          direction: 'STOP',
          message: t.stopBlocked,
          label: primaryLabel,
        };
      }
    }

    let targetMatch: DetectedTargetMatch | null = null;
    if (findTarget) {
      const candidates = obstacles
        .filter((obs) => matchesTargetQuery(obs.label, findTarget))
        .sort((a, b) => b.areaRatio - a.areaRatio || b.score - a.score);
      const best = candidates[0];
      if (best) {
        targetMatch = {
          obstacleId: best.id,
          label: best.label,
          centerX: best.centerX,
          clockKey: classifyClockDirection(best.centerX),
          distanceKey: classifyTargetDistance(best.areaRatio, best.heightRatio),
          isCentered: best.centerX >= 0.38 && best.centerX <= 0.62,
          areaRatio: best.areaRatio,
        };
      }
    }

    return {
      obstacles,
      lanes,
      guidance,
      isClear,
      fastApproach,
      alert: emittedAlert,
      collisionSteering,
      targetMatch,
    };
  }

  private shouldTriggerZoneAlert(
    alert: RadarAlertEvent,
    nowMs: number,
  ): boolean {
    const state = this.zoneCooldowns[alert.zoneKey];
    const cooldownElapsed =
      state.lastAlertTime === 0 ||
      nowMs - state.lastAlertTime >= RADAR_CONFIG.zoneCooldownMs;
    const escalatedToCritical =
      alert.urgency === 'CRITICAL' && state.lastTier !== 'CRITICAL';

    if (cooldownElapsed || escalatedToCritical) {
      state.lastAlertTime = nowMs;
      state.lastTier = alert.urgency;
      return true;
    }

    return false;
  }

  /**
   * Offline Parallel-Riser Step Heuristic operating on the bottom 40% center walking lane
   * of the 320x240 offscreen canvas using horizontal Sobel edge gradients across scanlines.
   */
  public detectStepPattern(imageData: ImageData): StepHazardResult {
    const { width, height, data } = imageData;
    if (width < 48 || height < 48) {
      this.consecutiveStepFrames = 0;
      return { stepHazard: false, bandCount: 0, consecutiveFrames: 0 };
    }

    const startY = Math.max(1, Math.floor(height * 0.6));
    const endY = height - 2;
    const startX = Math.max(1, Math.floor(width * 0.34));
    const endX = Math.min(width - 2, Math.ceil(width * 0.66));
    const laneSpan = endX - startX + 1;
    if (laneSpan < 16 || endY - startY < 16) {
      this.consecutiveStepFrames = 0;
      return { stepHazard: false, bandCount: 0, consecutiveFrames: 0 };
    }

    const lumaAt = (x: number, y: number): number => {
      const idx = (y * width + x) * 4;
      return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    };

    const edgeRows: number[] = [];
    for (let y = startY; y <= endY; y += 1) {
      let strongCols = 0;
      let gySum = 0;

      for (let x = startX; x <= endX; x += 1) {
        // Horizontal-edge Sobel kernel (vertical luminance gradient across scanlines)
        const gy = Math.abs(
          -lumaAt(x - 1, y - 1) -
            2 * lumaAt(x, y - 1) -
            lumaAt(x + 1, y - 1) +
            lumaAt(x - 1, y + 1) +
            2 * lumaAt(x, y + 1) +
            lumaAt(x + 1, y + 1),
        );
        gySum += gy;
        if (gy >= 64) {
          strongCols += 1;
        }
      }

      const strongRatio = strongCols / laneSpan;
      const meanGy = gySum / laneSpan;
      if (strongRatio >= 0.34 && meanGy >= 36) {
        edgeRows.push(y);
      }
    }

    // Group contiguous scanlines into discrete horizontal edge bands.
    const bandCenters: number[] = [];
    if (edgeRows.length > 0) {
      let bandStart = edgeRows[0];
      let bandEnd = edgeRows[0];
      for (let i = 1; i < edgeRows.length; i += 1) {
        if (edgeRows[i] - bandEnd <= 2) {
          bandEnd = edgeRows[i];
        } else {
          bandCenters.push((bandStart + bandEnd) / 2);
          bandStart = edgeRows[i];
          bandEnd = edgeRows[i];
        }
      }
      bandCenters.push((bandStart + bandEnd) / 2);
    }

    let evenlySpacedMatched = false;
    if (bandCenters.length >= 4) {
      const gaps: number[] = [];
      for (let i = 1; i < bandCenters.length; i += 1) {
        const g = bandCenters[i] - bandCenters[i - 1];
        if (g >= 4) {
          gaps.push(g);
        }
      }

      if (gaps.length >= 3) {
        const sorted = [...gaps].sort((a, b) => a - b);
        const medianGap = sorted[Math.floor(sorted.length / 2)];
        const minOk = medianGap * 0.45;
        const maxOk = medianGap * 1.85;
        const alignedCount = gaps.filter((g) => g >= minOk && g <= maxOk).length;
        if (alignedCount >= 3 && medianGap >= 4) {
          evenlySpacedMatched = true;
        }
      }
    }

    if (evenlySpacedMatched) {
      this.consecutiveStepFrames += 1;
    } else {
      this.consecutiveStepFrames = 0;
    }

    return {
      stepHazard: this.consecutiveStepFrames >= 3,
      bandCount: bandCenters.length,
      consecutiveFrames: this.consecutiveStepFrames,
    };
  }

  public dispose(): void {
    if (this.detector) {
      try {
        this.detector.close();
      } catch {
        // Ignore detector close errors.
      }
      this.detector = null;
    }
    this.initPromise = null;
    this.resetCooldowns();
  }
}

export const obstacleService = new ObstacleService();
