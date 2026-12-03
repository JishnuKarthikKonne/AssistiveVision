import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Camera, RefreshCw } from 'lucide-react';
import { RADAR_CONFIG } from '../config/appConfig';
import type {
  DetectedObstacle,
  Lane,
  LaneSummary,
} from '../services/obstacleService';

export interface CameraInfo {
  label: string;
  count: number;
  ready: boolean;
  error: string | null;
}

export interface CameraFeedHandle {
  switchCamera: () => Promise<CameraInfo>;
  captureFrame: () => string | null;
  getVideoElement: () => HTMLVideoElement | null;
  retryCamera: () => Promise<void>;
}

interface CameraFeedProps {
  radarActive: boolean;
  obstacles: DetectedObstacle[];
  lanes: Record<Lane, LaneSummary>;
  onCameraChange?: (info: CameraInfo) => void;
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

export const CameraFeed = forwardRef<CameraFeedHandle, CameraFeedProps>(
  function CameraFeed({ radarActive, obstacles, lanes, onCameraChange }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);

    const devicesRef = useRef<MediaDeviceInfo[]>([]);
    const activeIndexRef = useRef<number>(0);
    const facingRef = useRef<'environment' | 'user'>('environment');

    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

    const stopCurrentStream = useCallback(() => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }, []);

