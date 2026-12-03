import {
  FilesetResolver,
  ObjectDetector,
  type Detection,
} from '@mediapipe/tasks-vision';
import { RADAR_CONFIG } from '../config/appConfig';

export type Lane = 'LEFT' | 'CENTER' | 'RIGHT';
export type ProximityTier = 'FAR' | 'WARNING' | 'CRITICAL';
export type AlertUrgency = 'WARNING' | 'CRITICAL';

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
  alert: RadarAlertEvent | null;
}

interface ZoneCooldownState {
  lastAlertTime: number;
  lastTier: 'NONE' | AlertUrgency;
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
        // Fall back to CPU delegate when WebGL/GPU delegate is unavailable.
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
  }

  public detectFrame(
    video: HTMLVideoElement,
    nowMs: number = performance.now(),
  ): RadarAnalysisResult {
    const emptyLanes: Record<Lane, LaneSummary> = {
      LEFT: { lane: 'LEFT', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
      CENTER: { lane: 'CENTER', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
      RIGHT: { lane: 'RIGHT', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
    };

    if (
      !this.detector ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return {
        obstacles: [],
        lanes: emptyLanes,
        guidance: 'Path clear',
        alert: null,
      };
    }

    // MediaPipe requires strictly increasing timestamps in VIDEO mode.
    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    const result = this.detector.detectForVideo(video, timestampMs);
    return this.analyzeDetections(
      result.detections,
      video.videoWidth,
      video.videoHeight,
      timestampMs,
    );
  }

  private analyzeDetections(
    detections: Detection[],
    frameWidth: number,
    frameHeight: number,
    nowMs: number,
  ): RadarAnalysisResult {
    const frameArea = frameWidth * frameHeight;
    const obstacles: DetectedObstacle[] = [];

    const lanes: Record<Lane, LaneSummary> = {
      LEFT: { lane: 'LEFT', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
      CENTER: { lane: 'CENTER', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
      RIGHT: { lane: 'RIGHT', status: 'CLEAR', nearestLabel: null, obstacleCount: 0 },
    };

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

      if (IGNORED_SMALL_LABELS.has(rawLabel)) {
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

    // Clear cooldown tier state for lanes that are now unobstructed.
    for (const lane of ['LEFT', 'CENTER', 'RIGHT'] as const) {
      if (lanes[lane].status === 'CLEAR') {
        this.zoneCooldowns[lane].lastTier = 'NONE';
      }
    }

    const leftBlocked = lanes.LEFT.status !== 'CLEAR';
    const centerBlocked = lanes.CENTER.status !== 'CLEAR';
    const rightBlocked = lanes.RIGHT.status !== 'CLEAR';
    const allBlocked = leftBlocked && centerBlocked && rightBlocked;

    if (!allBlocked) {
      this.zoneCooldowns.ALL_BLOCKED.lastTier = 'NONE';
    }

    let guidance = 'Path clear';
    let candidateAlert: RadarAlertEvent | null = null;

    if (allBlocked) {
      const maxUrgency: AlertUrgency =
        lanes.CENTER.status === 'CRITICAL' ||
        lanes.LEFT.status === 'CRITICAL' ||
        lanes.RIGHT.status === 'CRITICAL'
          ? 'CRITICAL'
          : 'WARNING';
      guidance = 'Path blocked ahead, stop';
      candidateAlert = {
        zoneKey: 'ALL_BLOCKED',
        urgency: maxUrgency,
        pan: 0,
        message: 'Path blocked ahead, stop',
        label: lanes.CENTER.nearestLabel ?? 'obstacle',
      };
    } else if (centerBlocked) {
      const centerObstacle = highestObstacleByLane.CENTER!;
      const centerUrgency: AlertUrgency =
        centerObstacle.tier === 'CRITICAL' ? 'CRITICAL' : 'WARNING';

      if (!leftBlocked) {
        guidance = 'Obstacle ahead, step left';
        candidateAlert = {
          zoneKey: 'CENTER',
          urgency: centerUrgency,
          pan: 0,
          message:
            centerUrgency === 'CRITICAL'
              ? `${centerObstacle.label} very close ahead, step left`
              : 'Obstacle ahead, step left',
          label: centerObstacle.label,
        };
      } else if (!rightBlocked) {
        guidance = 'Obstacle ahead, step right';
        candidateAlert = {
          zoneKey: 'CENTER',
          urgency: centerUrgency,
          pan: 0,
          message:
            centerUrgency === 'CRITICAL'
              ? `${centerObstacle.label} very close ahead, step right`
              : 'Obstacle ahead, step right',
          label: centerObstacle.label,
        };
      }
    } else if (leftBlocked || rightBlocked) {
      // Pick the higher-severity side obstacle for spatial awareness.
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
      const sideWord = primarySide.lane === 'LEFT' ? 'left' : 'right';
      guidance = `${primarySide.label} ${primarySide.distanceLabel} on ${sideWord}`;
      candidateAlert = {
        zoneKey: primarySide.lane,
        urgency,
        pan: primarySide.pan,
        message: `${primarySide.label} ${primarySide.distanceLabel} on your ${sideWord}`,
        label: primarySide.label,
      };
    }

    let emittedAlert: RadarAlertEvent | null = null;
    if (candidateAlert && this.shouldTriggerZoneAlert(candidateAlert, nowMs)) {
      emittedAlert = candidateAlert;
    }

    return {
      obstacles,
      lanes,
      guidance,
      alert: emittedAlert,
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
