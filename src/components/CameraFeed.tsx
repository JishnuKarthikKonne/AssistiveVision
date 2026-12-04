import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Camera, RefreshCw } from 'lucide-react';
import {
  FRAME_QUALITY_CONFIG,
  RADAR_CONFIG,
  TORCH_CONFIG,
  type LanguageCode,
} from '../config/appConfig';
import { getTranslations, translateObjectLabel } from '../i18n/translations';
import type { DetectedFaceOverlay } from '../services/faceRecognitionService';
import {
  matchesTargetQuery,
  type DetectedObstacle,
  type Lane,
  type LaneSummary,
  type SteeringDirection,
} from '../services/obstacleService';
import { soundService } from '../services/soundService';
import { HAPTIC_PATTERNS, speechService } from '../services/speechService';
import { torchService } from '../services/torchService';

export type CameraStatus = 'STARTING' | 'READY' | 'ERROR';

export interface CameraInfo {
  label: string;
  count: number;
  status: CameraStatus;
  ready: boolean;
  error: string | null;
}

export interface FrameQualityResult {
  ready: boolean;
  blurryOrDark: boolean;
  sharpnessScore: number;
  luminance: number;
}

export interface InferenceFrame {
  canvas: HTMLCanvasElement;
  videoWidth: number;
  videoHeight: number;
}

export interface CameraFeedHandle {
  switchCamera: () => Promise<CameraInfo>;
  captureFrame: () => string | null;
  getInferenceFrame: () => InferenceFrame | null;
  analyzeFrameQuality: () => FrameQualityResult;
  getVideoElement: () => HTMLVideoElement | null;
  retryCamera: () => Promise<void>;
  setAutoTorch: (enabled: boolean) => void;
  toggleTorch: () => Promise<boolean>;
  setTorchEnabled: (enabled: boolean) => Promise<boolean>;
}

interface CameraFeedProps {
  radarActive: boolean;
  isScanning?: boolean;
  autoTorchEnabled?: boolean;
  noSpectaclesMode?: boolean;
  digitalZoom?: number;
  edgeSharpenStrength?: number;
  wideViewOverride?: boolean;
  findTarget?: string | null;
  matchedTargetId?: string | null;
  steeringDirection?: SteeringDirection | null;
  language: LanguageCode;
  obstacles: DetectedObstacle[];
  faces?: DetectedFaceOverlay[];
  lanes: Record<Lane, LaneSummary>;
  onCameraChange?: (info: CameraInfo) => void;
  onTorchChange?: (torchOn: boolean) => void;
  onVisibilityChange?: (active: boolean) => void;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  errorMessage: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      const err = new Error(errorMessage);
      err.name = 'TimeoutError';
      reject(err);
    }, ms);

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(value);
      },
      (reason: unknown) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(reason);
      },
    );
  });
}

function formatCameraLabel(
  device: MediaDeviceInfo | undefined,
  index: number,
  facing: 'environment' | 'user',
): string {
  if (device?.label) {
    const cleaned = device.label.replace(/\s*\([^)]*\)\s*$/g, '').trim();
    if (cleaned.length > 0) {
      return cleaned;
    }
  }
  if (index === 0 && facing === 'environment') {
    return 'Rear Camera';
  }
  if (facing === 'user') {
    return 'Front Camera';
  }
  return `Camera ${index + 1}`;
}

function mapCameraError(
  err: unknown,
  language: LanguageCode,
): { message: string; fatalPermission: boolean } {
  const c = getTranslations(language).camera;
  const errName = err instanceof Error ? err.name : '';

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    return { message: c.permissionDenied, fatalPermission: true };
  }
  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return { message: c.cameraBusy, fatalPermission: false };
  }
  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    return { message: c.noCamera, fatalPermission: false };
  }
  if (errName === 'TimeoutError') {
    return { message: c.timedOut, fatalPermission: false };
  }
  if (errName === 'SecurityError') {
    return { message: c.requiresHttps, fatalPermission: true };
  }
  return {
    message: c.unableToStart,
    fatalPermission: false,
  };
}

/**
 * Resolves once video.videoWidth > 0 using immediate check, metadata events, and 100ms polling
 * up to 3000ms so the camera never hangs indefinitely.
 */
