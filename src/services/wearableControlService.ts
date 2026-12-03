import { soundService } from './soundService';

export interface WearableHandlers {
  onVoiceAssistant: () => void;
  onReadThis: () => void;
  onDescribeScene: () => void;
  onToggleRadar: () => void;
  isModalOpen: () => boolean;
}

/**
 * Generates a tiny silent WAV data URI so MediaSession remains active on mobile/Bluetooth headsets
 * without external audio assets.
 */
function createSilentWavDataUri(): string {
  // 44-byte WAV header + 1600 bytes of silence (0.1s @ 8kHz mono 16-bit)
  const sampleCount = 800;
  const dataSize = sampleCount * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 16000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

class WearableControlService {
  private enabled = true;
  private handlers: WearableHandlers | null = null;
  private keyListenerBound = false;
  private mediaSessionBound = false;
  private silentAudio: HTMLAudioElement | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureKeepAliveAudio();
      this.registerMediaSession();
    } else {
      this.stopKeepAliveAudio();
      this.clearMediaSession();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public bind(handlers: WearableHandlers): () => void {
    this.handlers = handlers;

    if (typeof window === 'undefined') {
      return () => {};
    }

    if (!this.keyListenerBound) {
      this.keyListenerBound = true;
      window.addEventListener('keydown', this.handleKeyDown);
    }

    if (this.enabled) {
      this.registerMediaSession();
    }

    return () => {
      if (this.keyListenerBound) {
        this.keyListenerBound = false;
        window.removeEventListener('keydown', this.handleKeyDown);
      }
      this.stopKeepAliveAudio();
      this.clearMediaSession();
      this.handlers = null;
    };
  }

  public activateOnGesture(): void {
    if (!this.enabled) {
      return;
    }
    this.ensureKeepAliveAudio();
    this.registerMediaSession();
  }

  private ensureKeepAliveAudio(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (!this.silentAudio) {
      const audio = new Audio(createSilentWavDataUri());
      audio.loop = true;
      audio.volume = 0.001;
      this.silentAudio = audio;
    }

    if (this.silentAudio.paused) {
      void this.silentAudio.play().catch(() => {
        // Browser may block silent audio prior to user gesture; safe to ignore.
      });
    }
  }

  private stopKeepAliveAudio(): void {
    if (this.silentAudio) {
      try {
        this.silentAudio.pause();
      } catch {
        // Ignore pause errors.
      }
    }
  }

  private registerMediaSession(): void {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      this.mediaSessionBound
    ) {
      return;
    }

    try {
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: 'Assistive Vision Companion',
          artist: 'Wearable Hands-Free Mode',
          album: 'Live Spatial Assistance',
        });
      }

      navigator.mediaSession.playbackState = 'playing';

      navigator.mediaSession.setActionHandler('play', () => {
        if (!this.enabled || this.handlers?.isModalOpen()) return;
        soundService.playListening();
        this.handlers?.onVoiceAssistant();
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        if (!this.enabled || this.handlers?.isModalOpen()) return;
        soundService.playListening();
        this.handlers?.onVoiceAssistant();
      });

      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (!this.enabled || this.handlers?.isModalOpen()) return;
        this.handlers?.onReadThis();
      });

      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (!this.enabled || this.handlers?.isModalOpen()) return;
        this.handlers?.onDescribeScene();
      });

      this.mediaSessionBound = true;
    } catch {
      // Ignore MediaSession registration failures on unsupported platforms.
    }
  }

  private clearMediaSession(): void {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      !this.mediaSessionBound
    ) {
      return;
    }

    try {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.playbackState = 'none';
    } catch {
      // Ignore MediaSession cleanup errors.
    }
    this.mediaSessionBound = false;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled || !this.handlers || this.handlers.isModalOpen()) {
      return;
    }

    const activeEl = document.activeElement;
    const tag = activeEl?.tagName?.toUpperCase() ?? '';
    const isTextControl =
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      Boolean((activeEl as HTMLElement | null)?.isContentEditable);

    if (isTextControl) {
      return;
    }

    const key = event.key;
    const isFocusedInteractiveControl =
      tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';

    if (key === 'MediaPlayPause') {
      event.preventDefault();
      this.handlers.onReadThis();
      return;
    }

    if (key === 'Enter' && !isFocusedInteractiveControl) {
      event.preventDefault();
      this.handlers.onReadThis();
      return;
    }

    if (key === 'AudioVolumeUp' || key === 'ArrowRight') {
      event.preventDefault();
      this.handlers.onDescribeScene();
      return;
    }

    if (key === 'AudioVolumeDown' || key === 'ArrowLeft') {
      event.preventDefault();
      this.handlers.onToggleRadar();
      return;
    }

    if ((event.code === 'Space' || key === ' ') && !isFocusedInteractiveControl) {
      event.preventDefault();
      this.handlers.onVoiceAssistant();
    }
  };
}

export const wearableControlService = new WearableControlService();
