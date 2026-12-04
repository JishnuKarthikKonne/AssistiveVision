import {
  FaceDetector,
  FaceLandmarker,
  FilesetResolver,
  type Detection,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { FACE_CONFIG, RADAR_CONFIG } from '../config/appConfig';
import {
  ANGLE_LABELS,
  deleteContact as deleteDbContact,
  exportContactsBackup,
  getAllContacts,
  importContactsBackup as importDbContactsBackup,
  MAX_CONTACT_SAMPLES,
  saveContact,
  type ContactSample,
  type SavedContactRecord,
} from './contactDbService';

export type FaceDirection =
  | 'on your left'
  | 'directly ahead'
  | 'on your right';

export type SavedContact = SavedContactRecord;
export type { ContactSample };

export interface RecognizedFaceResult {
  name: string;
  relationship: string;
  direction: FaceDirection;
  confidence: number;
}

export interface DetectedFaceOverlay {
  id: string;
  boundingBox: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
  matched: boolean;
  name?: string;
  relationship?: string;
  confidence: number;
  direction: FaceDirection;
}

const PATCH_GRID = 4; // 4x4 grid * 4 channels = 64-D fallback descriptor for FaceDetector
const PHOTO_MAX_DIM = 320;
const PHOTO_JPEG_QUALITY = 0.85;

// Canonical neutral population baselines & scales for the 32-D facial geometry vector
// so personal structural proportions separate cleanly in [-1, 1] cosine space.
const FACE_GEOMETRY_BASELINES: readonly number[] = [
  0.34, // 01 interOcular / faceHeight
  0.31, // 02 leftEyeWidth / eyeScale
  0.31, // 03 rightEyeWidth / eyeScale
  0.11, // 04 leftEyeOpenness / eyeScale
  0.11, // 05 rightEyeOpenness / eyeScale
  0.54, // 06 innerCanthalDist / eyeScale
  1.45, // 07 outerCanthalDist / eyeScale
  0.22, // 08 eyeMid to noseBridge / eyeScale
  0.71, // 09 eyeMid to noseTip / eyeScale
  0.54, // 10 noseBridge to noseTip / eyeScale
  0.93, // 11 noseBase to chin / eyeScale
  1.10, // 12 noseTip to chin / eyeScale
  0.46, // 13 noseWidth / eyeScale
  2.05, // 14 cheekWidthUpper (temples) / eyeScale
  1.88, // 15 cheekWidthMid / eyeScale
  1.46, // 16 jawWidthLower / eyeScale
  1.29, // 17 cheekToJawRatio
  2.05, // 18 cheekToEyeRatio
  0.79, // 19 mouthWidth / eyeScale
  0.60, // 20 mouthLower to chin / eyeScale
  0.23, // 21 noseBase to upperLip / eyeScale
  0.22, // 22 lipHeight / eyeScale
  0.80, // 23 forehead to eyeMid / eyeScale
  2.65, // 24 forehead to chin / eyeScale
  -0.38, // 25 left jaw contour angle cosine
  -0.38, // 26 right jaw contour angle cosine
  -0.36, // 27 chin angle cosine
  -0.88, // 28 eyeMid-noseTip-chin angle cosine
  0.82, // 29 nasal bridge pitch dot
  1.05, // 30 left cheek to noseTip depth ratio / eyeScale
  1.05, // 31 right cheek to noseTip depth ratio / eyeScale
  1.00, // 32 bilateral symmetry ratio
];

const FACE_GEOMETRY_SCALES: readonly number[] = [
  0.06, 0.05, 0.05, 0.04, 0.04, 0.09, 0.14, 0.06,
  0.12, 0.10, 0.14, 0.15, 0.08, 0.22, 0.20, 0.20,
  0.16, 0.22, 0.12, 0.10, 0.06, 0.06, 0.14, 0.28,
  0.18, 0.18, 0.18, 0.12, 0.12, 0.16, 0.16, 0.10,
];

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function classifyFaceDirection(centerX: number): FaceDirection {
  if (centerX < 0.34) {
    return 'on your left';
  }
  if (centerX > 0.66) {
    return 'on your right';
  }
  return 'directly ahead';
}

function zNormalize(values: number[]): number[] {
  const n = values.length;
  if (n === 0) return [];
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    sum += values[i];
  }
  const mean = sum / n;
  let sqSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = values[i] - mean;
    sqSum += diff * diff;
  }
  const std = Math.sqrt(sqSum / n) || 1;
  return values.map((v) => (v - mean) / std);
}

