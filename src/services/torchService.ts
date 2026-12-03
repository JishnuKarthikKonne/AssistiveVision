interface TorchCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

class TorchService {
  private torchOn = false;
  private sampleCanvas: HTMLCanvasElement | null = null;

  public isTorchSupported(stream: MediaStream | null): boolean {
    if (!stream) return false;
    const track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') {
      return false;
    }
    try {
      const caps = track.getCapabilities() as TorchCapabilities;
      return Boolean(caps?.torch);
    } catch {
      return false;
    }
  }

  public isTorchOn(): boolean {
    return this.torchOn;
  }

  public async setTorch(
    stream: MediaStream | null,
    enabled: boolean,
  ): Promise<boolean> {
    if (!stream) {
      this.torchOn = false;
      return false;
    }

    const track = stream.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') {
      this.torchOn = false;
      return false;
    }

    try {
      const caps =
        typeof track.getCapabilities === 'function'
          ? (track.getCapabilities() as TorchCapabilities)
          : null;
      if (caps && !caps.torch) {
        this.torchOn = false;
        return false;
      }

      const constraint: TorchConstraintSet = { torch: enabled };
      await track.applyConstraints({
        advanced: [constraint],
      });
      this.torchOn = enabled;
      return true;
    } catch {
      // Safely ignore on devices/webcams without hardware torch support.
      if (!enabled) {
        this.torchOn = false;
      }
      return false;
    }
  }

  /**
   * Samples average frame luminance (0-255) from a lightweight canvas or video source.
   * Reuses the supplied 320x240 canvas when provided to avoid extra offscreen allocations.
   */
  public sampleAverageLuminance(
    source: HTMLVideoElement | HTMLCanvasElement | null,
  ): number | null {
    if (!source) {
      return null;
    }

    if (source instanceof HTMLVideoElement) {
      if (
        source.readyState < 2 ||
        source.videoWidth <= 0 ||
        source.videoHeight <= 0
      ) {
        return null;
      }
    } else if (source.width <= 0 || source.height <= 0) {
      return null;
    }

    try {
      let targetCanvas: HTMLCanvasElement;
      if (source instanceof HTMLCanvasElement && source.width <= 320 && source.height <= 240) {
        targetCanvas = source;
      } else {
        if (!this.sampleCanvas) {
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 24;
          this.sampleCanvas = canvas;
        }
        const drawCtx = this.sampleCanvas.getContext('2d', {
          willReadFrequently: true,
        });
        if (!drawCtx) return null;
        drawCtx.drawImage(source, 0, 0, 32, 24);
        targetCanvas = this.sampleCanvas;
      }

      const ctx = targetCanvas.getContext('2d', {
        willReadFrequently: true,
      });
      if (!ctx) return null;

      const data = ctx.getImageData(0, 0, targetCanvas.width, targetCanvas.height).data;
      const totalPixels = data.length / 4;
      if (totalPixels === 0) return null;

      // Stride sampling across the 320x240 canvas keeps CPU cost negligible (~1,200 samples).
      const pixelStep = Math.max(1, Math.floor(totalPixels / 1200));
      let totalLuma = 0;
      let sampleCount = 0;
      for (let p = 0; p < totalPixels; p += pixelStep) {
        const i = p * 4;
        totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        sampleCount += 1;
      }

      return sampleCount > 0 ? Math.round(totalLuma / sampleCount) : null;
    } catch {
      return null;
    }
  }
}

export const torchService = new TorchService();