function waitForVideoDimensions(videoEl: HTMLVideoElement): Promise<boolean> {
  if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let settled = false;
    let pollId = 0;
    let timeoutId = 0;

    const cleanup = () => {
      videoEl.removeEventListener('loadedmetadata', checkReady);
      videoEl.removeEventListener('canplay', checkReady);
      if (pollId) window.clearInterval(pollId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };

    const finish = (ready: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ready);
    };

    const checkReady = () => {
      if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
        finish(true);
      }
    };

    videoEl.addEventListener('loadedmetadata', checkReady);
    videoEl.addEventListener('canplay', checkReady);
    pollId = window.setInterval(checkReady, 100);
    timeoutId = window.setTimeout(() => {
      finish(videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
    }, 3000);
  });
}

export const CameraFeed = forwardRef<CameraFeedHandle, CameraFeedProps>(
  function CameraFeed(
    {
      radarActive,
      isScanning = false,
      autoTorchEnabled = true,
      noSpectaclesMode = false,
      digitalZoom = 1.0,
      edgeSharpenStrength = 0,
      wideViewOverride = false,
      findTarget = null,
      matchedTargetId = null,
      steeringDirection = null,
      language,
      obstacles,
      faces = [],
      lanes,
      onCameraChange,
      onTorchChange,
      onVisibilityChange,
    },
    ref,
  ) {
    const hardwareZoomAppliedRef = useRef<boolean>(false);
    const [hardwareZoomActive, setHardwareZoomActive] = useState(false);
    const effectiveZoom =
      noSpectaclesMode && !wideViewOverride ? Math.max(1, digitalZoom) : 1.0;
    const effectiveZoomRef = useRef<number>(effectiveZoom);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const activeStreamRef = useRef<MediaStream | null>(null);
    const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const inferenceCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const qualityCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const isAppVisibleRef = useRef<boolean>(
      typeof document === 'undefined' ? true : document.visibilityState === 'visible',
    );
    const onVisibilityChangeRef = useRef(onVisibilityChange);
    useEffect(() => {
      onVisibilityChangeRef.current = onVisibilityChange;
    }, [onVisibilityChange]);
    const isEffectCancelledRef = useRef<boolean>(false);
    const cameraStatusRef = useRef<CameraStatus>('STARTING');
    const startingRef = useRef<boolean>(false);
    const languageRef = useRef<LanguageCode>(language);
    const autoTorchRef = useRef<boolean>(autoTorchEnabled);
    const manualTorchOverrideRef = useRef<boolean | null>(null);

    const devicesRef = useRef<MediaDeviceInfo[]>([]);
    const activeIndexRef = useRef<number>(0);
    const facingRef = useRef<'environment' | 'user'>('environment');

    const [cameraStatus, setCameraStatus] = useState<CameraStatus>('STARTING');
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
      languageRef.current = language;
    }, [language]);

    useEffect(() => {
      autoTorchRef.current = autoTorchEnabled;
    }, [autoTorchEnabled]);

    useEffect(() => {
      effectiveZoomRef.current = effectiveZoom;
      if (cameraStatus !== 'READY' || !activeStreamRef.current) {
        hardwareZoomAppliedRef.current = false;
        setHardwareZoomActive(false);
        return;
      }

      const track = activeStreamRef.current.getVideoTracks()[0];
      if (
        !track ||
        typeof track.getCapabilities !== 'function' ||
        typeof track.applyConstraints !== 'function'
      ) {
        hardwareZoomAppliedRef.current = false;
        setHardwareZoomActive(false);
        return;
      }

      try {
        const caps = track.getCapabilities() as MediaTrackCapabilities & {
          zoom?: { min?: number; max?: number };
        };
        if (caps?.zoom && typeof caps.zoom.max === 'number') {
          const minZ = typeof caps.zoom.min === 'number' ? caps.zoom.min : 1;
          const targetZ = Math.max(minZ, Math.min(caps.zoom.max, effectiveZoom));
          void track
            .applyConstraints({
              advanced: [{ zoom: targetZ } as MediaTrackConstraintSet],
            })
            .then(() => {
              hardwareZoomAppliedRef.current = true;
              setHardwareZoomActive(true);
            })
            .catch(() => {
              hardwareZoomAppliedRef.current = false;
              setHardwareZoomActive(false);
            });
          return;
        }
      } catch {
        // Fallback to smooth CSS scale zoom below.
      }
      hardwareZoomAppliedRef.current = false;
      setHardwareZoomActive(false);
    }, [cameraStatus, effectiveZoom]);

    const applyTorchState = useCallback(
      async (enabled: boolean) => {
        const applied = await torchService.setTorch(
          activeStreamRef.current,
          enabled,
        );
        if (applied || !enabled) {
          onTorchChange?.(torchService.isTorchOn());
        }
        return applied;
      },
      [onTorchChange],
    );

    const syncInferenceFrame = useCallback((): InferenceFrame | null => {
      const video = videoRef.current;
      if (
        !video ||
        video.readyState < 2 ||
        video.videoWidth <= 0 ||
        video.videoHeight <= 0
      ) {
        return null;
      }

      let infCanvas = inferenceCanvasRef.current;
      if (!infCanvas) {
        infCanvas = document.createElement('canvas');
        infCanvas.width = 320;
        infCanvas.height = 240;
        inferenceCanvasRef.current = infCanvas;
      }

      const ctx = infCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, 320, 240);
      return {
        canvas: infCanvas,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
      };
    }, []);

    // Sample average frame luminance every 1.5s using the shared 320x240 inference canvas.
    useEffect(() => {
      if (cameraStatus !== 'READY') {
        return;
      }

      const evaluateTorch = () => {
        if (!isAppVisibleRef.current || manualTorchOverrideRef.current !== null) {
          return;
        }

        const activeMode = radarActive || isScanning;
        if (!autoTorchRef.current || !activeMode) {
          if (torchService.isTorchOn()) {
            void applyTorchState(false);
          }
          return;
        }

        const frame = syncInferenceFrame();
        const luma = torchService.sampleAverageLuminance(
          frame ? frame.canvas : videoRef.current,
        );
        if (luma === null) return;

        if (!torchService.isTorchOn() && luma < TORCH_CONFIG.darkLuminanceThreshold) {
          void applyTorchState(true);
        } else if (
          torchService.isTorchOn() &&
          luma > TORCH_CONFIG.brightLuminanceThreshold
        ) {
          void applyTorchState(false);
        }
      };

      evaluateTorch();
      const intervalId = window.setInterval(
        evaluateTorch,
        TORCH_CONFIG.sampleIntervalMs,
      );

      return () => {
        window.clearInterval(intervalId);
      };
    }, [applyTorchState, cameraStatus, isScanning, radarActive, syncInferenceFrame]);

    const updateStatus = useCallback(
      (nextStatus: CameraStatus, errorMsg: string | null) => {
        cameraStatusRef.current = nextStatus;
        setCameraStatus(nextStatus);
        setCameraError(errorMsg);
      },
      [],
    );

    const stopCurrentStream = useCallback(() => {
      if (torchService.isTorchOn()) {
        void torchService.setTorch(activeStreamRef.current, false);
        onTorchChange?.(false);
      }
      manualTorchOverrideRef.current = null;
      if (activeStreamRef.current) {
        for (const track of activeStreamRef.current.getTracks()) {
          track.stop();
        }
        activeStreamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }, [onTorchChange]);

    const refreshDevices = useCallback(async (activeDeviceId?: string) => {
      if (!navigator.mediaDevices?.enumerateDevices) {
        return [] as MediaDeviceInfo[];
      }
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter(
          (d) => d.kind === 'videoinput' && d.deviceId.trim().length > 0,
        );
        devicesRef.current = videoDevices;
        if (activeDeviceId) {
          const foundIdx = videoDevices.findIndex(
            (d) => d.deviceId === activeDeviceId,
          );
          if (foundIdx >= 0) {
            activeIndexRef.current = foundIdx;
          }
        }
        return videoDevices;
      } catch {
        return [] as MediaDeviceInfo[];
      }
    }, []);

    const startCameraWithFallback = useCallback(
      async (options?: {
        selectedDeviceId?: string;
        preferredFacing?: 'environment' | 'user';
        isCancelled?: () => boolean;
        speakOnError?: boolean;
      }): Promise<CameraInfo> => {
        const lang = languageRef.current;
        const c = getTranslations(lang).camera;
        const cancelled = () =>
          Boolean(options?.isCancelled?.() || isEffectCancelledRef.current);

        if (
          typeof window === 'undefined' ||
          !window.isSecureContext ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          const info: CameraInfo = {
            label: 'Camera Unavailable',
            count: 0,
            status: 'ERROR',
            ready: false,
            error: c.requiresHttps,
          };
          if (!cancelled()) {
            updateStatus('ERROR', c.requiresHttps);
            onCameraChange?.(info);
            if (options?.speakOnError) {
              soundService.playAlert();
              speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
            }
          }
          return info;
        }

        startingRef.current = true;
        stopCurrentStream();

        if (!cancelled()) {
          updateStatus('STARTING', null);
          onCameraChange?.({
            label: c.startingCamera,
            count: devicesRef.current.length,
            status: 'STARTING',
            ready: false,
            error: null,
          });
        }

        const facing = options?.preferredFacing ?? facingRef.current;
        const selectedId = options?.selectedDeviceId?.trim() ?? '';

        // Clean 3-tier constraint fallback chain.
        const constraintChain: MediaStreamConstraints[] = [];
        if (selectedId.length > 0) {
          constraintChain.push({
            video: { deviceId: { exact: selectedId } },
            audio: false,
          });
        }
        constraintChain.push({
          video: { facingMode: { ideal: facing } },
          audio: false,
        });
        constraintChain.push({
          video: true,
          audio: false,
        });

        let lastError: unknown = null;

        try {
          for (let i = 0; i < constraintChain.length; i += 1) {
            if (cancelled()) {
              return {
                label: 'Camera Cancelled',
                count: devicesRef.current.length,
                status: 'STARTING',
                ready: false,
                error: null,
              };
            }

            try {
              const stream = await withTimeout(
                navigator.mediaDevices.getUserMedia(constraintChain[i]),
                5000,
                'Camera startup timed out',
              );

              if (cancelled()) {
                for (const track of stream.getTracks()) {
                  track.stop();
                }
                return {
                  label: 'Camera Cancelled',
                  count: devicesRef.current.length,
                  status: 'STARTING',
                  ready: false,
                  error: null,
                };
              }

              activeStreamRef.current = stream;

              const videoEl = videoRef.current;
              if (!videoEl) {
                stopCurrentStream();
                break;
              }

              videoEl.srcObject = stream;
              try {
                await withTimeout(
                  videoEl.play(),
                  3000,
                  'Camera startup timed out',
                );
              } catch {
                // Continue to dimension check even if autoplay promise rejects.
              }

              const hasDimensions = await waitForVideoDimensions(videoEl);

              if (cancelled()) {
                stopCurrentStream();
                return {
                  label: 'Camera Cancelled',
                  count: devicesRef.current.length,
                  status: 'STARTING',
                  ready: false,
                  error: null,
                };
              }

              if (hasDimensions && videoEl.videoWidth > 0) {
                const track = stream.getVideoTracks()[0];
                const settings = track?.getSettings();
                const devices = await refreshDevices(settings?.deviceId);
                const idx = activeIndexRef.current;
                const activeDevice = devices[idx];
                const label =
                  track?.label || formatCameraLabel(activeDevice, idx, facing);

                const info: CameraInfo = {
                  label,
                  count: Math.max(1, devices.length),
                  status: 'READY',
                  ready: true,
                  error: null,
                };
                updateStatus('READY', null);
                onCameraChange?.(info);
                return info;
              }

              const timeoutErr = new Error('Camera startup timed out');
              timeoutErr.name = 'TimeoutError';
              lastError = timeoutErr;
              stopCurrentStream();
            } catch (err) {
              lastError = err;
              const mapped = mapCameraError(err, languageRef.current);
              if (mapped.fatalPermission) {
                break;
              }
            }
          }

          const mapped = mapCameraError(lastError, languageRef.current);
          const failInfo: CameraInfo = {
            label: 'Camera Off',
            count: devicesRef.current.length,
            status: 'ERROR',
            ready: false,
            error: mapped.message,
          };

          if (!cancelled()) {
            updateStatus('ERROR', mapped.message);
            onCameraChange?.(failInfo);
            if (options?.speakOnError !== false) {
              soundService.playAlert();
              speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
            }
          }

          return failInfo;
        } finally {
          startingRef.current = false;
        }
      },
      [onCameraChange, refreshDevices, stopCurrentStream, updateStatus],
    );

    useEffect(() => {
      let isCancelled = false;
      isEffectCancelledRef.current = false;

      facingRef.current = 'environment';
      void startCameraWithFallback({
        preferredFacing: 'environment',
        isCancelled: () => isCancelled,
        speakOnError: true,
      });

      const maybeAutoRetry = () => {
        if (
          isCancelled ||
          startingRef.current ||
          cameraStatusRef.current === 'READY'
        ) {
          return;
        }
        void startCameraWithFallback({
          preferredFacing: facingRef.current,
          isCancelled: () => isCancelled,
          speakOnError: false,
        });
      };

      const handleVisibilityChange = () => {
        const visible = document.visibilityState === 'visible';
        isAppVisibleRef.current = visible;
        onVisibilityChangeRef.current?.(visible);
        if (visible) {
          maybeAutoRetry();
        }
      };

      const handleWindowFocus = () => {
        const visible = document.visibilityState === 'visible';
        isAppVisibleRef.current = visible;
        onVisibilityChangeRef.current?.(visible);
        maybeAutoRetry();
      };

      const handleWindowBlur = () => {
        isAppVisibleRef.current = false;
        onVisibilityChangeRef.current?.(false);
      };

      const handleDeviceChange = () => {
        void refreshDevices().then((devices) => {
          if (isCancelled || devices.length === 0) return;
          const current = devices[activeIndexRef.current];
          onCameraChange?.({
            label: formatCameraLabel(
              current,
              activeIndexRef.current,
              facingRef.current,
            ),
            count: devices.length,
            status: activeStreamRef.current ? 'READY' : cameraStatusRef.current,
            ready: Boolean(activeStreamRef.current),
            error: null,
          });
        });
      };

      window.addEventListener('focus', handleWindowFocus);
      window.addEventListener('blur', handleWindowBlur);
      window.addEventListener('native-permissions-granted', maybeAutoRetry);
      document.addEventListener('visibilitychange', handleVisibilityChange);
      navigator.mediaDevices?.addEventListener?.(
        'devicechange',
        handleDeviceChange,
      );

      return () => {
        isCancelled = true;
        isEffectCancelledRef.current = true;
        window.removeEventListener('focus', handleWindowFocus);
        window.removeEventListener('blur', handleWindowBlur);
        window.removeEventListener('native-permissions-granted', maybeAutoRetry);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        navigator.mediaDevices?.removeEventListener?.(
          'devicechange',
          handleDeviceChange,
        );
        stopCurrentStream();
      };
    }, [
      onCameraChange,
      refreshDevices,
      startCameraWithFallback,
      stopCurrentStream,
    ]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const updateSize = () => {
        setContainerSize({
          width: container.clientWidth,
          height: container.clientHeight,
        });
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(container);
      return () => observer.disconnect();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        switchCamera: async () => {
          const devices = await refreshDevices();
          if (devices.length > 1) {
            const nextIndex = (activeIndexRef.current + 1) % devices.length;
            activeIndexRef.current = nextIndex;
            const targetDevice = devices[nextIndex];
            if (targetDevice?.deviceId) {
              return startCameraWithFallback({
                selectedDeviceId: targetDevice.deviceId,
                speakOnError: true,
              });
            }
          }

          const nextFacing =
            facingRef.current === 'environment' ? 'user' : 'environment';
          facingRef.current = nextFacing;
          return startCameraWithFallback({
            preferredFacing: nextFacing,
            speakOnError: true,
          });
        },

        captureFrame: () => {
          const video = videoRef.current;
          if (
            !video ||
            video.readyState < 2 ||
            video.videoWidth <= 0 ||
            video.videoHeight <= 0
          ) {
            return null;
          }

          const targetWidth = Math.min(
            RADAR_CONFIG.captureMaxWidth,
            video.videoWidth,
          );
          const scale = targetWidth / video.videoWidth;
          const targetHeight = Math.round(video.videoHeight * scale);
          if (targetWidth <= 0 || targetHeight <= 0) {
            return null;
          }

          let offscreen = captureCanvasRef.current;
          if (!offscreen) {
            offscreen = document.createElement('canvas');
            captureCanvasRef.current = offscreen;
          }
          offscreen.width = targetWidth;
          offscreen.height = targetHeight;

          const ctx = offscreen.getContext('2d');
          if (!ctx) return null;

          const zoom =
            !hardwareZoomAppliedRef.current && effectiveZoomRef.current > 1
              ? effectiveZoomRef.current
              : 1;
          if (zoom > 1) {
            const cropW = video.videoWidth / zoom;
            const cropH = video.videoHeight / zoom;
            const sx = (video.videoWidth - cropW) / 2;
            const sy = (video.videoHeight - cropH) / 2;
            ctx.drawImage(
              video,
              sx,
              sy,
              cropW,
              cropH,
              0,
              0,
              targetWidth,
              targetHeight,
            );
          } else {
            ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
          }
          const dataUrl = offscreen.toDataURL(
            'image/jpeg',
            RADAR_CONFIG.captureJpegQuality,
          );
          return dataUrl.startsWith('data:image/jpeg;base64,') ? dataUrl : null;
        },

        getInferenceFrame: () => syncInferenceFrame(),

        analyzeFrameQuality: (): FrameQualityResult => {
          const video = videoRef.current;
          if (
            !video ||
            video.readyState < 2 ||
            video.videoWidth <= 0 ||
            video.videoHeight <= 0
          ) {
            return {
              ready: false,
              blurryOrDark: true,
              sharpnessScore: 0,
              luminance: 0,
            };
          }

          const w = 160;
          const h = 120;
          let qCanvas = qualityCanvasRef.current;
          if (!qCanvas) {
            qCanvas = document.createElement('canvas');
            qCanvas.width = w;
            qCanvas.height = h;
            qualityCanvasRef.current = qCanvas;
          }

          const ctx = qCanvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            return {
              ready: true,
              blurryOrDark: false,
              sharpnessScore: 100,
              luminance: 128,
            };
          }

          ctx.drawImage(video, 0, 0, w, h);
          const pixels = ctx.getImageData(0, 0, w, h).data;
          const gray = new Float32Array(w * h);
          let lumaSum = 0;

          for (let i = 0; i < w * h; i += 1) {
            const idx = i * 4;
            const lum =
              0.299 * pixels[idx] +
              0.587 * pixels[idx + 1] +
              0.114 * pixels[idx + 2];
            gray[i] = lum;
            lumaSum += lum;
          }

          const luminance = lumaSum / (w * h);
          let lapSum = 0;
          let lapSqSum = 0;
          let lapCount = 0;

          for (let y = 1; y < h - 1; y += 1) {
            const row = y * w;
            for (let x = 1; x < w - 1; x += 1) {
              const idx = row + x;
              const lap =
                4 * gray[idx] -
                gray[idx - 1] -
                gray[idx + 1] -
                gray[idx - w] -
                gray[idx + w];
              lapSum += lap;
              lapSqSum += lap * lap;
              lapCount += 1;
            }
          }

          const meanLap = lapCount > 0 ? lapSum / lapCount : 0;
          const sharpnessScore =
            lapCount > 0
              ? Math.max(0, lapSqSum / lapCount - meanLap * meanLap)
              : 0;
          const isTooDark =
            luminance < FRAME_QUALITY_CONFIG.minDarkLuminance &&
            !torchService.isTorchOn();
          const isTooBlurry =
            sharpnessScore < FRAME_QUALITY_CONFIG.minSharpnessScore;

          return {
            ready: true,
            blurryOrDark: isTooDark || isTooBlurry,
            sharpnessScore,
            luminance,
          };
        },

        getVideoElement: () => videoRef.current,

        retryCamera: async () => {
          await startCameraWithFallback({
            preferredFacing: facingRef.current,
            speakOnError: true,
          });
        },

        setAutoTorch: (enabled: boolean) => {
          autoTorchRef.current = enabled;
          manualTorchOverrideRef.current = null;
          if (!enabled && torchService.isTorchOn()) {
            void applyTorchState(false);
          }
        },

        toggleTorch: async () => {
          const next = !torchService.isTorchOn();
          manualTorchOverrideRef.current = next ? true : null;
          await applyTorchState(next);
          return torchService.isTorchOn();
        },

        setTorchEnabled: async (enabled: boolean) => {
          manualTorchOverrideRef.current = enabled ? true : null;
          await applyTorchState(enabled);
          return torchService.isTorchOn();
        },
      }),
      [applyTorchState, refreshDevices, startCameraWithFallback, syncInferenceFrame],
    );

    // Draw high-contrast 3-lane navigation grid and localized bounding boxes aligned with object-cover.
    useEffect(() => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas) return;

      const cw = containerSize.width;
      const ch = containerSize.height;
      if (cw === 0 || ch === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelW = Math.round(cw * dpr);
      const pixelH = Math.round(ch * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cw, ch);

      if (!radarActive) {
        ctx.restore();
        return;
      }

      const t = getTranslations(language);
      const leftDivider = cw * 0.34;
      const rightDivider = cw * 0.66;

      ctx.strokeStyle = 'rgba(255, 214, 10, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(leftDivider, 0);
      ctx.lineTo(leftDivider, ch);
      ctx.moveTo(rightDivider, 0);
      ctx.lineTo(rightDivider, ch);
      ctx.stroke();
      ctx.setLineDash([]);

      const laneBounds: Array<{ lane: Lane; x: number; w: number }> = [
        { lane: 'LEFT', x: 0, w: leftDivider },
        { lane: 'CENTER', x: leftDivider, w: rightDivider - leftDivider },
        { lane: 'RIGHT', x: rightDivider, w: cw - rightDivider },
      ];

      for (const { lane, x, w } of laneBounds) {
        const status = lanes[lane].status;
        if (status === 'CRITICAL') {
          ctx.fillStyle = 'rgba(255, 59, 48, 0.18)';
          ctx.fillRect(x, 0, w, ch);
        } else if (status === 'WARNING') {
          ctx.fillStyle = 'rgba(255, 214, 10, 0.12)';
          ctx.fillRect(x, 0, w, ch);
        }
      }

      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const scale = Math.max(cw / vw, ch / vh);
        const renderedW = vw * scale;
        const renderedH = vh * scale;
        const offsetX = (cw - renderedW) / 2;
        const offsetY = (ch - renderedH) / 2;

        for (const obstacle of obstacles) {
          const { originX, originY, width, height } = obstacle.boundingBox;
          const dx = originX * scale + offsetX;
          const dy = originY * scale + offsetY;
          const dw = width * scale;
          const dh = height * scale;

          const isTarget =
            (matchedTargetId !== null && obstacle.id === matchedTargetId) ||
            (findTarget !== null &&
              matchesTargetQuery(obstacle.label, findTarget));

          const color = isTarget
            ? '#00E5FF'
            : obstacle.tier === 'CRITICAL'
              ? '#FF3B30'
              : obstacle.tier === 'WARNING'
                ? '#FFD60A'
                : '#FFFFFF';

          ctx.strokeStyle = color;
          ctx.lineWidth = isTarget || obstacle.tier === 'CRITICAL' ? 4 : 3;
          ctx.strokeRect(dx, dy, dw, dh);

          if (isTarget) {
            const cx = dx + dw / 2;
            const cy = dy + dh / 2;
            const radius = Math.max(12, Math.min(28, Math.min(dw, dh) * 0.28));
            const tick = radius + 8;

            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.moveTo(cx - tick, cy);
            ctx.lineTo(cx - radius * 0.45, cy);
            ctx.moveTo(cx + radius * 0.45, cy);
            ctx.lineTo(cx + tick, cy);
            ctx.moveTo(cx, cy - tick);
            ctx.lineTo(cx, cy - radius * 0.45);
            ctx.moveTo(cx, cy + radius * 0.45);
            ctx.lineTo(cx, cy + tick);
            ctx.stroke();
          }

          const localizedObj = translateObjectLabel(
            obstacle.label,
            language,
          ).toUpperCase();
          const tierTag = (
            obstacle.tier === 'CRITICAL'
              ? t.radar.veryClose
              : obstacle.tier === 'WARNING'
                ? t.radar.nearby
                : t.radar.aheadTag
          ).toUpperCase();
          const tagText = `${localizedObj} • ${tierTag}`;

          ctx.font = '700 13px system-ui, -apple-system, sans-serif';
          const textWidth = ctx.measureText(tagText).width;
          const pillW = textWidth + 16;
          const pillH = 24;
          const pillX = Math.max(4, Math.min(cw - pillW - 4, dx));
          const pillY = Math.max(4, dy - pillH - 2);

          ctx.fillStyle = '#000000';
          ctx.fillRect(pillX, pillY, pillW, pillH);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.strokeRect(pillX, pillY, pillW, pillH);

          ctx.fillStyle = color;
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, pillX + 8, pillY + pillH / 2 + 1);
        }

        // Draw live visual face detection boxes (emerald solid for matched, dashed amber for unmatched).
        for (const face of faces) {
          const { originX, originY, width, height } = face.boundingBox;
          const dx = originX * scale + offsetX;
          const dy = originY * scale + offsetY;
          const dw = width * scale;
          const dh = height * scale;

          const isMatched = Boolean(face.matched && face.name);
          const boxColor = isMatched ? '#00E676' : '#FFD60A';

          ctx.save();
          ctx.strokeStyle = boxColor;
          ctx.lineWidth = isMatched ? 3.5 : 3;
          if (!isMatched) {
            ctx.setLineDash([7, 5]);
          } else {
            ctx.setLineDash([]);
          }
          ctx.strokeRect(dx, dy, dw, dh);
          ctx.setLineDash([]);

          const relPart =
            isMatched && face.relationship ? ` (${face.relationship})` : '';
          const matchPct = Math.round(face.confidence * 100);
          const labelText = isMatched
            ? `${face.name}${relPart} • ${matchPct}%`
            : 'Face Detected';

          ctx.font = '800 12px system-ui, -apple-system, sans-serif';
          const textWidth = ctx.measureText(labelText).width;
          const pillW = Math.min(cw - 8, textWidth + 14);
          const pillH = 22;
          const pillX = Math.max(4, Math.min(cw - pillW - 4, dx));
          const pillY = Math.max(4, dy - pillH - 3);

          ctx.fillStyle = '#000000';
          ctx.fillRect(pillX, pillY, pillW, pillH);
          ctx.strokeStyle = boxColor;
          ctx.lineWidth = 2;
          ctx.strokeRect(pillX, pillY, pillW, pillH);

          ctx.fillStyle = boxColor;
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, pillX + 7, pillY + pillH / 2 + 1, pillW - 14);
          ctx.restore();
        }
      }

      // Draw lane clearance score bars (0 to 1) and active collision steering cue.
      for (const { lane, x, w } of laneBounds) {
        const clearance = Math.max(0, Math.min(1, lanes[lane].clearanceScore));
        const barW = Math.max(12, w - 16);
        const barX = x + 8;
        const barY = ch - 10;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(barX, barY, barW, 4);
        ctx.fillStyle =
          clearance < 0.3 ? '#FF3B30' : clearance < 0.65 ? '#FFD60A' : '#30D158';
        ctx.fillRect(barX, barY, barW * clearance, 4);
      }

      if (steeringDirection) {
        const cx = cw / 2;
        const cy = ch * 0.48;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.strokeStyle = steeringDirection === 'STOP' ? '#FF3B30' : '#FFD60A';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = steeringDirection === 'STOP' ? '#FF3B30' : '#FFD60A';
        ctx.font = '900 28px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const glyph =
          steeringDirection === 'LEFT'
            ? '←'
            : steeringDirection === 'RIGHT'
              ? '→'
              : '■';
        ctx.fillText(glyph, cx, cy + 1);
        ctx.restore();
      }

      ctx.restore();
    }, [
      containerSize,
      faces,
      findTarget,
      lanes,
      language,
      matchedTargetId,
      obstacles,
      radarActive,
      steeringDirection,
    ]);

    const t = getTranslations(language);
    const cssScaleZoom =
      !hardwareZoomActive && effectiveZoom > 1 ? effectiveZoom : 1;
    const videoFilterStyle =
      noSpectaclesMode && edgeSharpenStrength > 0
        ? `url(#av-sight-sharpen) contrast(${(1 + edgeSharpenStrength * 0.14).toFixed(2)})`
        : undefined;

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden bg-black"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label="Live camera preview"
          style={{
            transform:
              cssScaleZoom > 1 ? `scale(${cssScaleZoom})` : undefined,
            transformOrigin: 'center center',
            filter: videoFilterStyle,
          }}
          className={`h-full w-full object-cover transition-[opacity,transform] duration-200 ${
            cameraStatus === 'READY' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {cameraStatus !== 'READY' && (
          <div className="pointer-events-none absolute inset-x-3 top-12 bottom-20 z-30 flex flex-col items-center justify-center text-center">
            <div className="pointer-events-auto flex max-w-sm flex-col items-center gap-2.5 rounded-2xl border-2 border-[#FFD60A]/80 bg-black/90 px-4 py-3 shadow-xl">
              <Camera
                className="h-7 w-7 text-[#FFD60A]"
                aria-hidden="true"
              />
              <p className="text-sm font-bold text-white sm:text-base">
                {cameraStatus === 'STARTING'
                  ? t.camera.startingCamera
                  : (cameraError ?? t.camera.unableToStart)}
              </p>
              {cameraStatus === 'ERROR' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void startCameraWithFallback({
                      preferredFacing: facingRef.current,
                      speakOnError: true,
                    });
                  }}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-4 py-2 text-sm font-black text-black active:scale-95 sm:text-base"
                >
                  <RefreshCw className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.camera.tapToRetry}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  },
);