function l2Normalize(vec: number[]): number[] {
  let normSq = 0;
  for (let i = 0; i < vec.length; i += 1) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function toIsoPoint(
  lm: NormalizedLandmark,
  aspectRatio: number,
): Vec3 {
  return {
    x: lm.x * aspectRatio,
    y: lm.y,
    z: (lm.z ?? 0) * aspectRatio,
  };
}

function midPoint(a: Vec3, b: Vec3): Vec3 {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  };
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function angleCos3(a: Vec3, vertex: Vec3, c: Vec3): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v1z = a.z - vertex.z;
  const v2x = c.x - vertex.x;
  const v2y = c.y - vertex.y;
  const v2z = c.z - vertex.z;
  const n1 = Math.hypot(v1x, v1y, v1z);
  const n2 = Math.hypot(v2x, v2y, v2z);
  if (n1 < 1e-6 || n2 < 1e-6) return 0;
  return Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y + v1z * v2z) / (n1 * n2)));
}

function computeBoundingBoxFromLandmarks(
  landmarks: NormalizedLandmark[],
  frameWidth: number,
  frameHeight: number,
): { originX: number; originY: number; width: number; height: number } {
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (let i = 0; i < landmarks.length; i += 1) {
    const lm = landmarks[i];
    if (lm.x < minX) minX = lm.x;
    if (lm.x > maxX) maxX = lm.x;
    if (lm.y < minY) minY = lm.y;
    if (lm.y > maxY) maxY = lm.y;
  }

  const rawW = Math.max(0.01, maxX - minX);
  const rawH = Math.max(0.01, maxY - minY);
  const padX = rawW * 0.08;
  const padY = rawH * 0.08;

  const left = Math.max(0, minX - padX) * frameWidth;
  const top = Math.max(0, minY - padY) * frameHeight;
  const right = Math.min(1, maxX + padX) * frameWidth;
  const bottom = Math.min(1, maxY + padY) * frameHeight;

  return {
    originX: left,
    originY: top,
    width: Math.max(4, right - left),
    height: Math.max(4, bottom - top),
  };
}

/**
 * Extracts a pose-invariant 32-value L2-normalized facial geometry descriptor
 * from MediaPipe 478 3D face landmarks using isotropic eye-center normalization.
 */
