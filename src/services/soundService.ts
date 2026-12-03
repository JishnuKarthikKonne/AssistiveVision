export type SonarUrgency = 'WARNING' | 'CRITICAL';

interface ToneStep {
  frequency: number;
  endFrequency?: number;
  duration: number;
  delay: number;
  gain: number;
  type: OscillatorType;
}

class SoundService {
  private audioCtx: AudioContext | null = null;
  private sonarEnabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) {
      return null;
    }

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioCtx();
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {
        // Browsers may reject resume outside a user gesture; ignored safely.
      });
    }

    return this.audioCtx;
  }

  public async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    try {
      // Emit a silent 1-sample buffer to unlock iOS/Android WebKit audio pipelines.
      const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Safe fallback if buffer start fails.
    }

    return ctx.state === 'running';
  }

  public setSonarEnabled(enabled: boolean): void {
    this.sonarEnabled = enabled;
  }

  public isSonarEnabled(): boolean {
    return this.sonarEnabled;
  }

  /**
   * Emits a pure Web Audio stereo sonar pulse so users hear obstacle direction and urgency.
   * pan: -0.8 (left), 0 (center), +0.8 (right)
   */
  public playSpatialSonar(urgency: SonarUrgency, pan: number): void {
    if (!this.sonarEnabled) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const clampedPan = Math.max(-1, Math.min(1, pan));

    if (urgency === 'CRITICAL') {
      this.playSteps(
        ctx,
        [
          {
            frequency: 980,
            endFrequency: 1320,
            duration: 0.085,
            delay: 0,
            gain: 0.3,
            type: 'triangle',
          },
          {
            frequency: 1180,
            endFrequency: 1480,
            duration: 0.1,
            delay: 0.105,
            gain: 0.32,
            type: 'triangle',
          },
        ],
        clampedPan,
      );
      return;
    }

    this.playSteps(
      ctx,
      [
        {
          frequency: 560,
          endFrequency: 440,
          duration: 0.14,
          delay: 0,
          gain: 0.2,
          type: 'sine',
        },
      ],
      clampedPan,
    );
  }

  public playScanStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    this.playSteps(
      ctx,
      [
        {
          frequency: 523.25,
          duration: 0.07,
          delay: 0,
          gain: 0.18,
          type: 'sine',
        },
        {
          frequency: 783.99,
          duration: 0.11,
          delay: 0.075,
          gain: 0.2,
          type: 'sine',
        },
      ],
      0,
    );
  }

  public playSuccess(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    this.playSteps(
      ctx,
      [
        {
          frequency: 587.33,
          duration: 0.08,
          delay: 0,
          gain: 0.16,
          type: 'sine',
        },
        {
          frequency: 880,
          duration: 0.13,
          delay: 0.085,
          gain: 0.18,
          type: 'sine',
        },
      ],
      0,
    );
  }

  public playListening(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    this.playSteps(
      ctx,
      [
        {
          frequency: 440,
          endFrequency: 660,
          duration: 0.11,
          delay: 0,
          gain: 0.18,
          type: 'sine',
        },
      ],
      0,
    );
  }

  public playAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    this.playSteps(
      ctx,
      [
        {
          frequency: 740,
          duration: 0.09,
          delay: 0,
          gain: 0.22,
          type: 'triangle',
        },
        {
          frequency: 554.37,
          duration: 0.13,
          delay: 0.095,
          gain: 0.2,
          type: 'triangle',
        },
      ],
      0,
    );
  }

  private playSteps(ctx: AudioContext, steps: ToneStep[], pan: number): void {
    try {
      const baseTime = ctx.currentTime + 0.005;

      for (const step of steps) {
        const startTime = baseTime + step.delay;
        const stopTime = startTime + step.duration;

        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = step.type;
        osc.frequency.setValueAtTime(step.frequency, startTime);
        if (step.endFrequency && step.endFrequency !== step.frequency) {
          osc.frequency.exponentialRampToValueAtTime(
            step.endFrequency,
            stopTime,
          );
        }

        // Smooth attack & exponential release prevents speaker clicks.
        gainNode.gain.setValueAtTime(0.0001, startTime);
        gainNode.gain.linearRampToValueAtTime(step.gain, startTime + 0.012);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, stopTime);

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(pan, startTime);
          osc.connect(gainNode);
          gainNode.connect(panner);
          panner.connect(ctx.destination);
        } else {
          osc.connect(gainNode);
          gainNode.connect(ctx.destination);
        }

        osc.start(startTime);
        osc.stop(stopTime + 0.015);
      }
    } catch {
      // Ignore Web Audio scheduling errors if audio device is unavailable.
    }
  }
}

export const soundService = new SoundService();
