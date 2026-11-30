export function normalizeAudioUrl(url: string): string {
  if (!url) return '';
  if (url.includes('dropbox.com')) {
    return url.replace(/([?&])dl=0(&|$)/, '$1dl=1$2');
  }
  return url;
}

class AudioEngine {
  private audio: HTMLAudioElement | null = null;
  private currentUrl = '';
  private onTimeUpdateCallback: ((time: number, duration: number) => void) | null = null;
  private onEndedCallback: (() => void) | null = null;
  private onPlayStateChange: ((isPlaying: boolean) => void) | null = null;
  private volume = 0.85;
  private isMuted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.audio = new Audio();
      this.audio.preload = 'metadata';

      this.audio.addEventListener('loadedmetadata', () => {
        if (this.audio && this.onTimeUpdateCallback) {
          this.onTimeUpdateCallback(this.audio.currentTime, this.audio.duration || 0);
        }
      });

      this.audio.addEventListener('timeupdate', () => {
        if (this.audio && this.onTimeUpdateCallback) {
          this.onTimeUpdateCallback(this.audio.currentTime, this.audio.duration || 0);
        }
      });

      this.audio.addEventListener('ended', () => {
        if (this.onEndedCallback) this.onEndedCallback();
      });

      this.audio.addEventListener('play', () => {
        if (this.onPlayStateChange) this.onPlayStateChange(true);
      });

      this.audio.addEventListener('pause', () => {
        if (this.onPlayStateChange) this.onPlayStateChange(false);
      });
    }
  }

  public setCallbacks(
    onTimeUpdate: (time: number, duration: number) => void,
    onEnded: () => void,
    onPlayStateChange: (isPlaying: boolean) => void
  ) {
    this.onTimeUpdateCallback = onTimeUpdate;
    this.onEndedCallback = onEnded;
    this.onPlayStateChange = onPlayStateChange;
  }

  public playTrack(url: string) {
    if (!this.audio || !url) return;
    const streamUrl = normalizeAudioUrl(url);
    if (this.currentUrl !== streamUrl) {
      this.currentUrl = streamUrl;
      this.audio.src = streamUrl;
      this.audio.currentTime = 0;
    }
    this.audio.volume = this.isMuted ? 0 : this.volume;
    this.audio.play().catch((err) => {
      console.warn('Playback interrupted:', err?.message || err);
    });
  }

  public pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    if (this.onPlayStateChange) this.onPlayStateChange(false);
  }

  public resume(url?: string) {
    if (!this.audio) return;
    if (!this.audio.src || this.audio.src === window.location.href) {
      if (url) this.playTrack(url);
      return;
    }
    this.audio.play().catch(() => {
      if (url) this.playTrack(url);
    });
  }

  public seek(seconds: number) {
    if (this.audio && Number.isFinite(seconds)) {
      this.audio.currentTime = Math.max(0, seconds);
    }
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.audio) {
      this.audio.volume = this.isMuted ? 0 : this.volume;
    }
  }

  public toggleMute(muted?: boolean) {
    this.isMuted = muted !== undefined ? muted : !this.isMuted;
    this.setVolume(this.volume);
    return this.isMuted;
  }

  public setLoop(loop: boolean) {
    if (this.audio) {
      this.audio.loop = loop;
    }
  }
}

export const audioEngine = new AudioEngine();

export async function downloadTrackFile(
  trackTitle: string,
  artistName: string,
  audioUrl: string,
  signedAudioUrl?: string
): Promise<boolean> {
  const targetUrl = normalizeAudioUrl(signedAudioUrl || audioUrl);
  const cleanFilename = `${artistName} - ${trackTitle} [NIL-SON MUSIC].mp3`.replace(/[\\/:*?"<>|]/g, '');

  const downloadEndpoint = signedAudioUrl
    ? `${signedAudioUrl}${signedAudioUrl.includes('?') ? '&' : '?'}download=1&filename=${encodeURIComponent(cleanFilename)}`
    : targetUrl;

  const response = await fetch(downloadEndpoint);
  if (!response.ok) {
    throw new Error('Não foi possível transferir o ficheiro de áudio.');
  }
  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = objectUrl;
  a.download = cleanFilename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(objectUrl);
  document.body.removeChild(a);
  return true;
}