function extractLandmarkDescriptor(
  landmarks: NormalizedLandmark[],
  srcWidth: number,
  srcHeight: number,
): number[] | null {
  if (landmarks.length < 468 || srcWidth <= 0 || srcHeight <= 0) {
    return null;
  }

  const aspect = srcWidth / srcHeight;
  const pt = (idx: number): Vec3 => toIsoPoint(landmarks[idx], aspect);

  const leftEyeOuter = pt(263);
  const leftEyeInner = pt(362);
  const rightEyeOuter = pt(33);
  const rightEyeInner = pt(133);

  const leftEyeCenter = midPoint(leftEyeOuter, leftEyeInner);
  const rightEyeCenter = midPoint(rightEyeOuter, rightEyeInner);
  const eyeMid = midPoint(leftEyeCenter, rightEyeCenter);

  const eyeScale = dist3(leftEyeCenter, rightEyeCenter);
  if (!Number.isFinite(eyeScale) || eyeScale < 1e-4) {
    return null;
  }

  const leftEyeTop = pt(386);
  const leftEyeBottom = pt(374);
  const rightEyeTop = pt(159);
  const rightEyeBottom = pt(145);

  const forehead = pt(10);
  const noseBridge = pt(168);
  const noseTip = pt(1);
  const noseBase = pt(2);
  const leftNostril = pt(279);
  const rightNostril = pt(49);

  const leftTemple = pt(454);
  const rightTemple = pt(234);
  const leftCheek = pt(352);
  const rightCheek = pt(123);
  const leftJaw = pt(365);
  const rightJaw = pt(136);
  const chin = pt(152);

  const mouthLeft = pt(291);
  const mouthRight = pt(61);
  const lipUpper = pt(0);
  const lipLower = pt(17);

  const faceHeight = Math.max(1e-4, dist3(forehead, chin));
  const jawWidth = Math.max(1e-4, dist3(leftJaw, rightJaw));
  const cheekMidWidth = dist3(leftCheek, rightCheek);
  const cheekUpperWidth = dist3(leftTemple, rightTemple);

  const bridgeToTipDx = noseTip.x - noseBridge.x;
  const bridgeToTipDy = noseTip.y - noseBridge.y;
  const bridgeToTipDz = noseTip.z - noseBridge.z;
  const axisDx = chin.x - eyeMid.x;
  const axisDy = chin.y - eyeMid.y;
  const axisDz = chin.z - eyeMid.z;
  const bridgeNorm = Math.hypot(bridgeToTipDx, bridgeToTipDy, bridgeToTipDz) || 1;
  const axisNorm = Math.hypot(axisDx, axisDy, axisDz) || 1;
  const nasalPitchDot =
    (bridgeToTipDx * axisDx +
      bridgeToTipDy * axisDy +
      bridgeToTipDz * axisDz) /
    (bridgeNorm * axisNorm);

  const leftSide = dist3(leftEyeCenter, noseTip) + dist3(leftJaw, chin);
  const rightSide = dist3(rightEyeCenter, noseTip) + dist3(rightJaw, chin);

  const rawFeatures: number[] = [
    eyeScale / faceHeight,
    dist3(leftEyeOuter, leftEyeInner) / eyeScale,
    dist3(rightEyeOuter, rightEyeInner) / eyeScale,
    dist3(leftEyeTop, leftEyeBottom) / eyeScale,
    dist3(rightEyeTop, rightEyeBottom) / eyeScale,
    dist3(leftEyeInner, rightEyeInner) / eyeScale,
    dist3(leftEyeOuter, rightEyeOuter) / eyeScale,
    dist3(eyeMid, noseBridge) / eyeScale,
    dist3(eyeMid, noseTip) / eyeScale,
    dist3(noseBridge, noseTip) / eyeScale,
    dist3(noseBase, chin) / eyeScale,
    dist3(noseTip, chin) / eyeScale,
    dist3(leftNostril, rightNostril) / eyeScale,
    cheekUpperWidth / eyeScale,
    cheekMidWidth / eyeScale,
    jawWidth / eyeScale,
    cheekMidWidth / jawWidth,
    cheekUpperWidth / eyeScale,
    dist3(mouthLeft, mouthRight) / eyeScale,
    dist3(lipLower, chin) / eyeScale,
    dist3(noseBase, lipUpper) / eyeScale,
    dist3(lipUpper, lipLower) / eyeScale,
    dist3(forehead, eyeMid) / eyeScale,
    faceHeight / eyeScale,
    angleCos3(leftCheek, leftJaw, chin),
    angleCos3(rightCheek, rightJaw, chin),
    angleCos3(leftJaw, chin, rightJaw),
    angleCos3(eyeMid, noseTip, chin),
    nasalPitchDot,
    dist3(leftCheek, noseTip) / eyeScale,
    dist3(rightCheek, noseTip) / eyeScale,
    leftSide / Math.max(1e-4, rightSide),
  ];

  const centered = rawFeatures.map((val, idx) => {
    const baseline = FACE_GEOMETRY_BASELINES[idx] ?? 0;
    const scale = FACE_GEOMETRY_SCALES[idx] ?? 1;
    return (val - baseline) / scale;
  });

  return l2Normalize(centered);
}

function renderThumbnailJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
): string {
  const largest = Math.max(srcWidth, srcHeight, 1);
  const scale = largest > PHOTO_MAX_DIM ? PHOTO_MAX_DIM / largest : 1;
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable for contact photo capture.');
  }

  ctx.drawImage(source, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', PHOTO_JPEG_QUALITY);
  if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
    throw new Error('Failed to encode contact portrait JPEG.');
  }
  return dataUrl;
}

function makeContactId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `contact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getContactDescriptors(contact: SavedContactRecord): number[][] {
  const list: number[][] = [];
  if (Array.isArray(contact.samples)) {
    for (const s of contact.samples) {
      if (Array.isArray(s.descriptor) && s.descriptor.length > 0) {
        list.push(s.descriptor);
      }
    }
  }
  if (list.length === 0 && Array.isArray(contact.descriptor) && contact.descriptor.length > 0) {
    list.push(contact.descriptor);
  }
  return list;
}

type ActiveVisionMode = 'landmarker' | 'detector';

class FaceRecognitionService {
  private videoLandmarker: FaceLandmarker | null = null;
  private videoFallbackDetector: FaceDetector | null = null;
  private videoMode: ActiveVisionMode | null = null;
  private videoInitPromise: Promise<void> | null = null;

  private imageLandmarker: FaceLandmarker | null = null;
  private imageFallbackDetector: FaceDetector | null = null;
  private imageMode: ActiveVisionMode | null = null;
  private imageInitPromise: Promise<void> | null = null;

  private patchCanvas: HTMLCanvasElement | null = null;
  private lastVideoTimeMs = -1;
  private cachedContacts: SavedContactRecord[] | null = null;

  public invalidateContactsCache(): void {
    this.cachedContacts = null;
  }

  private async getCachedContacts(): Promise<SavedContactRecord[]> {
    if (!this.cachedContacts) {
      this.cachedContacts = (await getAllContacts()).filter(
        (c) => c.consentGranted,
      );
    }
    return this.cachedContacts;
  }

  public async initialize(): Promise<void> {
    if (this.videoLandmarker || this.videoFallbackDetector) {
      return;
    }

    if (this.videoInitPromise) {
      return this.videoInitPromise;
    }

    this.videoInitPromise = this.createPipeline('VIDEO').then((res) => {
      this.videoLandmarker = res.landmarker;
      this.videoFallbackDetector = res.detector;
      this.videoMode = res.mode;
    });

    try {
      await this.videoInitPromise;
    } catch (err) {
      this.videoInitPromise = null;
      throw err;
    }
  }

  private async initializeImagePipeline(): Promise<void> {
    if (this.imageLandmarker || this.imageFallbackDetector) {
      return;
    }

    if (this.imageInitPromise) {
      return this.imageInitPromise;
    }

    this.imageInitPromise = this.createPipeline('IMAGE').then((res) => {
      this.imageLandmarker = res.landmarker;
      this.imageFallbackDetector = res.detector;
      this.imageMode = res.mode;
    });

    try {
      await this.imageInitPromise;
    } catch (err) {
      this.imageInitPromise = null;
      throw err;
    }
  }

  private async createPipeline(runningMode: 'VIDEO' | 'IMAGE'): Promise<{
    mode: ActiveVisionMode;
    landmarker: FaceLandmarker | null;
    detector: FaceDetector | null;
  }> {
    const vision = await FilesetResolver.forVisionTasks(RADAR_CONFIG.wasmPath);

    // Primary offline engine: Google MediaPipe FaceLandmarker (478 3D landmarks).
    for (const delegate of ['GPU', 'CPU'] as const) {
      try {
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: FACE_CONFIG.landmarkerModelPath,
            delegate,
          },
          runningMode,
          numFaces: FACE_CONFIG.numFaces,
          minFaceDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
          minFacePresenceConfidence: FACE_CONFIG.minPresenceConfidence,
          minTrackingConfidence: FACE_CONFIG.minPresenceConfidence,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
        return { mode: 'landmarker', landmarker, detector: null };
      } catch {
        // Try next delegate or fall back cleanly to BlazeFace FaceDetector.
      }
    }

    for (const delegate of ['GPU', 'CPU'] as const) {
      try {
        const detector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: FACE_CONFIG.modelPath,
            delegate,
          },
          runningMode,
          minDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
        });
        return { mode: 'detector', landmarker: null, detector };
      } catch {
        // Try CPU fallback.
      }
    }

    throw new Error('Unable to initialize offline face recognition engine.');
  }

  private getPatchCanvas(): HTMLCanvasElement {
    if (!this.patchCanvas) {
      const canvas = document.createElement('canvas');
      canvas.width = PATCH_GRID;
      canvas.height = PATCH_GRID;
      this.patchCanvas = canvas;
    }
    return this.patchCanvas;
  }

  private extractDescriptorFromBox(
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number,
    box: { originX: number; originY: number; width: number; height: number },
  ): number[] | null {
    if (box.width <= 4 || box.height <= 4) {
      return null;
    }

    const canvas = this.getPatchCanvas();
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return null;
    }

    const sx = Math.max(0, box.originX + box.width * 0.08);
    const sy = Math.max(0, box.originY + box.height * 0.08);
    const sw = Math.min(srcWidth - sx, box.width * 0.84);
    const sh = Math.min(srcHeight - sy, box.height * 0.84);
    if (sw <= 2 || sh <= 2) {
      return null;
    }

    ctx.clearRect(0, 0, PATCH_GRID, PATCH_GRID);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, PATCH_GRID, PATCH_GRID);
    const pixels = ctx.getImageData(0, 0, PATCH_GRID, PATCH_GRID).data;

    const grayChannel: number[] = [];
    const rChroma: number[] = [];
    const gChroma: number[] = [];
    const bChroma: number[] = [];

    const cellCount = PATCH_GRID * PATCH_GRID;
    for (let i = 0; i < cellCount; i += 1) {
      const idx = i * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const rgbSum = r + g + b + 1e-3;

      grayChannel.push(gray);
      rChroma.push(r / rgbSum);
      gChroma.push(g / rgbSum);
      bChroma.push(b / rgbSum);
    }

    const combined = [
      ...zNormalize(grayChannel),
      ...zNormalize(rChroma),
      ...zNormalize(gChroma),
      ...zNormalize(bChroma),
    ];

    return l2Normalize(combined);
  }

  private detectVideoFacesInternal(
    source: HTMLVideoElement | HTMLCanvasElement,
    srcWidth: number,
    srcHeight: number,
  ): Array<{
    boundingBox: { originX: number; originY: number; width: number; height: number };
    descriptor: number[] | null;
  }> {
    const nowMs = performance.now();
    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    try {
      if (this.videoMode === 'landmarker' && this.videoLandmarker) {
        const result = this.videoLandmarker.detectForVideo(source, timestampMs);
        return (result.faceLandmarks ?? []).map((landmarks) => ({
          boundingBox: computeBoundingBoxFromLandmarks(
            landmarks,
            srcWidth,
            srcHeight,
          ),
          descriptor: extractLandmarkDescriptor(landmarks, srcWidth, srcHeight),
        }));
      }

      if (this.videoMode === 'detector' && this.videoFallbackDetector) {
        const detections: Detection[] =
          this.videoFallbackDetector.detectForVideo(source, timestampMs)
            .detections ?? [];
        return detections
          .filter((d) => Boolean(d.boundingBox))
          .map((d) => {
            const box = d.boundingBox!;
            return {
              boundingBox: {
                originX: box.originX,
                originY: box.originY,
                width: box.width,
                height: box.height,
              },
              descriptor: this.extractDescriptorFromBox(
                source,
                srcWidth,
                srcHeight,
                box,
              ),
            };
          });
      }
    } catch {
      return [];
    }

    return [];
  }

  public async captureSampleFromVideo(
    videoElement: HTMLVideoElement | null,
    angleLabel: string = ANGLE_LABELS[0],
  ): Promise<ContactSample> {
    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      videoElement.videoWidth === 0 ||
      videoElement.videoHeight === 0
    ) {
      throw new Error(
        'Camera preview is not ready. Ensure camera access is granted.',
      );
    }

    await this.initialize();
    const detected = this.detectVideoFacesInternal(
      videoElement,
      videoElement.videoWidth,
      videoElement.videoHeight,
    );

    if (detected.length === 0) {
      throw new Error(
        'No clear face detected. Position one face clearly in front of the camera.',
      );
    }

    if (detected.length > 1) {
      throw new Error(
        'Multiple faces detected. Ensure only one person is in frame to enroll.',
      );
    }

    const descriptor = detected[0].descriptor;
    if (!descriptor || descriptor.length === 0) {
      throw new Error('Could not capture facial features. Try moving closer.');
    }

    const photoBase64 = renderThumbnailJpeg(
      videoElement,
      videoElement.videoWidth,
      videoElement.videoHeight,
    );

    return { photoBase64, descriptor, angleLabel };
  }

  public async captureSampleFromGallery(
    file: File,
    angleLabel: string = ANGLE_LABELS[0],
  ): Promise<ContactSample> {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not load selected image.'));
        el.src = objectUrl;
      });

      const srcW = Math.max(img.naturalWidth, 1);
      const srcH = Math.max(img.naturalHeight, 1);
      const scale =
        Math.max(srcW, srcH) > PHOTO_MAX_DIM
          ? PHOTO_MAX_DIM / Math.max(srcW, srcH)
          : 1;
      const width = Math.max(1, Math.round(srcW * scale));
      const height = Math.max(1, Math.round(srcH * scale));

      const portraitCanvas = document.createElement('canvas');
      portraitCanvas.width = width;
      portraitCanvas.height = height;
      const ctx = portraitCanvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas unavailable.');
      }
      ctx.drawImage(img, 0, 0, width, height);
      const photoBase64 = portraitCanvas.toDataURL(
        'image/jpeg',
        PHOTO_JPEG_QUALITY,
      );

      let descriptor: number[] | null = null;
      try {
        await this.initializeImagePipeline();
        if (this.imageMode === 'landmarker' && this.imageLandmarker) {
          const res = this.imageLandmarker.detect(portraitCanvas);
          const allFaces = res.faceLandmarks ?? [];
          if (allFaces.length > 1) {
            throw new Error(
              'Multiple faces detected. Ensure only one person is in the photo.',
            );
          }
          if (allFaces.length === 1) {
            descriptor = extractLandmarkDescriptor(allFaces[0], width, height);
          }
        } else if (this.imageMode === 'detector' && this.imageFallbackDetector) {
          const detections =
            this.imageFallbackDetector.detect(portraitCanvas).detections ?? [];
          if (detections.length > 1) {
            throw new Error(
              'Multiple faces detected. Ensure only one person is in the photo.',
            );
          }
          const box = detections[0]?.boundingBox;
          if (box) {
            descriptor = this.extractDescriptorFromBox(
              portraitCanvas,
              width,
              height,
              box,
            );
          }
        }
      } catch (err) {
        if (
          err instanceof Error &&
          err.message.toLowerCase().includes('multiple faces')
        ) {
          throw err;
        }
      }

      if (!descriptor) {
        descriptor =
          this.extractDescriptorFromBox(portraitCanvas, width, height, {
            originX: width * 0.2,
            originY: height * 0.12,
            width: width * 0.6,
            height: height * 0.7,
          }) ?? [];
      }

      return { photoBase64, descriptor, angleLabel };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  public async saveContactWithSamples(
    name: string,
    relationship: string,
    samples: ContactSample[],
  ): Promise<SavedContact> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Enter the person’s name before saving.');
    }
    if (samples.length === 0) {
      throw new Error('Capture or select at least 1 reference photo.');
    }

    const boundedSamples = samples.slice(0, MAX_CONTACT_SAMPLES);
    const primary = boundedSamples[0];
    const contact: SavedContact = {
      id: makeContactId(),
      name: trimmedName,
      relationship: relationship.trim(),
      photoBase64: primary.photoBase64,
      descriptor: primary.descriptor,
      samples: boundedSamples,
      consentGranted: true,
      createdAt: Date.now(),
    };

    const saved = await saveContact(contact);
    this.invalidateContactsCache();
    return saved;
  }

  public async addSampleToContact(
    contact: SavedContact,
    sample: ContactSample,
  ): Promise<SavedContact> {
    const existingSamples =
      contact.samples.length > 0
        ? [...contact.samples]
        : [
            {
              photoBase64: contact.photoBase64,
              descriptor: contact.descriptor,
              angleLabel: ANGLE_LABELS[0],
            },
          ];

    const replaceIdx = existingSamples.findIndex(
      (s) => s.angleLabel.toLowerCase() === sample.angleLabel.toLowerCase(),
    );
    if (replaceIdx >= 0) {
      existingSamples[replaceIdx] = sample;
    } else if (existingSamples.length < MAX_CONTACT_SAMPLES) {
      existingSamples.push(sample);
    } else {
      existingSamples[MAX_CONTACT_SAMPLES - 1] = sample;
    }

    const updated: SavedContact = {
      ...contact,
      photoBase64: existingSamples[0].photoBase64,
      descriptor: existingSamples[0].descriptor,
      samples: existingSamples.slice(0, MAX_CONTACT_SAMPLES),
    };
    const saved = await saveContact(updated);
    this.invalidateContactsCache();
    return saved;
  }

  public async enrollContact(
    videoElement: HTMLVideoElement | null,
    name: string,
    relationship = '',
  ): Promise<SavedContact> {
    const sample = await this.captureSampleFromVideo(videoElement, ANGLE_LABELS[0]);
    return this.saveContactWithSamples(name, relationship, [sample]);
  }

  public async enrollContactFromGallery(
    file: File,
    name: string,
    relationship = '',
  ): Promise<SavedContact> {
    const sample = await this.captureSampleFromGallery(file, ANGLE_LABELS[0]);
    return this.saveContactWithSamples(name, relationship, [sample]);
  }

  public async detectAndMatchFaces(
    source: HTMLVideoElement | HTMLCanvasElement | null,
    outputWidth?: number,
    outputHeight?: number,
  ): Promise<DetectedFaceOverlay[]> {
    if (!source) {
      return [];
    }

    const srcWidth =
      source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const srcHeight =
      source instanceof HTMLVideoElement ? source.videoHeight : source.height;

    if (source instanceof HTMLVideoElement && source.readyState < 2) {
      return [];
    }
    if (srcWidth <= 0 || srcHeight <= 0) {
      return [];
    }

    await this.initialize();
    const detectedFaces = this.detectVideoFacesInternal(source, srcWidth, srcHeight);
    if (detectedFaces.length === 0) {
      return [];
    }

    const contacts = await this.getCachedContacts();
    const scaleX = outputWidth && outputWidth > 0 ? outputWidth / srcWidth : 1;
    const scaleY = outputHeight && outputHeight > 0 ? outputHeight / srcHeight : 1;

    return detectedFaces.map((face, idx) => {
      const box = face.boundingBox;
      const centerX = Math.max(
        0,
        Math.min(1, (box.originX + box.width / 2) / srcWidth),
      );
      const direction = classifyFaceDirection(centerX);

      let bestContact: SavedContactRecord | null = null;
      let bestSimilarity = 0;

      if (face.descriptor && face.descriptor.length > 0) {
        for (const contact of contacts) {
          const refDescriptors = getContactDescriptors(contact);
          for (const refDesc of refDescriptors) {
            const sim = cosineSimilarity(face.descriptor, refDesc);
            if (sim > bestSimilarity) {
              bestSimilarity = sim;
              bestContact = contact;
            }
          }
        }
      }

      const matched =
        bestContact !== null && bestSimilarity >= FACE_CONFIG.cosineThreshold;

      return {
        id: `face-${idx}-${Math.round(box.originX)}`,
        boundingBox: {
          originX: box.originX * scaleX,
          originY: box.originY * scaleY,
          width: box.width * scaleX,
          height: box.height * scaleY,
        },
        matched,
        name: matched && bestContact ? bestContact.name : undefined,
        relationship:
          matched && bestContact ? bestContact.relationship : undefined,
        confidence: bestSimilarity,
        direction,
      };
    });
  }

  public async recognizeFaces(
    source: HTMLVideoElement | HTMLCanvasElement | null,
  ): Promise<RecognizedFaceResult | null> {
    const overlays = await this.detectAndMatchFaces(source);
    let best: RecognizedFaceResult | null = null;
    for (const face of overlays) {
      if (face.matched && face.name && (!best || face.confidence > best.confidence)) {
        best = {
          name: face.name,
          relationship: face.relationship ?? '',
          direction: face.direction,
          confidence: face.confidence,
        };
      }
    }
    return best;
  }

  public dispose(): void {
    const instances = [
      this.videoLandmarker,
      this.imageLandmarker,
      this.videoFallbackDetector,
      this.imageFallbackDetector,
    ];
    for (const inst of instances) {
      if (inst) {
        try {
          inst.close();
        } catch {
          // Ignore close errors.
        }
      }
    }
    this.videoLandmarker = null;
    this.imageLandmarker = null;
    this.videoFallbackDetector = null;
    this.imageFallbackDetector = null;
    this.videoMode = null;
    this.imageMode = null;
    this.videoInitPromise = null;
    this.imageInitPromise = null;
    this.lastVideoTimeMs = -1;
  }
}

export const faceRecognitionService = new FaceRecognitionService();

export async function deleteContact(id: string): Promise<SavedContact[]> {
  const res = await deleteDbContact(id);
  faceRecognitionService.invalidateContactsCache();
  return res;
}

export async function importContactsBackup(
  jsonString: string,
): Promise<SavedContact[]> {
  const res = await importDbContactsBackup(jsonString);
  faceRecognitionService.invalidateContactsCache();
  return res;
}

export { exportContactsBackup, getAllContacts };

export async function enrollContact(
  videoElement: HTMLVideoElement | null,
  name: string,
  relationship = '',
): Promise<SavedContact> {
  return faceRecognitionService.enrollContact(videoElement, name, relationship);
}

export async function enrollContactFromGallery(
  file: File,
  name: string,
  relationship = '',
): Promise<SavedContact> {
  return faceRecognitionService.enrollContactFromGallery(
    file,
    name,
    relationship,
  );
}

export async function recognizeFaces(
  source: HTMLVideoElement | HTMLCanvasElement | null,
): Promise<RecognizedFaceResult | null> {
  return faceRecognitionService.recognizeFaces(source);
}

export async function detectAndMatchFaces(
  source: HTMLVideoElement | HTMLCanvasElement | null,
  outputWidth?: number,
  outputHeight?: number,
): Promise<DetectedFaceOverlay[]> {
  return faceRecognitionService.detectAndMatchFaces(
    source,
    outputWidth,
    outputHeight,
  );
}
