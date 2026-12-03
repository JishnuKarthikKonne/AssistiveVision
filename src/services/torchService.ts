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
   * Samples average frame luminance (0-255) from a lightweight 32x24 downscaled canvas.
   */
  public sampleAverageLuminance(video: HTMLVideoElement | null): number | null {
    if (
      !video ||
      video.readyState < 2 ||
      video.videoWidth <= 0 ||
      video.videoHeight <= 0
    ) {
      return null;
    }

    try {
      if (!this.sampleCanvas) {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 24;
        this.sampleCanvas = canvas;
      }

      const ctx = this.sampleCanvas.getContext('2d', {
        willReadFrequently: true,
      });
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, 32, 24);
      const data = ctx.getImageData(0, 0, 32, 24).data;
      const pixelCount = data.length / 4;
      if (pixelCount === 0) return null;

      let totalLuma = 0;
      for (let i = 0; i < data.length; i += 4) {
        totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }

      return Math.round(totalLuma / pixelCount);
    } catch {
      return null;
    }
  }
}

export const torchService = new TorchService();