    const refreshDevices = useCallback(async (activeDeviceId?: string) => {
      if (!navigator.mediaDevices?.enumerateDevices) {
        return [] as MediaDeviceInfo[];
      }
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter((d) => d.kind === 'videoinput');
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

    const startStream = useCallback(
      async (constraints: MediaStreamConstraints): Promise<CameraInfo> => {
        if (!navigator.mediaDevices?.getUserMedia) {
          const info: CameraInfo = {
            label: 'No Camera API',
            count: 0,
            ready: false,
            error: 'Camera API unavailable in this browser.',
          };
          setCameraReady(false);
          setCameraError(info.error);
          onCameraChange?.(info);
          return info;
        }

        stopCurrentStream();

        try {
          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          streamRef.current = stream;

          const videoEl = videoRef.current;
          if (videoEl) {
            videoEl.srcObject = stream;
            await videoEl.play().catch(() => {
              // Autoplay may resolve asynchronously once metadata arrives.
            });
          }

          const track = stream.getVideoTracks()[0];
          const settings = track?.getSettings();
          const devices = await refreshDevices(settings?.deviceId);
          const idx = activeIndexRef.current;
          const activeDevice = devices[idx];
          const label =
            track?.label ||
            formatCameraLabel(activeDevice, idx, facingRef.current);

          const info: CameraInfo = {
            label,
            count: Math.max(1, devices.length),
            ready: true,
            error: null,
          };
          setCameraReady(true);
          setCameraError(null);
          onCameraChange?.(info);
          return info;
        } catch (err) {
          const errName = err instanceof Error ? err.name : '';
          const message =
            errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
              ? 'Camera permission denied. Tap Retry to allow camera access.'
              : errName === 'NotFoundError' ||
                  errName === 'DevicesNotFoundError'
                ? 'No camera hardware detected on this device.'
                : 'Unable to start camera stream.';

          const info: CameraInfo = {
            label: 'Camera Off',
            count: devicesRef.current.length,
            ready: false,
            error: message,
          };
          setCameraReady(false);
          setCameraError(message);
          onCameraChange?.(info);
          return info;
        }
      },
      [onCameraChange, refreshDevices, stopCurrentStream],
    );

    const startDefaultCamera = useCallback(async () => {
      facingRef.current = 'environment';
      return startStream({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
    }, [startStream]);

    useEffect(() => {
      let mounted = true;
      const timer = window.setTimeout(() => {
        if (mounted) {
          void startDefaultCamera();
        }
      }, 0);

      const handleDeviceChange = () => {
        void refreshDevices().then((devices) => {
          if (!mounted || devices.length === 0) return;
          const current = devices[activeIndexRef.current];
          onCameraChange?.({
            label: formatCameraLabel(
              current,
              activeIndexRef.current,
              facingRef.current,
            ),
            count: devices.length,
            ready: Boolean(streamRef.current),
            error: null,
          });
        });
      };

      navigator.mediaDevices?.addEventListener?.(
        'devicechange',
        handleDeviceChange,
      );

      return () => {
        mounted = false;
        window.clearTimeout(timer);
        navigator.mediaDevices?.removeEventListener?.(
          'devicechange',
          handleDeviceChange,
        );
        stopCurrentStream();
      };
    }, [onCameraChange, refreshDevices, startDefaultCamera, stopCurrentStream]);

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
            return startStream({
              video: {
                deviceId: { exact: targetDevice.deviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            });
          }

          const nextFacing =
            facingRef.current === 'environment' ? 'user' : 'environment';
          facingRef.current = nextFacing;
          return startStream({
            video: {
              facingMode: { ideal: nextFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        },

        captureFrame: () => {
          const video = videoRef.current;
          if (
            !video ||
            video.readyState < 2 ||
            video.videoWidth === 0 ||
            video.videoHeight === 0
          ) {
            return null;
          }

          const targetWidth = Math.min(
            RADAR_CONFIG.captureMaxWidth,
            video.videoWidth,
          );
          const scale = targetWidth / video.videoWidth;
          const targetHeight = Math.round(video.videoHeight * scale);

          let offscreen = captureCanvasRef.current;
          if (!offscreen) {
            offscreen = document.createElement('canvas');
            captureCanvasRef.current = offscreen;
          }
          offscreen.width = targetWidth;
          offscreen.height = targetHeight;

          const ctx = offscreen.getContext('2d');
          if (!ctx) return null;

          ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
          return offscreen.toDataURL(
            'image/jpeg',
            RADAR_CONFIG.captureJpegQuality,
          );
        },

        getVideoElement: () => videoRef.current,

        retryCamera: async () => {
          await startDefaultCamera();
        },
      }),
      [refreshDevices, startDefaultCamera, startStream],
    );

    // Draw high-contrast 3-lane navigation grid and object bounding boxes aligned with object-cover.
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

      // Draw 3-lane grid lines at 34% and 66% width.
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

      // Highlight blocked lanes at the bottom edge for quick peripheral visibility.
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

          const color =
            obstacle.tier === 'CRITICAL'
              ? '#FF3B30'
              : obstacle.tier === 'WARNING'
                ? '#FFD60A'
                : '#FFFFFF';

          ctx.strokeStyle = color;
          ctx.lineWidth = obstacle.tier === 'CRITICAL' ? 4 : 3;
          ctx.strokeRect(dx, dy, dw, dh);

          const tierTag =
            obstacle.tier === 'CRITICAL'
              ? 'VERY CLOSE'
              : obstacle.tier === 'WARNING'
                ? 'NEARBY'
                : 'AHEAD';
          const tagText = `${obstacle.label.toUpperCase()} • ${tierTag}`;

          ctx.font = '700 14px system-ui, -apple-system, sans-serif';
          const textWidth = ctx.measureText(tagText).width;
          const pillW = textWidth + 16;
          const pillH = 26;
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
      }

      ctx.restore();
    }, [containerSize, lanes, obstacles, radarActive]);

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
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            cameraReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {!cameraReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/95 px-6 text-center">
            <Camera
              className="h-10 w-10 text-[#FFD60A]"
              aria-hidden="true"
            />
            <p className="text-xl font-bold text-white">
              {cameraError ?? 'Starting camera…'}
            </p>
            {cameraError && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void startDefaultCamera();
                }}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#FFD60A] bg-black px-5 py-2 text-lg font-extrabold text-[#FFD60A] active:scale-95"
              >
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                Retry Camera
              </button>
            )}
          </div>
        )}
      </div>
    );
  },
);
